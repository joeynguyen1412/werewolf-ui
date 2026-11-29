import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { normalizeIndex } from '../../core/src/registry-index.mjs';
import { BUILTIN_NAMESPACE, checkRegistryUrl, findRegistry, registryHeaders, requestJson, validateRegistries } from '../../cli/src/registries.mjs';
import { credentialsPath, readCredentials } from '../../cli/src/credentials.mjs';
import { readProjectJson } from '../../cli/src/project-config.mjs';
import { DISCOVERY_PATH } from '../../cli/src/commands/login.mjs';

// Remote registry indexes for list_components, search and get_component (docs/specs/2026-11-05-registry-index-discovery-design.md).
// Registries come from the free site's description (its `related` list), the app's werewolf.json and the registries the
// user signed in to. A registry's index is read only with a key for its namespace and shown only as the registry returns
// it (Joey, 2026-11-21: an agent that sees Pro metadata can rebuild Pro screens). Without a key nothing of that registry
// is requested, cached or shown. A remote failure is a warning, never a tool failure.
// Security: a werewolf.json entry is used only for a registry the free site lists in `related`. An app you cloned could
// otherwise map a namespace to its own host with `Bearer ${ANY_VAR}`, and an agent listing components would send that
// variable there unasked. Other registries need the key saved by login.

const TTL = 60 * 60 * 1000;
const TIMEOUT = 3000;
const DESCRIPTION_BYTES = 64 * 1024;
const INDEX_BYTES = 1024 * 1024;
const MAX_RELATED = 10;
const NAMESPACE = /^@[a-z0-9][a-z0-9._-]*$/;

export function cacheDirectory({ env = process.env, platform = process.platform, home = os.homedir() } = {}) {
  if (env.WEREWOLF_UI_CACHE_DIR) return env.WEREWOLF_UI_CACHE_DIR;
  if (platform === 'win32') return path.join(env.LOCALAPPDATA ?? path.join(home, 'AppData', 'Local'), 'werewolf-ui');
  return path.join(env.XDG_CACHE_HOME || path.join(home, '.cache'), 'werewolf-ui');
}

export const remoteIndexesOff = (env = process.env) => env.WEREWOLF_UI_OFFLINE === '1';

const warning = (code, message) => ({ code, severity: 'warning', message, suggestions: [], fix: null });
const baseOf = template => /^(.*)\/r\/\{name\}\.json$/.exec(template)?.[1] ?? null;

/** A base URL the loader may read: https (http only on loopback, like add and login), no credentials, query or fragment. */
function cleanBase(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = checkRegistryUrl(value.replace(/\/+$/, ''), 'Registry');
    if (url.search || url.hash) return null;
    return url.href.replace(/\/+$/, '');
  } catch { return null; }
}

/** Null when WEREWOLF_UI_OFFLINE=1. */
export function createRemoteIndex({ siteUrl, projectRoot, env = process.env, fetch = globalThis.fetch, cacheDir = cacheDirectory({ env }),
  credentialsFile = credentialsPath({ env }), now = Date.now }) {
  if (remoteIndexesOff(env)) return null;
  const freeBase = cleanBase(siteUrl);
  let memo = null;

  async function projectRegistries() {
    try { return validateRegistries((await readProjectJson(projectRoot, 'werewolf.json', { optional: true }))?.registries ?? {}, 'werewolf.json registries'); }
    catch { return {}; }
  }
  const savedCredentials = () => readCredentials(credentialsFile).catch(() => ({}));

  // A keyed index is cached under its URL and a hash of the key, so another key or no key never reads that copy.
  const cacheId = (url, authorization) => authorization ? `${url}\n${createHash('sha256').update(authorization).digest('hex')}` : url;
  const cacheFile = id => path.join(cacheDir, `${createHash('sha256').update(id).digest('hex')}.json`);
  async function readCache(id) {
    try {
      const cached = JSON.parse(await fs.readFile(cacheFile(id), 'utf8'));
      return cached?.url === id && Number.isFinite(cached.fetchedAt) ? cached : null;
    } catch { return null; }
  }
  async function writeCache(id, entry) {
    // Best effort: a read-only or full disk only costs a refetch next time.
    try {
      await fs.mkdir(cacheDir, { recursive: true });
      const staged = path.join(cacheDir, `.${randomUUID()}.tmp`);
      await fs.writeFile(staged, JSON.stringify({ url: id, ...entry }));
      await fs.rename(staged, cacheFile(id));
    } catch { /* ignored */ }
  }
  const dropCache = id => fs.rm(cacheFile(id), { force: true }).catch(() => {});

  /**
   * Returns { data }, { data, stale: true }, { missing: true } or { refused: status }; throws when nothing is usable.
   * Security: a keyed request revalidates on every read so the registry checks the key each time, and a refused key
   * never falls back to a cached copy.
   */
  async function cachedJson(url, maxBytes, signal, authorization = null) {
    const id = cacheId(url, authorization);
    const cached = await readCache(id);
    if (cached && !authorization && now() - cached.fetchedAt < TTL) return { data: cached.data };
    const headers = { ...(authorization ? { Authorization: authorization } : {}), ...(cached?.etag ? { 'If-None-Match': cached.etag } : {}) };
    let response;
    try {
      response = await requestJson(url, { fetch, signal, timeout: TIMEOUT, maxBytes, label: url, notModified: Boolean(cached?.etag), headers });
    } catch (error) {
      const refused = { WW_REGISTRY_AUTH: 401, WW_REGISTRY_ACCESS: 403 }[error?.code];
      if (authorization && refused) {
        await dropCache(id);
        return { refused };
      }
      if (cached) return { data: cached.data, stale: true };
      throw new Error(error?.message ?? 'network error');
    }
    if (response.status === 304 && cached) {
      await writeCache(id, { ...cached, fetchedAt: now() });
      return { data: cached.data };
    }
    if (response.status === 404) return { missing: true };
    if (!response.ok || response.data === null) {
      if (cached) return { data: cached.data, stale: true };
      throw new Error(`it answered ${response.status}${response.data === null && response.ok ? ' without JSON' : ''}`);
    }
    await writeCache(id, { etag: response.headers?.get?.('etag') ?? null, fetchedAt: now(), data: response.data });
    return { data: response.data };
  }

  /**
   * The Authorization value `add` would send to this registry, or null. The project entry wins, then the key saved by
   * login. Security: it is used only when that registry lives at this base, so a key never reaches another host, and a
   * project entry only for a base in `trusted` (the free site's related list).
   */
  async function authorizationFor(namespace, base, trusted) {
    const credentials = await savedCredentials();
    const project = trusted.includes(base) ? await projectRegistries() : {};
    const registry = findRegistry(namespace, { registries: project, credentials });
    if (!registry) return null;
    const saved = credentials[namespace];
    const home = registry.source === 'login' ? cleanBase(saved?.base ?? baseOf(saved?.url ?? '') ?? '') : cleanBase(baseOf(registry.url) ?? '');
    if (home !== base) return null;
    const { headers } = registryHeaders(registry, { env, credential: saved });
    const value = Object.entries(headers).find(([name]) => name.toLowerCase() === 'authorization')?.[1];
    return typeof value === 'string' && /^\S+ \S+/.test(value.trim()) ? value.trim() : null;
  }

  async function description(base, signal) {
    return cachedJson(`${base}/${DISCOVERY_PATH}`, DESCRIPTION_BYTES, signal);
  }

  /** The free site's `related` list: read from that site only, never followed from any other registry. */
  async function relatedRegistries(signal) {
    if (!freeBase) return { related: [], stale: false };
    const described = await description(freeBase, signal);
    const related = !described.missing && Array.isArray(described.data?.related) ? described.data.related.map(cleanBase).filter(Boolean).slice(0, MAX_RELATED) : [];
    return { related, stale: Boolean(described.stale) };
  }

  /** Entries and warnings for one registry. `expected` is the namespace the user configured for it, if any. */
  async function readRegistry(base, expected, signal, trusted) {
    const warnings = [];
    let stale = false;
    const described = await description(base, signal).catch(error => { warnings.push(warning('WW_REMOTE_INDEX', `Could not read the registry description of ${base} (${error.message}). Its entries were skipped.`)); return null; });
    if (!described || described.missing) return { entries: [], warnings };
    stale ||= Boolean(described.stale);
    const data = described.data;
    if (!data || typeof data !== 'object' || data.schemaVersion !== 1 || typeof data.namespace !== 'string' || !NAMESPACE.test(data.namespace)) {
      return { entries: [], warnings: [warning('WW_REMOTE_INDEX', `${base}/${DISCOVERY_PATH} is not a registry description. It was skipped.`)] };
    }
    // The built-in namespace is the bundled catalog; no remote index may add to it or stand in for it.
    if (data.namespace === BUILTIN_NAMESPACE || data.index === undefined) return { entries: [], warnings };
    if (expected && data.namespace !== expected) {
      return { entries: [], warnings: [warning('WW_REMOTE_INDEX', `${base} describes itself as ${data.namespace}, but it is configured as ${expected}. It was skipped.`)] };
    }
    let index;
    try {
      const url = typeof data.index === 'string' ? checkRegistryUrl(new URL(data.index, `${base}/`).href, 'Index') : null;
      if (!url || url.origin !== new URL(base).origin) throw new Error('other origin');
      index = url.href;
    } catch {
      return { entries: [], warnings: [warning('WW_REMOTE_INDEX', `The index of ${base} is not on the same site as the registry. It was skipped.`)] };
    }
    const authorization = await authorizationFor(data.namespace, base, trusted);
    // No key: no request, no warning and no entry. A copy cached by an older version without a key is removed.
    if (!authorization) {
      await dropCache(cacheId(index, null));
      return { entries: [], warnings };
    }
    try {
      const loaded = await cachedJson(index, INDEX_BYTES, signal, authorization);
      if (loaded.refused) {
        return { entries: [], warnings: [...warnings, warning('WW_REMOTE_INDEX', `${base} refused the key for ${data.namespace} (${loaded.refused}). Its entries were skipped. Sign in again with npx werewolf-ui login ${base}, or check the license on the registry's account page.`)] };
      }
      if (loaded.missing) throw new Error('it answered 404');
      stale ||= Boolean(loaded.stale);
      const { entries, dropped } = normalizeIndex(loaded.data, { namespace: data.namespace, registry: base, index });
      if (dropped) warnings.push(warning('WW_REMOTE_INDEX', `${dropped} ${dropped === 1 ? 'entry' : 'entries'} in the index of ${base} could not be read and ${dropped === 1 ? 'was' : 'were'} skipped.`));
      if (stale) warnings.push(warning('WW_REMOTE_INDEX_STALE', `Could not reach ${base}; its entries come from a copy older than an hour.`));
      return { entries, warnings };
    } catch (error) {
      const reason = error?.code === 'WW_REMOTE_INDEX' ? error.message : `Could not read the index of ${base} (${error.message}). Its entries were skipped.`;
      return { entries: [], warnings: [...warnings, warning('WW_REMOTE_INDEX', reason)] };
    }
  }

  async function loadAll(signal) {
    const warnings = [];
    const bases = new Map();
    const add = (base, expected = null) => { if (base && base !== freeBase && !bases.has(base)) bases.set(base, expected); };
    let related = [];
    let freeStale = false;
    try { ({ related, stale: freeStale } = await relatedRegistries(signal)); }
    catch (error) {
      warnings.push(warning('WW_REMOTE_INDEX', `Could not read the registry description of ${freeBase} (${error.message}). Related registries were skipped.`));
    }
    for (const [namespace, registry] of Object.entries(await projectRegistries())) {
      const base = cleanBase(baseOf(registry.url) ?? '');
      if (related.includes(base)) add(base, namespace);
    }
    for (const [namespace, saved] of Object.entries(await savedCredentials())) add(cleanBase(saved.base ?? baseOf(saved.url) ?? ''), namespace);
    for (const base of related) add(base);
    if (freeStale && related.length) warnings.push(warning('WW_REMOTE_INDEX_STALE', `Could not reach ${freeBase}; its list of related registries comes from a copy older than an hour.`));
    const results = await Promise.all([...bases].map(([base, expected]) => readRegistry(base, expected, signal, related)));
    return { entries: results.flatMap(result => result.entries), warnings: [...warnings, ...results.flatMap(result => result.warnings)] };
  }

  return {
    /** Entries from every reachable registry index, plus warnings. Never throws. */
    async load({ signal } = {}) {
      if (memo && now() - memo.at < TTL) return memo.result;
      let result;
      try { result = await loadAll(signal); }
      catch { result = { entries: [], warnings: [warning('WW_REMOTE_INDEX', 'Remote registry indexes could not be read. Only the bundled catalog is shown.')] }; }
      // A cancelled call is not remembered, so the next call tries again.
      if (!signal?.aborted) memo = { at: now(), result };
      return result;
    },
    /** Whether a key for the namespace is available here, without ever returning the key. */
    async keyStatus(namespace, base) {
      const { related } = await relatedRegistries().catch(() => ({ related: [] }));
      const keyAvailable = Boolean(await authorizationFor(namespace, cleanBase(base), related));
      return { keyAvailable, signIn: keyAvailable ? null : `npx werewolf-ui login ${base}` };
    },
  };
}
