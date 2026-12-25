import path from 'node:path';
import { readProjectJson, object, projectError } from './project-config.mjs';
import { resolveProjectPath, validateRelativePath } from '../../core/src/path-policy.mjs';

const PACKAGE_CONFIG = /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+(?:\/[a-z0-9._-]+)*$/i;

function isPackageConfig(target) {
  return typeof target === 'string' && !target.startsWith('.') && !/^[\\/]/.test(target) && !/[\0:]/.test(target)
    && !target.split('/').includes('..') && PACKAGE_CONFIG.test(target);
}

// SvelteKit 3 writes its compiler config into node_modules, and an app's tsconfig extends it by this name.
const SVELTEKIT_CONFIG = '$app/tsconfig';

function relativeConfigPath(from, target) {
  if (target === SVELTEKIT_CONFIG) return `node_modules/${SVELTEKIT_CONFIG}.json`;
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
    if (cause.code === 'WW_PATH' && cause.cause?.code === 'ENOENT' && /^(?:\.svelte-kit|node_modules\/\$app)(?:\/|$)/.test(file)) {
      throw projectError('WW_PROJECT_ALIAS', `Generated SvelteKit compiler config ${file} is missing. Run npx svelte-kit sync before npx werewolf-ui init.`, cause);
    }
    throw cause;
  }
  const chain = new Set([...ancestors, file]);
  let inherited = { base: '.', mappings: [], hasBaseUrl: false };
  if (config.extends !== undefined) {
    if (typeof config.extends !== 'string' && (!Array.isArray(config.extends) || config.extends.some(entry => typeof entry !== 'string'))) {
      throw projectError('WW_PROJECT_ALIAS', `${file} extends must be a string or array of strings.`);
    }
    const list = Array.isArray(config.extends) ? config.extends : [config.extends];
    for (const entry of list) {
      if (isPackageConfig(entry)) continue;
      const loaded = await loadCompiler(root, relativeConfigPath(file, entry), chain);
      inherited = { ...(loaded.hasBaseUrl ? { base: loaded.base, hasBaseUrl: true } : { base: inherited.base, hasBaseUrl: inherited.hasBaseUrl }), mappings: [...inherited.mappings, ...loaded.mappings] };
    }
  }
  const options = config.compilerOptions === undefined ? {} : object(config.compilerOptions, `${file} compilerOptions`);
  if (options.baseUrl !== undefined && (typeof options.baseUrl !== 'string' || /^[\\/]|[\0:]/.test(options.baseUrl))) throw projectError('WW_PROJECT_ALIAS', `${file} baseUrl must be a relative directory.`);
  const base = options.baseUrl === undefined ? (inherited.hasBaseUrl ? inherited.base : path.posix.dirname(file))
    : path.posix.normalize(path.posix.join(path.posix.dirname(file), options.baseUrl));
  let mappings = inherited.mappings;
  if (options.paths !== undefined) {
    object(options.paths, `${file} paths`);
    mappings = Object.entries(options.paths).map(([pattern, targets]) => {
      if (!Array.isArray(targets) || !targets.length || targets.some(target => typeof target !== 'string')) throw projectError('WW_PROJECT_ALIAS', `Invalid compiler paths entry ${pattern}.`);
      return { pattern, targets, base };
    });
  }
  return { base, mappings, hasBaseUrl: options.baseUrl !== undefined || inherited.hasBaseUrl, references: config.references ?? [] };
}

/** The folders package.json maps for the app itself, such as SvelteKit 3's "#lib/*": "./src/lib/*". */
async function packageMappings(root) {
  const { imports } = await readProjectJson(root, 'package.json');
  if (!imports || typeof imports !== 'object') return [];
  return Object.entries(imports)
    .filter(([pattern, target]) => pattern.endsWith('/*') && typeof target === 'string' && /^\.\/.*\/\*$/.test(target))
    // The bare name is an index file there. Werewolf only uses it as the folder.
    .flatMap(([pattern, target]) => [[pattern, target], [pattern.slice(0, -2), target.slice(0, -2)]])
    .map(([pattern, target]) => ({ pattern, targets: [target], base: '.', fromPackage: true }));
}

export async function compilerMappings(root, { framework } = {}) {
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
  if (framework === 'sveltekit') mappings.push(...await packageMappings(root));
  // `ng new` writes no alias, so every new Angular app gets here.
  if (!mappings.length && framework === 'angular') throw projectError('WW_PROJECT_ALIAS', 'No compiler import aliases found. Add "paths": { "@/*": ["./src/*"] } to compilerOptions in tsconfig.json before npx werewolf-ui init.');
  if (!mappings.length) throw projectError('WW_PROJECT_ALIAS', 'No compiler import aliases found. Configure paths in tsconfig.json or jsconfig.json before npx werewolf-ui init.');
  return mappings;
}

function matchedTargets(alias, mappings) {
  const matches = mappings.filter(({ pattern }) => pattern === alias || pattern.endsWith('/*') && alias.startsWith(pattern.slice(0, -1)));
  const longest = Math.max(...matches.map(({ pattern }) => pattern.length));
  // As in TypeScript, compiler paths win over the imports of package.json.
  const closest = matches.filter(({ pattern }) => pattern.length === longest);
  const compiler = closest.filter(({ fromPackage }) => !fromPackage);
  return (compiler.length ? compiler : closest).flatMap(({ pattern, targets, base }) => targets.map(target => {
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

export function defaultAliases(all) {
  const compiler = all.filter(({ pattern, fromPackage }) => !fromPackage && pattern.endsWith('/*'));
  const mappings = compiler.length ? compiler : all;
  const prefixes = [...new Set(mappings.filter(({ pattern }) => pattern.endsWith('/*')).map(({ pattern }) => pattern.slice(0, -1)))];
  const prefix = prefixes.includes('@/') ? '@/' : prefixes.length === 1 ? prefixes[0] : prefixes.includes('#lib/') ? '#lib/' : null;
  // SvelteKit's $lib (#lib from SvelteKit 3) is the lib folder itself: the components go in $lib/components/ui and cn
  // in $lib/utils.
  if (prefix === '$lib/' || prefix === '#lib/') {
    const lib = prefix.slice(0, -1);
    return { ui: `${lib}/components/ui`, lib, hooks: `${lib}/hooks` };
  }
  if (!prefix) throw projectError('WW_PROJECT_ALIAS', 'Choose ui, lib and hooks aliases explicitly in werewolf.json; no unambiguous root alias is available.');
  return { ui: `${prefix}components/ui`, lib: `${prefix}lib`, hooks: `${prefix}hooks` };
}
