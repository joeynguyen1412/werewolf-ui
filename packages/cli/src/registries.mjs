import { WerewolfError } from '../../core/src/errors.mjs';
import { validateRelativePath } from '../../core/src/path-policy.mjs';
import { projectError } from './project-config.mjs';

// Remote registries, configured per project as `registries` in werewolf.json or components.json:
// { "@acme": "https://acme.dev/r/{name}.json" } or { "@acme": { "url": ..., "headers": { "Authorization": "Bearer ${ACME_KEY}" }, "params": {} } }.
// The shape matches the registries field other registry tools read, so one entry serves both.
export const BUILTIN_NAMESPACE = '@werewolf';
const NAMESPACE = /^@[a-z0-9][a-z0-9._-]*$/;
const ITEM = /^[a-z0-9][a-z0-9._-]*$/;
const MAX_ITEMS = 64;
const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT = 30_000;

const argumentError = message => new WerewolfError('WW_ARGUMENT', message, { exitCode: 2 });
const responseError = (message, details) => new WerewolfError('WW_REGISTRY_RESPONSE', message, { details });

const URL_NAME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * A full registry item URL, such as https://acme.dev/r/page.json. The item name is the file name without .json.
 * The URL gets no headers and no saved key, so a token never leaves for a host that the user did not configure.
 */
export function parseItemUrl(value, makeError = argumentError) {
  let url;
  try { url = checkRegistryUrl(value, `Item URL ${JSON.stringify(value)}`); }
  catch (cause) { throw makeError(cause.message); }
  url.hash = '';
  let item;
  try { item = decodeURIComponent(url.pathname.split('/').pop() ?? '').replace(/\.json$/i, ''); }
  catch { item = ''; }
  if (!ITEM.test(item)) throw makeError(`Item URL ${JSON.stringify(value)} must end in <name>.json.`);
  return { namespace: url.origin, item, url: url.href };
}

/**
 * `@werewolf/button` and `button` install from the bundled catalog; any other `@namespace/item` from a remote registry;
 * an https URL (http only on localhost) from that URL.
 */
export function parseItemName(name) {
  if (URL_NAME.test(name)) return parseItemUrl(name);
  if (!name.startsWith('@')) return { namespace: null, item: name };
  const split = name.indexOf('/');
  const namespace = name.slice(0, split);
  const item = name.slice(split + 1);
  if (split < 0 || !NAMESPACE.test(namespace) || !ITEM.test(item)) throw argumentError(`Invalid item name ${JSON.stringify(name)}. Use <name> or @<namespace>/<name>.`);
  return namespace === BUILTIN_NAMESPACE ? { namespace: null, item } : { namespace, item };
}

/** Plain https, or http on the loopback interface for local development. */
export function checkRegistryUrl(value, label) {
  let url;
  try { url = new URL(value); } catch { throw projectError('WW_PROJECT_CONFIG', `${label} is not a valid URL.`); }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) throw projectError('WW_PROJECT_CONFIG', `${label} must use https (http only for localhost).`);
  if (url.username || url.password) throw projectError('WW_PROJECT_CONFIG', `${label} must not carry credentials. Use headers.`);
  return url;
}

function stringMap(value, label) {
  if (value === undefined) return {};
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.values(value).some(entry => typeof entry !== 'string')) {
    throw projectError('WW_PROJECT_CONFIG', `${label} must map names to strings.`);
  }
  return { ...value };
}

export function validateRegistries(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw projectError('WW_PROJECT_CONFIG', `${label} must be an object.`);
  const registries = {};
  for (const [namespace, entry] of Object.entries(value)) {
    if (!NAMESPACE.test(namespace)) throw projectError('WW_PROJECT_CONFIG', `${label} namespace ${namespace} must look like @name.`);
    // The built-in catalog is part of the package; a project cannot point it elsewhere.
    if (namespace === BUILTIN_NAMESPACE) continue;
    const config = typeof entry === 'string' ? { url: entry } : entry;
    if (!config || typeof config !== 'object' || Array.isArray(config) || typeof config.url !== 'string') throw projectError('WW_PROJECT_CONFIG', `${label}.${namespace} needs a url.`);
    for (const key of Object.keys(config)) if (!['url', 'headers', 'params'].includes(key)) throw projectError('WW_PROJECT_CONFIG', `Unknown ${label}.${namespace} field: ${key}.`);
    if (!config.url.includes('{name}')) throw projectError('WW_PROJECT_CONFIG', `${label}.${namespace} url must contain {name}.`);
    checkRegistryUrl(config.url.replaceAll('{name}', 'item'), `${label}.${namespace} url`);
    registries[namespace] = { url: config.url, headers: stringMap(config.headers, `${label}.${namespace} headers`), params: stringMap(config.params, `${label}.${namespace} params`) };
  }
  return registries;
}

/** ${NAME} reads the environment. A value whose variables are all unset is left out. */
function expand(value, env) {
  const names = [...value.matchAll(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g)].map(match => match[1]);
  const missing = names.filter(name => !env[name]);
  const text = value.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (_, name) => env[name] ?? '');
  return { text, names, missing };
}

/** The project entry wins; a namespace saved by login is used when the project has none. */
export function findRegistry(namespace, { registries = {}, credentials = {} }) {
  if (registries[namespace]) return { ...registries[namespace], source: 'project' };
  const saved = credentials[namespace];
  if (saved) return { url: saved.url, headers: {}, params: {}, source: 'login' };
  return null;
}

/**
 * Headers for one registry. Security: the token saved by login goes only to the URL it was saved for, so a project
 * that maps the namespace to another host never receives it.
 */
export function registryHeaders(registry, { env = {}, credential } = {}) {
  const headers = {};
  const missing = [];
  for (const [name, value] of Object.entries(registry.headers ?? {})) {
    const expanded = expand(value, env);
    if (expanded.names.length && expanded.missing.length) { missing.push(...expanded.missing); continue; }
    headers[name] = expanded.text;
  }
  const hasAuthorization = Object.keys(headers).some(name => name.toLowerCase() === 'authorization');
  if (!hasAuthorization && credential?.token && credential.url === registry.url) headers.Authorization = `Bearer ${credential.token}`;
  return { headers, missing: [...new Set(missing)] };
}

export function itemUrl(registry, name, env = {}) {
  const url = new URL(registry.url.replaceAll('{name}', encodeURIComponent(name)));
  for (const [key, value] of Object.entries(registry.params ?? {})) {
    const expanded = expand(value, env);
    if (!expanded.missing.length) url.searchParams.set(key, expanded.text);
  }
  return url;
}

const cleanMessage = value => typeof value === 'string' ? value.replace(/[\0-\x1f\x7f]+/g, ' ').trim().slice(0, 300) : '';

async function readLimited(response, maxBytes) {
  const declared = Number(response.headers.get('content-length'));
  if (declared > maxBytes) throw responseError(`Registry response is larger than ${maxBytes} bytes.`);
  const text = await response.text();
  if (Buffer.byteLength(text) > maxBytes) throw responseError(`Registry response is larger than ${maxBytes} bytes.`);
  return text;
}

/**
 * One request with a timeout. Network failures and HTTP errors become registry diagnostics.
 * `maxBytes` lowers the size limit; `notModified` accepts a 304 answer to a request sent with If-None-Match.
 */
export async function requestJson(url, { method = 'GET', headers = {}, body, fetch = globalThis.fetch, signal, timeout = TIMEOUT, label, authHint = '',
  maxBytes = MAX_BYTES, notModified = false }) {
  // AbortSignal.any arrived in Node 20.3; older 20.x releases keep the timeout alone.
  const combined = signal && AbortSignal.any ? AbortSignal.any([AbortSignal.timeout(timeout), signal]) : AbortSignal.timeout(timeout);
  let response;
  try {
    response = await fetch(url, { method, headers: { Accept: 'application/json', ...headers }, body, redirect: 'error', signal: combined });
  } catch (cause) {
    if (signal?.aborted) throw new WerewolfError('WW_CANCELLED', 'The request was cancelled.', { exitCode: 130, cause });
    const detail = cleanMessage(cause?.cause?.message ?? cause?.message);
    if (/redirect/i.test(detail)) throw responseError(`${label} redirected. Registry requests do not follow redirects.`);
    throw new WerewolfError('WW_REGISTRY_OFFLINE', `Cannot reach ${label} at ${new URL(url).origin}: ${detail || 'network error'}. Check the connection and retry.`, { cause });
  }
  const requested = new URL(url);
  if (notModified && response.status === 304) return { status: 304, ok: false, data: null, text: '', headers: response.headers };
  if (response.status >= 300 && response.status < 400) throw responseError(`${label} redirected. Registry requests do not follow redirects.`);
  if (response.url) {
    let landed;
    try { landed = new URL(response.url); } catch { throw responseError(`${label} answered from an unreadable URL.`); }
    if (landed.origin !== requested.origin) throw responseError(`${label} answered from ${landed.origin} instead of ${requested.origin}.`);
  }
  const text = await readLimited(response, maxBytes);
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* Reported below for success responses. */ }
  const serverMessage = cleanMessage(data?.message);
  const suffix = serverMessage ? ` ${serverMessage}` : '';
  if (response.status === 401) throw new WerewolfError('WW_REGISTRY_AUTH', `${label} needs a valid key.${suffix} ${authHint}`.trim(), { details: { status: 401, error: cleanMessage(data?.error) } });
  if (response.status === 403) throw new WerewolfError('WW_REGISTRY_ACCESS', `${label} refused this key.${suffix || ' The account has no access to this item.'}`, { details: { status: 403, error: cleanMessage(data?.error) } });
  return { status: response.status, ok: response.ok, data, text, headers: response.headers };
}

const ITEM_TYPES = ['registry:ui', 'registry:lib', 'registry:hook', 'registry:block', 'registry:component', 'registry:file', 'registry:item'];
export const NATIVE_FILE_TYPES = { ios: 'registry:native-ios', android: 'registry:native-android' };
const FILE_TYPES = ['registry:ui', 'registry:lib', 'registry:hook', 'registry:block', 'registry:component', 'registry:file', ...Object.values(NATIVE_FILE_TYPES)];
const UNSUPPORTED = ['devDependencies', 'cssVars', 'css', 'envVars', 'tailwind'];

export function validateItem(data, { namespace, name }) {
  const label = `${namespace}/${name}`;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw responseError(`${label} is not a registry item.`);
  if (data.name !== name) throw responseError(`${label} answered with item ${JSON.stringify(data.name)}.`);
  if (!ITEM_TYPES.includes(data.type)) throw responseError(`${label} has unsupported type ${JSON.stringify(data.type)}.`);
  for (const key of UNSUPPORTED) {
    const value = data[key];
    if (value !== undefined && !(Array.isArray(value) ? !value.length : value && typeof value === 'object' && !Object.keys(value).length)) {
      throw responseError(`${label} uses ${key}, which npx werewolf-ui add does not install yet.`);
    }
  }
  const strings = (value, field) => {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.some(entry => typeof entry !== 'string' || !entry)) throw responseError(`${label} ${field} must be a list of names.`);
    return value;
  };
  if (!Array.isArray(data.files) || !data.files.length) throw responseError(`${label} has no files.`);
  const files = data.files.map(file => {
    if (!file || typeof file.path !== 'string' || typeof file.content !== 'string' || !FILE_TYPES.includes(file.type)
      || (file.target !== undefined && typeof file.target !== 'string')) throw responseError(`${label} has a file without path, type or content.`);
    return { path: file.path, type: file.type, content: file.content, ...(file.target !== undefined && { target: file.target }) };
  });
  return { namespace, name, type: data.type, files, dependencies: strings(data.dependencies, 'dependencies'), registryDependencies: strings(data.registryDependencies, 'registryDependencies') };
}

const authHint = (namespace, missing) => `Run npx werewolf-ui login ${namespace}${missing.length ? `, or set ${missing.join(', ')}` : ''}.`;

/**
 * Fetches the requested remote items and the remote items they need. Built-in names they need are returned for the
 * bundled catalog. Nothing is written here.
 */
export async function resolveRemoteItems({ requested, registries, credentials, env = {}, fetch, signal, builtinName = () => null }) {
  const queue = requested.map(({ namespace, item, url }) => ({ namespace, item, url, requiredBy: null }));
  const seen = new Set();
  const items = [];
  const builtin = [];
  while (queue.length) {
    const { namespace, item, url: itemHref, requiredBy } = queue.shift();
    const key = itemHref ?? `${namespace}/${item}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (seen.size > MAX_ITEMS) throw responseError(`More than ${MAX_ITEMS} remote items are required. Check the registry for a dependency loop.`);
    if (itemHref) {
      const response = await requestJson(new URL(itemHref), { fetch, signal, label: `Registry item ${itemHref}` });
      if (response.status === 404) throw new WerewolfError('WW_REGISTRY_NOT_FOUND', `${key} does not exist${requiredBy ? ` (needed by ${requiredBy})` : ''}.`, { exitCode: 2 });
      if (!response.ok) throw responseError(`${key} answered ${response.status}.`, { status: response.status });
      if (response.data === null) throw responseError(`${key} answered with invalid JSON.`);
      const resolved = { ...validateItem(response.data, { namespace, name: item }), url: itemHref };
      items.push(resolved);
      for (const dependency of resolved.registryDependencies) {
        // A URL item may name its dependencies by URL. A URL of the bundled catalog installs the bundled item.
        const parsed = URL_NAME.test(dependency)
          ? parseItemUrl(dependency, message => responseError(`${key} has an unusable dependency: ${message}`))
          : parseItemName(dependency);
        const bundled = parsed.url ? builtinName(parsed) : null;
        if (bundled) builtin.push({ name: bundled, requiredBy: key });
        else if (parsed.namespace === null) builtin.push({ name: parsed.item, requiredBy: key });
        else queue.push({ ...parsed, requiredBy: key });
      }
      continue;
    }
    const registry = findRegistry(namespace, { registries, credentials });
    if (!registry) {
      throw new WerewolfError('WW_REGISTRY_UNKNOWN', `No registry is configured for ${namespace}${requiredBy ? ` (needed by ${requiredBy})` : ''}. Run npx werewolf-ui login <registry-url>, or add ${namespace} to registries in werewolf.json.`, { exitCode: 2 });
    }
    const { headers, missing } = registryHeaders(registry, { env, credential: credentials[namespace] });
    const url = itemUrl(registry, item, env);
    const response = await requestJson(url, { headers, fetch, signal, label: `Registry ${namespace}`, authHint: authHint(namespace, missing) });
    if (response.status === 404) throw new WerewolfError('WW_REGISTRY_NOT_FOUND', `${key} does not exist in its registry${requiredBy ? ` (needed by ${requiredBy})` : ''}.`, { exitCode: 2 });
    if (!response.ok) throw responseError(`Registry ${namespace} answered ${response.status} for ${item}.`, { status: response.status });
    if (response.data === null) throw responseError(`Registry ${namespace} answered ${item} with invalid JSON.`);
    const resolved = validateItem(response.data, { namespace, name: item });
    items.push(resolved);
    for (const dependency of resolved.registryDependencies) {
      if (/^[a-z]+:/i.test(dependency)) throw responseError(`${key} depends on a URL (${dependency}). Only named dependencies are supported.`);
      const parsed = parseItemName(dependency);
      if (parsed.namespace === null) builtin.push({ name: parsed.item, requiredBy: key });
      else queue.push({ ...parsed, requiredBy: key });
    }
  }
  return { items, builtin };
}

const TOOLING = /(?:^|\/)(?:[^/]*config\.[^/]+|middleware\.ts|instrumentation\.ts|proxy\.ts|AGENTS\.md|CLAUDE\.md|GEMINI\.md|vercel\.json|Jenkinsfile|pnpm-workspace\.yaml)$/i;

function remoteRoots(directories) {
  const ui = directories.ui.replaceAll('\\', '/').replace(/\/+$/, '');
  const components = ui.endsWith('/ui') ? ui.slice(0, -3).replace(/\/+$/, '') : ui === 'ui' ? null : ui;
  return [ui, components, directories.lib, directories.hooks, 'styles']
    .filter(root => typeof root === 'string' && root !== '')
    .map(root => root.replaceAll('\\', '/').replace(/\/+$/, ''));
}

/** Remote files may land under the app's ui, components, lib, hooks or styles directories, or at app/page.tsx. */
export function remoteWritable(target, directories) {
  if (TOOLING.test(target)) return false;
  if (target === 'app/page.tsx') return true;
  return remoteRoots(directories).some(root => target === root || target.startsWith(`${root}/`));
}

/**
 * Where a remote file lands. Targets follow the usual registry layout and move with the app's directories:
 * components/ui/ → the ui directory, components/ → its parent, lib/ and hooks/ → those directories, ~/ → the app root.
 */
export function remoteDestination(file, directories) {
  const ui = directories.ui.replaceAll('\\', '/');
  const components = ui.endsWith('/ui') ? ui.slice(0, -3) : ui === 'ui' ? null : ui;
  const base = file.path.split('/').pop();
  // Registry source files in subfolders (vue/ui/<folder>/, svelte/ui/<folder>/, angular/ui/, lib/chart/) keep their subfolder when no target is set.
  const subpath = /^registry\/werewolf\/(?:(?:vue|svelte|angular)\/)?(ui|lib|hooks)\/(.+)$/.exec(file.path);
  const defaultTarget = subpath
    ? `${subpath[1] === 'ui' ? 'components/ui' : subpath[1]}/${subpath[2]}`
    : {
      'registry:ui': `components/ui/${base}`, 'registry:lib': `lib/${base}`, 'registry:hook': `hooks/${base}`,
      'registry:block': `components/${base}`, 'registry:component': `components/${base}`,
    }[file.type];
  const target = file.target ?? defaultTarget;
  if (!target) throw responseError(`${file.path} (${file.type}) needs a target.`);
  const mapped = [['~/', ''], ['components/ui/', `${ui}/`], ['components/', components === null ? null : `${components}/`],
    ['lib/', `${directories.lib.replaceAll('\\', '/')}/`], ['hooks/', `${directories.hooks.replaceAll('\\', '/')}/`]]
    .find(([prefix]) => target.startsWith(prefix));
  if (mapped && mapped[1] === null) throw responseError(`Cannot place ${target}: the ui directory has no parent components directory.`);
  let result = mapped ? mapped[1] + target.slice(mapped[0].length) : target;
  try { result = validateRelativePath(result); }
  catch (cause) { throw responseError(`Unsafe target ${JSON.stringify(file.target ?? result)} in ${file.path}.`, { cause: cause.message }); }
  if (!remoteWritable(result, directories)) throw responseError(`Registry items may not write ${result}.`);
  return result;
}
