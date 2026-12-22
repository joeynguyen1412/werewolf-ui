import path from 'node:path';
import { readProjectJson, object, projectError } from './project-config.mjs';
import { resolveProjectPath, validateRelativePath } from '../../core/src/path-policy.mjs';

const PACKAGE_CONFIG = /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+(?:\/[a-z0-9._-]+)*$/i;

function isPackageConfig(target) {
  return typeof target === 'string' && !target.startsWith('.') && !/^[\\/]/.test(target) && !/[\0:]/.test(target)
    && !target.split('/').includes('..') && PACKAGE_CONFIG.test(target);
}

function relativeConfigPath(from, target) {
  if (typeof target !== 'string' || !target.startsWith('.') || /^[\\/]/.test(target) || /[\0:]/.test(target)) {
    throw projectError('WW_PROJECT_ALIAS', 'Compiler config extends must reference a local relative config. Supply local alias mappings explicitly.');
  }
  const relative = path.posix.normalize(path.posix.join(path.posix.dirname(from), target.replaceAll('\\', '/')));
  return validateRelativePath(path.posix.extname(relative) ? relative : `${relative}.json`);
}

async function loadCompiler(root, file, ancestors = new Set()) {
  if (ancestors.has(file)) throw projectError('WW_PROJECT_ALIAS', `Compiler config cycle at ${file}.`);
  let config;
  try {
    config = await readProjectJson(root, file, { comments: true });
  } catch (cause) {
    if (cause.code === 'WW_PATH' && cause.cause?.code === 'ENOENT' && /^\.nuxt(?:\/|$)/.test(file)) {
      throw projectError('WW_PROJECT_ALIAS', `Generated Nuxt compiler config ${file} is missing. Run npx nuxt prepare before npx werewolf-ui init.`, cause);
    }
    if (cause.code === 'WW_PATH' && cause.cause?.code === 'ENOENT' && /^\.svelte-kit(?:\/|$)/.test(file)) {
      throw projectError('WW_PROJECT_ALIAS', `Generated SvelteKit compiler config ${file} is missing. Run npx svelte-kit sync before npx werewolf-ui init.`, cause);
    }
    throw cause;
  }
  const chain = new Set([...ancestors, file]);
  let inherited = { base: '.', mappings: [], hasLocalBase: false };
  if (config.extends !== undefined) {
    if (typeof config.extends !== 'string' && (!Array.isArray(config.extends) || config.extends.some(entry => typeof entry !== 'string'))) {
      throw projectError('WW_PROJECT_ALIAS', `${file} extends must be a string or array of strings.`);
    }
    const list = Array.isArray(config.extends) ? config.extends : [config.extends];
    for (const entry of list) {
      if (isPackageConfig(entry)) continue;
      const loaded = await loadCompiler(root, relativeConfigPath(file, entry), chain);
      inherited = { base: loaded.base, mappings: [...inherited.mappings, ...loaded.mappings], hasLocalBase: true };
    }
  }
  const options = config.compilerOptions === undefined ? {} : object(config.compilerOptions, `${file} compilerOptions`);
  if (options.baseUrl !== undefined && (typeof options.baseUrl !== 'string' || /^[\\/]|[\0:]/.test(options.baseUrl))) throw projectError('WW_PROJECT_ALIAS', `${file} baseUrl must be a relative directory.`);
  const base = options.baseUrl === undefined ? (inherited.hasLocalBase ? inherited.base : path.posix.dirname(file))
    : path.posix.normalize(path.posix.join(path.posix.dirname(file), options.baseUrl));
  let mappings = inherited.mappings;
  if (options.paths !== undefined) {
    object(options.paths, `${file} paths`);
    mappings = Object.entries(options.paths).map(([pattern, targets]) => {
      if (!Array.isArray(targets) || !targets.length || targets.some(target => typeof target !== 'string')) throw projectError('WW_PROJECT_ALIAS', `Invalid compiler paths entry ${pattern}.`);
      return { pattern, targets, base: options.baseUrl === undefined && !inherited.hasLocalBase ? path.posix.dirname(file) : base };
    });
  }
  return { base, mappings, references: config.references ?? [] };
}

export async function compilerMappings(root) {
  const mappings = [];
  for (const file of ['tsconfig.json', 'jsconfig.json']) {
    if (!await readProjectJson(root, file, { optional: true, comments: true })) continue;
    const config = await loadCompiler(root, file);
    mappings.push(...config.mappings);
    if (!Array.isArray(config.references)) throw projectError('WW_PROJECT_ALIAS', `${file} references must be an array.`);
    const referenced = [];
    for (const reference of config.references) {
      if (!reference || typeof reference !== 'object' || typeof reference.path !== 'string') {
        throw projectError('WW_PROJECT_ALIAS', `${file} reference entries must specify a relative path.`);
      }
      const referencePath = relativeConfigPath(file, reference.path);
      const loaded = await loadCompiler(root, referencePath);
      referenced.push({ path: referencePath, mappings: loaded.mappings });
    }
    // Solution configs split the browser app from server and tooling references; UI aliases follow the app config.
    const appReferences = referenced.filter(entry => /(?:^|\/)tsconfig\.app\.json$/.test(entry.path) && entry.mappings.length > 0);
    for (const entry of (appReferences.length ? appReferences : referenced)) mappings.push(...entry.mappings);
  }
  if (!mappings.length) throw projectError('WW_PROJECT_ALIAS', 'No compiler import aliases found. Configure paths in tsconfig.json or jsconfig.json before npx werewolf-ui init.');
  return mappings;
}

function matchedTargets(alias, mappings) {
  const matches = mappings.filter(({ pattern }) => pattern === alias || pattern.endsWith('/*') && alias.startsWith(pattern.slice(0, -1)));
  const longest = Math.max(...matches.map(({ pattern }) => pattern.length));
  return matches.filter(({ pattern }) => pattern.length === longest).flatMap(({ pattern, targets, base }) => targets.map(target => {
    const suffix = pattern.endsWith('/*') ? alias.slice(pattern.length - 1) : '';
    if (target.includes('*') && !target.endsWith('/*')) throw projectError('WW_PROJECT_ALIAS', `Unsupported alias target for ${alias}. Use a single trailing wildcard.`);
    const expanded = target.endsWith('/*') ? target.slice(0, -1) + suffix : target;
    if (/^[\\/]|[\0:]/.test(expanded)) throw projectError('WW_PROJECT_ALIAS', `Alias ${alias} must target the selected root.`);
    return validateRelativePath(path.posix.normalize(path.posix.join(base, expanded)));
  }));
}

export async function resolveAlias(root, alias, mappings) {
  const targets = [...new Set(matchedTargets(alias, mappings))];
  if (targets.length !== 1) throw projectError('WW_PROJECT_ALIAS', `Alias ${alias} resolves to ${targets.length} targets. Configure one compiler mapping and matching directories.`);
  await resolveProjectPath({ root, relativePath: targets[0], mustExist: false });
  return targets[0];
}

export function defaultAliases(mappings) {
  const prefixes = [...new Set(mappings.filter(({ pattern }) => pattern.endsWith('/*')).map(({ pattern }) => pattern.slice(0, -1)))];
  const prefix = prefixes.includes('@/') ? '@/' : prefixes.length === 1 ? prefixes[0] : null;
  // SvelteKit's $lib is the lib folder itself: the components go in $lib/components/ui and cn in $lib/utils.
  if (prefix === '$lib/') return { ui: '$lib/components/ui', lib: '$lib', hooks: '$lib/hooks' };
  if (!prefix) throw projectError('WW_PROJECT_ALIAS', 'Choose ui, lib and hooks aliases explicitly in werewolf.json; no unambiguous root alias is available.');
  return { ui: `${prefix}components/ui`, lib: `${prefix}lib`, hooks: `${prefix}hooks` };
}
