import path from 'node:path';
import { readProjectJson, object, projectError } from './project-config.mjs';
import { resolveProjectPath, validateRelativePath } from '../../core/src/path-policy.mjs';

function relativeConfigPath(from, target) {
  if (typeof target !== 'string' || !target.startsWith('.') || /^[\\/]/.test(target) || /[\0:]/.test(target)) {
    throw projectError('WW_PROJECT_ALIAS', 'Compiler config extends must reference a local relative config. Supply local alias mappings explicitly.');
  }
  const relative = path.posix.normalize(path.posix.join(path.posix.dirname(from), target.replaceAll('\\', '/')));
  return validateRelativePath(path.posix.extname(relative) ? relative : `${relative}.json`);
}

async function loadCompiler(root, file, ancestors = new Set()) {
  if (ancestors.has(file)) throw projectError('WW_PROJECT_ALIAS', `Compiler config cycle at ${file}.`);
  const config = await readProjectJson(root, file, { comments: true });
  const chain = new Set([...ancestors, file]);
  let inherited = { base: '.', mappings: [] };
  if (config.extends) {
    if (Array.isArray(config.extends)) throw projectError('WW_PROJECT_ALIAS', 'Use one local compiler base config for alias detection.');
    inherited = await loadCompiler(root, relativeConfigPath(file, config.extends), chain);
  }
  const options = config.compilerOptions === undefined ? {} : object(config.compilerOptions, `${file} compilerOptions`);
  if (options.baseUrl !== undefined && (typeof options.baseUrl !== 'string' || /^[\\/]|[\0:]/.test(options.baseUrl))) throw projectError('WW_PROJECT_ALIAS', `${file} baseUrl must be a relative directory.`);
  const base = options.baseUrl === undefined ? inherited.base : path.posix.normalize(path.posix.join(path.posix.dirname(file), options.baseUrl));
  let mappings = inherited.mappings;
  if (options.paths !== undefined) {
    object(options.paths, `${file} paths`);
    mappings = Object.entries(options.paths).map(([pattern, targets]) => {
      if (!Array.isArray(targets) || !targets.length || targets.some(target => typeof target !== 'string')) throw projectError('WW_PROJECT_ALIAS', `Invalid compiler paths entry ${pattern}.`);
      return { pattern, targets, base: options.baseUrl === undefined && !config.extends ? path.posix.dirname(file) : base };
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
    for (const reference of config.references) {
      const referencePath = relativeConfigPath(file, reference.path);
      const loaded = await loadCompiler(root, referencePath);
      mappings.push(...loaded.mappings);
    }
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
  if (!prefix) throw projectError('WW_PROJECT_ALIAS', 'Choose ui, lib and hooks aliases explicitly in werewolf.json; no unambiguous root alias is available.');
  return { ui: `${prefix}components/ui`, lib: `${prefix}lib`, hooks: `${prefix}hooks` };
}
