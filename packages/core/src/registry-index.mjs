import { WerewolfError } from './errors.mjs';
import { relevance } from './search-score.mjs';

// A remote registry index (components/registry-index.schema.json) lists screens, effects and motion pieces another
// registry offers. Its text comes from a site the user may never have visited, so every field is untrusted data:
// cleaned, capped and labelled with its source before an agent sees it. No network code here.

const NAMESPACE = /^@[a-z0-9][a-z0-9._-]*$/;
const NAME = /^[a-z0-9][a-z0-9._-]*$/;
const REGION = /^[a-z][a-z0-9-]*$/;
const NPM = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/;
const KINDS = ['screen', 'effect', 'motion'];
const SHELLS = ['sidebar', 'topbar', 'focus', 'steps', 'marketing', 'mobile'];
const LAYOUTS = ['split', 'state'];
const APPLIES = ['attribute', 'wrapper', 'hook', 'component'];
const ACCESS = ['key', 'open'];
const PLATFORMS = ['web', 'ios', 'android'];
export const REMOTE_KINDS = Object.freeze([...KINDS]);
export const MAX_ENTRIES = 500;

// C0 and C1 controls, and the characters that reorder text on screen (bidirectional embeddings, overrides, isolates).
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g;
const BIDI = /[‎‏‪-‮⁦-⁩]/g;

/** One line of text: controls become spaces, reordering characters go, whitespace collapses, then the cap. */
export function cleanLine(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(BIDI, '').replace(CONTROL, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Code text: keeps line breaks and tabs, drops every other control and reordering character. */
export function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n?/g, '\n').replace(BIDI, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '').trim().slice(0, max);
}

function cleanUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

const lines = (value, max) => Array.isArray(value) ? value.map(line => cleanLine(line, 200)).filter(Boolean).slice(0, max) : [];

function validPlatformMap(value, platforms, valid) {
  return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length > 0
    && Object.entries(value).every(([key, item]) => key !== 'web' && platforms?.includes(key) && valid(item));
}

function cleanRecipe(value, platforms) {
  if (!value || typeof value !== 'object') return null;
  const hasShell = value.shell !== undefined;
  const hasShells = value.shells !== undefined;
  if (hasShell === hasShells) return null;
  if (hasShell && !SHELLS.includes(value.shell)) return null;
  if (hasShells && (!Array.isArray(value.shells) || !value.shells.length || value.shells.some(shell => !SHELLS.includes(shell)))) return null;
  if (value.layout !== undefined && !LAYOUTS.includes(value.layout)) return null;
  if (!Array.isArray(value.regions) || !value.regions.length) return null;
  const regions = value.regions.slice(0, 12).map(region => {
    if (!region || typeof region.region !== 'string' || !REGION.test(region.region) || !Array.isArray(region.components)) return null;
    const components = region.components.filter(name => typeof name === 'string' && REGION.test(name)).slice(0, 20).map(name => name.slice(0, 64));
    const extra = region.platformComponents;
    if (extra !== undefined && !validPlatformMap(extra, platforms, names => Array.isArray(names) && names.length > 0 && names.length <= 20
      && new Set(names).size === names.length && names.every(name => typeof name === 'string' && name.length <= 64 && REGION.test(name)))) return null;
    return { region: region.region.slice(0, 64), components, ...(extra && { platformComponents: structuredClone(extra) }) };
  });
  if (regions.includes(null)) return null;
  return { ...(hasShell ? { shell: value.shell } : { shells: [...new Set(value.shells)] }), ...(value.layout && { layout: value.layout }), regions };
}

/** One cleaned entry, or null when a required field is missing or invalid after cleaning. */
function cleanEntry(raw, { namespace, registry, index }) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (typeof raw.name !== 'string' || raw.name.length > 64 || !NAME.test(raw.name)) return null;
  if (typeof raw.item !== 'string' || raw.item.length > 64 || !NAME.test(raw.item)) return null;
  if (!KINDS.includes(raw.kind) || !ACCESS.includes(raw.access)) return null;
  const title = cleanLine(raw.title, 120);
  const summary = cleanLine(raw.summary, 500);
  const useWhen = lines(raw.useWhen, 20);
  const usage = { api: cleanLine(raw.usage?.api, 500), example: cleanText(raw.usage?.example, 4000) };
  if (!title || !summary || !useWhen.length || !usage.api || !usage.example) return null;
  if (typeof raw.needs?.client !== 'boolean') return null;
  const npm = Array.isArray(raw.needs.npm) ? raw.needs.npm.filter(name => typeof name === 'string' && name.length <= 214 && NPM.test(name)).slice(0, 20) : [];
  const preview = Object.fromEntries(['image', 'video'].map(key => [key, cleanUrl(raw.preview?.[key])]).filter(([, url]) => url));
  const guide = cleanUrl(raw.guide);
  if (raw.platforms !== undefined && (!Array.isArray(raw.platforms) || !raw.platforms.length || new Set(raw.platforms).size !== raw.platforms.length
    || raw.platforms.some(platform => !PLATFORMS.includes(platform)))) return null;
  if (raw.platformItems !== undefined && !validPlatformMap(raw.platformItems, raw.platforms,
    item => typeof item === 'string' && item.length <= 64 && NAME.test(item))) return null;
  const avoidWhen = lines(raw.avoidWhen, 20);
  const entry = {
    name: `${namespace}/${raw.name}`, namespace, kind: raw.kind, title, summary, useWhen, ...(avoidWhen.length && { avoidWhen }),
    ...(raw.platformItems && { platformItems: { ...raw.platformItems } }),
    ...(raw.platforms && { platforms: [...raw.platforms] }), item: raw.item, ...(Object.keys(preview).length && { preview }), usage, needs: { client: raw.needs.client, npm }, access: raw.access,
    ...(guide && { guide }),
  };
  if (raw.kind === 'screen') {
    if (raw.appliesTo !== undefined || raw.reducedMotion !== undefined || raw.forcedColors !== undefined) return null;
    const recipe = cleanRecipe(raw.recipe, raw.platforms);
    if (!recipe) return null;
    entry.recipe = recipe;
  } else {
    if (raw.recipe !== undefined || !APPLIES.includes(raw.appliesTo)) return null;
    const reducedMotion = cleanLine(raw.reducedMotion, 300);
    if (!reducedMotion) return null;
    const forcedColors = cleanLine(raw.forcedColors, 300);
    Object.assign(entry, { appliesTo: raw.appliesTo, reducedMotion, ...(forcedColors && { forcedColors }) });
  }
  entry.source = { registry, index, trust: 'untrusted' };
  return entry;
}

/**
 * Validates an index for the namespace its registry description declared, then cleans every entry.
 * A broken envelope throws WW_REMOTE_INDEX; a broken entry is dropped and counted, so one bad entry never hides the rest.
 */
export function normalizeIndex(data, { namespace, registry, index }) {
  const invalid = reason => new WerewolfError('WW_REMOTE_INDEX', `The index at ${index} ${reason}. It was skipped.`);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid('is not an index');
  if (data.schemaVersion !== 1) throw invalid('has an unsupported schemaVersion');
  if (typeof data.namespace !== 'string' || !NAMESPACE.test(data.namespace) || data.namespace !== namespace) throw invalid(`is not for ${namespace}`);
  if (!Array.isArray(data.entries)) throw invalid('has no entries list');
  const seen = new Set();
  const entries = [];
  let dropped = 0;
  for (const raw of data.entries) {
    const entry = entries.length < MAX_ENTRIES ? cleanEntry(raw, { namespace, registry, index }) : null;
    if (!entry || seen.has(entry.name)) { dropped++; continue; }
    seen.add(entry.name);
    entries.push(entry);
  }
  return { namespace, entries, dropped };
}

/** Entries that install on a platform. An entry without `platforms` is web only. */
export function entriesForPlatform(entries, platform) {
  return entries.filter(entry => (entry.platforms ?? ['web']).includes(platform)).map(({ platformItems, recipe, ...entry }) => {
    const item = platformItems?.[platform] ?? entry.item;
    if (!recipe) return { ...entry, item };
    const regions = recipe.regions.map(({ region, components, platformComponents }) => ({
      region, components: platformComponents?.[platform] ? [...new Set([...components, ...platformComponents[platform]])] : components,
    }));
    return { ...entry, item, recipe: { ...recipe, regions } };
  });
}

/** A short fingerprint of the remote set, so a cursor goes stale when the remote entries change. */
export function remoteFingerprint(entries) {
  let hash = 0;
  for (const char of entries.map(entry => entry.name).join('\n')) hash = (Math.imul(hash, 31) + char.codePointAt(0)) | 0;
  return `${entries.length}:${(hash >>> 0).toString(36)}`;
}

/** The compact record list_components returns for a remote entry. */
export function remoteListRecord({ name, namespace, kind, title, summary, item, access, useWhen, platforms, source }) {
  return { name, namespace, kind, title, summary, item, access, useWhen, ...(platforms && { platforms }), source };
}

/**
 * Remote entries for one search, as { record, relevance }: any query word in the name, title, summary or a useWhen line
 * counts, weighted like the catalog. Scores follow the catalog: 3 for the exact entry name, 2 when the name contains
 * the query, 1 otherwise.
 */
export function remoteSearchRecords(entries, { normalized, terms, kind }) {
  return entries.filter(entry => kind === 'all' || kind === entry.kind)
    .map(entry => ({ entry, relevance: relevance(terms, {
      name: [entry.name, entry.title].join('\n').toLowerCase(),
      useWhen: entry.useWhen.join('\n').toLowerCase(),
      text: entry.summary.toLowerCase(),
    }) }))
    .filter(match => match.relevance > 0)
    .map(({ entry: { name, namespace, kind: entryKind, title, summary, item, access, platforms, source }, relevance: value }) => {
      const short = name.slice(namespace.length + 1);
      return { relevance: value, record: { kind: entryKind, name, namespace, title, description: summary, item, access,
        ...(platforms && { platforms }), source, score: short === normalized || name === normalized ? 3 : name.includes(normalized) ? 2 : 1 } };
    });
}
