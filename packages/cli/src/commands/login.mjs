import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { WerewolfError } from '../../../core/src/errors.mjs';
import { readProjectJson } from '../project-config.mjs';
import { readPlanFile, applyWritePlan } from '../write-plan.mjs';
import { BUILTIN_NAMESPACE, checkRegistryUrl, requestJson, validateRegistries } from '../registries.mjs';
import { credentialsPath, readCredentials, writeCredentials } from '../credentials.mjs';

// Login is the OAuth device authorization grant (RFC 8628). A registry describes itself at
// <base>/.well-known/werewolf-registry.json, where <base> is the part of its item URL before /r/{name}.json.
export const DISCOVERY_PATH = '.well-known/werewolf-registry.json';
const CLIENT_ID = 'werewolf-ui';
const DEVICE_GRANT = 'urn:ietf:params:oauth:grant-type:device_code';
const FORM = { 'Content-Type': 'application/x-www-form-urlencoded' };

const loginError = (message, details) => new WerewolfError('WW_LOGIN', message, { details });
const argumentError = message => new WerewolfError('WW_ARGUMENT', message, { exitCode: 2 });
const isUrl = value => /^https?:\/\//i.test(value);
const baseOf = template => /^(.*)\/r\/\{name\}\.json$/.exec(template)?.[1] ?? null;

/** Registries the app at root configures, read without the full project checks so login works anywhere. */
async function projectRegistries(root) {
  const stored = await readProjectJson(root, 'werewolf.json', { optional: true }).catch(() => null);
  const components = await readProjectJson(root, 'components.json', { optional: true, comments: true }).catch(() => null);
  return {
    ...validateRegistries(components?.registries ?? {}, 'components.json registries'),
    ...validateRegistries(stored?.registries ?? {}, 'werewolf.json registries'),
  };
}

async function chooseBase(target, { root, credentials }) {
  if (target && isUrl(target)) return checkRegistryUrl(target.replace(/\/+$/, ''), 'The registry URL').href.replace(/\/+$/, '');
  const known = { ...Object.fromEntries(Object.entries(credentials).map(([namespace, entry]) => [namespace, entry.url])),
    ...Object.fromEntries(Object.entries(await projectRegistries(root)).map(([namespace, entry]) => [namespace, entry.url])) };
  const namespaces = target ? [target] : Object.keys(known).filter(namespace => namespace !== BUILTIN_NAMESPACE);
  if (!namespaces.length) throw argumentError('No registry to sign in to. Pass its URL: npx werewolf-ui login <registry-url>.');
  if (namespaces.length > 1) throw argumentError(`Several registries are configured (${namespaces.join(', ')}). Choose one: npx werewolf-ui login <namespace>.`);
  const template = known[namespaces[0]];
  if (!template) throw argumentError(`No registry is configured for ${namespaces[0]}. Pass its URL: npx werewolf-ui login <registry-url>.`);
  const base = baseOf(template);
  if (!base) throw argumentError(`Cannot find the sign-in address of ${namespaces[0]}. Pass the registry URL: npx werewolf-ui login <registry-url>.`);
  return base;
}

function sameOrigin(value, base, label) {
  if (typeof value !== 'string') throw loginError(`The registry description has no ${label}.`);
  const url = checkRegistryUrl(new URL(value, base + '/').href, label);
  if (url.origin !== new URL(base).origin) throw loginError(`The registry's ${label} is on another site (${url.origin}).`);
  return url.href;
}

async function discover(base, io) {
  const url = `${base}/${DISCOVERY_PATH}`;
  const response = await requestJson(url, { fetch: io.fetch, signal: io.signal, label: 'The registry' });
  if (response.status === 404) throw loginError(`${base} does not offer sign-in from the CLI (${DISCOVERY_PATH} not found).`);
  const data = response.data;
  if (!response.ok || !data || data.schemaVersion !== 1) throw loginError(`${url} is not a registry description (status ${response.status}).`);
  if (typeof data.namespace !== 'string' || !/^@[a-z0-9][a-z0-9._-]*$/.test(data.namespace) || data.namespace === BUILTIN_NAMESPACE) throw loginError('The registry description has an invalid namespace.');
  if (typeof data.url !== 'string' || !data.url.includes('{name}')) throw loginError('The registry description has no item url with {name}.');
  sameOrigin(data.url.replaceAll('{name}', 'item'), base, 'item url');
  if (data.tokenEnv !== undefined && (typeof data.tokenEnv !== 'string' || !/^[A-Z][A-Z0-9_]*$/.test(data.tokenEnv))) throw loginError('The registry description has an invalid tokenEnv.');
  const device = data.deviceAuthorization ?? {};
  return {
    namespace: data.namespace, url: data.url, tokenEnv: data.tokenEnv,
    deviceCodeUrl: sameOrigin(device.deviceCodeUrl, base, 'device code url'),
    tokenUrl: sameOrigin(device.tokenUrl, base, 'token url'),
    revocationUrl: data.revocationUrl === undefined ? undefined : sameOrigin(data.revocationUrl, base, 'revocation url'),
  };
}

const post = (url, fields, io, label) => requestJson(url, { method: 'POST', headers: FORM, body: new URLSearchParams(fields).toString(), fetch: io.fetch, signal: io.signal, label });

async function deviceToken(registry, base, { json }, io) {
  const started = await post(registry.deviceCodeUrl, { client_id: CLIENT_ID }, io, 'The registry');
  const code = started.data;
  if (!started.ok || typeof code?.device_code !== 'string' || typeof code.user_code !== 'string') throw loginError(`The registry could not start sign-in (status ${started.status}).`);
  const verification = sameOrigin(code.verification_uri, base, 'verification url');
  const complete = code.verification_uri_complete === undefined ? verification : sameOrigin(code.verification_uri_complete, base, 'verification url');
  const userCode = code.user_code.replace(/[^A-Za-z0-9-]/g, '').slice(0, 16);
  io.stderr?.write(`Open ${verification} and confirm the code ${userCode}.\n`);
  if (!json && io.isTTY && io.openUrl) {
    try { await io.openUrl(complete); } catch { io.stderr?.write('Could not open a browser. Open the address above yourself.\n'); }
  }
  io.stderr?.write('Waiting for you to confirm in the browser...\n');
  const sleep = io.sleep ?? ((ms, signal) => delay(ms, undefined, { signal }));
  const now = io.now ?? Date.now;
  let interval = Math.min(Math.max(Number(code.interval) || 5, 1), 60) * 1000;
  const deadline = now() + Math.min(Math.max(Number(code.expires_in) || 600, 30), 1800) * 1000;
  for (;;) {
    try { await sleep(interval, io.signal); }
    catch (cause) { throw new WerewolfError('WW_CANCELLED', 'Sign-in was cancelled.', { exitCode: 130, cause }); }
    if (now() > deadline) throw loginError('The code expired before it was confirmed. Run npx werewolf-ui login again.');
    const polled = await post(registry.tokenUrl, { grant_type: DEVICE_GRANT, device_code: code.device_code, client_id: CLIENT_ID }, io, 'The registry');
    if (polled.ok && typeof polled.data?.access_token === 'string' && polled.data.access_token) {
      return { token: polled.data.access_token, email: typeof polled.data.email === 'string' ? polled.data.email : null, userCode };
    }
    const error = polled.data?.error;
    if (error === 'authorization_pending') continue;
    if (error === 'slow_down') { interval += 5000; continue; }
    if (error === 'access_denied') throw loginError('Sign-in was declined in the browser.');
    if (error === 'expired_token') throw loginError('The code expired before it was confirmed. Run npx werewolf-ui login again.');
    throw loginError(`The registry stopped sign-in (status ${polled.status}${typeof error === 'string' ? `, ${error.slice(0, 60)}` : ''}).`);
  }
}

/** Adds the registry to the app's werewolf.json so teammates and CI install with the same name. */
async function addToProject(root, registry) {
  let before;
  try { before = await readPlanFile(root, 'werewolf.json'); } catch { return { changedFiles: [], hint: null }; }
  if (before === null) return { changedFiles: [], hint: `No werewolf.json in this directory, so ${registry.namespace} is saved on this computer only. Run login again in the app to add it there for CI.` };
  const stored = JSON.parse(before.toString('utf8').replace(/^﻿/, ''));
  const entry = registry.tokenEnv ? { url: registry.url, headers: { Authorization: `Bearer \${${registry.tokenEnv}}` } } : registry.url;
  const existing = stored.registries?.[registry.namespace];
  if (existing !== undefined) {
    const url = typeof existing === 'string' ? existing : existing?.url;
    return { changedFiles: [], hint: url === registry.url ? null : `werewolf.json maps ${registry.namespace} to ${url}; it was left as it is.` };
  }
  const after = Buffer.from(JSON.stringify({ ...stored, registries: { ...stored.registries, [registry.namespace]: entry } }, null, 2) + '\n');
  const { changedFiles } = await applyWritePlan({ project: { root }, plan: { files: [{ path: 'werewolf.json', before, after, ownership: 'user-managed-block' }], conflicts: [] } });
  return { changedFiles, hint: null };
}

export async function login({ target, cwd, json }, io = {}) {
  const root = await fs.realpath(path.resolve(io.cwd ?? process.cwd(), cwd ?? '.')).catch(() => {
    throw new WerewolfError('WW_PROJECT_ROOT', `No directory at ${cwd}.`, { exitCode: 2 });
  });
  const env = io.env ?? process.env;
  const file = io.credentialsFile ?? credentialsPath({ env });
  const credentials = await readCredentials(file);
  const base = await chooseBase(target, { root, credentials });
  const registry = await discover(base, io);
  if (target && !isUrl(target) && target !== registry.namespace) throw loginError(`${base} serves ${registry.namespace}, not ${target}.`);
  const { token, email } = await deviceToken(registry, base, { json }, io);
  await writeCredentials(file, { ...await readCredentials(file), [registry.namespace]: {
    url: registry.url, token, ...(email && { email }), base, ...(registry.revocationUrl && { revocationUrl: registry.revocationUrl }), savedAt: new Date().toISOString() } });
  const project = await addToProject(root, registry);
  const hints = [project.hint, registry.tokenEnv && `For CI, create a key on the registry's account page and set ${registry.tokenEnv}.`].filter(Boolean);
  return { namespace: registry.namespace, email, registry: registry.url, credentialsFile: file, changedFiles: project.changedFiles, hints,
    message: `Signed in to ${registry.namespace}${email ? ` as ${email}` : ''}. Install with npx werewolf-ui add ${registry.namespace}/<name>.` };
}

export async function logout({ target }, io = {}) {
  const env = io.env ?? process.env;
  const file = io.credentialsFile ?? credentialsPath({ env });
  const credentials = await readCredentials(file);
  const namespaces = Object.keys(credentials);
  if (target && !credentials[target]) return { namespace: target, removed: false, revoked: false, changedFiles: [], message: `Not signed in to ${target}.` };
  if (!target && namespaces.length > 1) throw argumentError(`Signed in to ${namespaces.join(', ')}. Choose one: npx werewolf-ui logout <namespace>.`);
  const namespace = target ?? namespaces[0];
  if (!namespace) return { namespace: null, removed: false, revoked: false, changedFiles: [], message: 'Not signed in to any registry.' };
  const { token, revocationUrl } = credentials[namespace];
  let revoked = false;
  if (revocationUrl) {
    // Best effort: the local token is removed even when the registry cannot be reached.
    try { revoked = (await requestJson(revocationUrl, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, fetch: io.fetch, signal: io.signal, label: 'The registry' })).ok; }
    catch { revoked = false; }
  }
  const { [namespace]: _removed, ...rest } = credentials;
  await writeCredentials(file, rest);
  return { namespace, removed: true, revoked, changedFiles: [],
    message: `Signed out of ${namespace}.${revocationUrl && !revoked ? ' The registry could not be told; revoke the key on its account page.' : ''}` };
}
