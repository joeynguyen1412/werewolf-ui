import fs from 'node:fs/promises';
import { parse } from 'jsonc-parser';
import { WerewolfError } from '../../core/src/errors.mjs';
import { resolveProjectPath, validateRelativePath } from '../../core/src/path-policy.mjs';
import { COLOR_MODES } from './color-mode.mjs';

export function projectError(code, message, cause) {
  return new WerewolfError(code, message, { exitCode: 2, cause });
}

export function object(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw projectError('WW_PROJECT_CONFIG', `${label} must be an object.`);
  return value;
}

export function knownFields(value, keys, label) {
  object(value, label);
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) throw projectError('WW_PROJECT_CONFIG', `Unknown ${label} field: ${key}. Remove it or use a supported version 1 field.`);
  }
}

export async function readProjectJson(root, relativePath, { optional = false, comments = false } = {}) {
  const file = await resolveProjectPath({ root, relativePath, mustExist: !optional });
  let content;
  try { content = await fs.readFile(file, 'utf8'); }
  catch (cause) {
    if (optional && cause.code === 'ENOENT') return null;
    throw projectError('WW_PROJECT_CONFIG', `Cannot read ${relativePath}: ${cause.message}`, cause);
  }
  try {
    if (!comments) return object(JSON.parse(content.replace(/^\uFEFF/, '')), relativePath);
    const errors = [];
    const result = parse(content.replace(/^\uFEFF/, ''), errors, { allowTrailingComma: true });
    if (errors.length) throw new Error(`Invalid JSON at offset ${errors[0].offset}.`);
    return object(result, relativePath);
  } catch (cause) {
    throw projectError('WW_PROJECT_CONFIG', `Cannot parse ${relativePath}: ${cause.message}`, cause);
  }
}

const CONFIG_KEYS = ['schemaVersion', 'framework', 'packageManager', 'css', 'seed', 'output', 'colorMode', 'aliases', 'directories', 'platforms', 'native'];
const PLATFORM_NAMES = ['web', 'ios', 'android'];
const PACKAGE_NAME = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/;

function validatePlatforms(platforms) {
  if (!Array.isArray(platforms) || platforms.length === 0 || new Set(platforms).size !== platforms.length
    || platforms.some(item => !PLATFORM_NAMES.includes(item))) {
    throw projectError('WW_PROJECT_CONFIG', 'platforms must list web, ios or android once each.');
  }
}

function requireDirectory(value, label) {
  if (!Object.hasOwn(value, 'directory')) throw projectError('WW_PROJECT_CONFIG', `${label}.directory is required.`);
  validateRelativePath(value.directory);
}

function validateNative(native) {
  knownFields(native, ['ios', 'android'], 'native');
  if (Object.hasOwn(native, 'ios')) {
    knownFields(native.ios, ['directory'], 'native.ios');
    requireDirectory(native.ios, 'native.ios');
  }
  if (Object.hasOwn(native, 'android')) {
    knownFields(native.android, ['directory', 'package'], 'native.android');
    requireDirectory(native.android, 'native.android');
    if (typeof native.android.package !== 'string' || !PACKAGE_NAME.test(native.android.package)) {
      throw projectError('WW_PROJECT_CONFIG', 'native.android.package must be a lowercase package name, such as dev.werewolfui.');
    }
  }
}

export function validateConfig(config, { stored = false } = {}) {
  // Remote registries live only in the stored file; project.mjs validates them.
  knownFields(config, stored ? [...CONFIG_KEYS, 'registries'] : CONFIG_KEYS, stored ? 'werewolf.json' : 'overrides');
  if ((stored || Object.hasOwn(config, 'schemaVersion')) && config.schemaVersion !== 1) {
    throw projectError('WW_PROJECT_CONFIG', 'werewolf.json schemaVersion must be 1. Migrate the config before continuing.');
  }
  if (Object.hasOwn(config, 'framework') && !['next', 'vite', 'react', 'vue', 'nuxt', 'svelte', 'sveltekit', 'angular'].includes(config.framework)) throw projectError('WW_PROJECT_CONFIG', 'framework must be next, vite, react, vue, nuxt, svelte, sveltekit or angular.');
  if (Object.hasOwn(config, 'packageManager') && !['npm', 'pnpm', 'yarn', 'bun'].includes(config.packageManager)) throw projectError('WW_PROJECT_CONFIG', 'packageManager must be npm, pnpm, yarn or bun.');
  if (Object.hasOwn(config, 'colorMode') && !COLOR_MODES.includes(config.colorMode)) throw projectError('WW_PROJECT_CONFIG', `colorMode must be ${COLOR_MODES.join(', ')}.`);
  if (Object.hasOwn(config, 'platforms')) validatePlatforms(config.platforms);
  if (Object.hasOwn(config, 'native')) validateNative(config.native);
  for (const key of ['css', 'seed', 'output']) if (Object.hasOwn(config, key)) validateRelativePath(config[key]);
  for (const key of ['aliases', 'directories']) {
    if (!Object.hasOwn(config, key)) continue;
    knownFields(config[key], ['ui', 'lib', 'hooks'], key);
    for (const value of Object.values(config[key])) {
      if (key === 'directories') validateRelativePath(value);
      else if (typeof value !== 'string' || !value || /[\0*]/.test(value)) throw projectError('WW_PROJECT_ALIAS', 'Aliases must be non-empty compiler import specifiers without wildcards.');
    }
  }
  return config;
}

export function registryConfig(config) {
  if (!config) return {};
  knownFields(config, ['$schema', 'style', 'rsc', 'tsx', 'tailwind', 'iconLibrary', 'aliases', 'registries'], 'components.json');
  if (config.tsx === false) throw projectError('WW_PROJECT_CONFIG', 'Component installation requires TypeScript mappings (tsx: true).');
  if (config.tailwind) {
    knownFields(config.tailwind, ['config', 'css', 'baseColor', 'cssVariables', 'prefix'], 'components.json tailwind');
    if (config.tailwind.config || config.tailwind.prefix || config.tailwind.cssVariables === false) throw projectError('WW_PROJECT_CONFIG', 'Use version 4 styling with CSS variables and no utility prefix. Update components.json explicitly.');
  }
  if (config.aliases) knownFields(config.aliases, ['components', 'ui', 'utils', 'lib', 'hooks'], 'components.json aliases');
  const aliases = Object.fromEntries(['ui', 'lib', 'hooks'].filter(key => Object.hasOwn(config.aliases ?? {}, key)).map(key => [key, config.aliases[key]]));
  return validateConfig({ ...(config.tailwind?.css ? { css: config.tailwind.css } : {}), aliases });
}
