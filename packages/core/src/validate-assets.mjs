import { chartOrderFromAlias } from '@werewolf-ui/tokens/resolve';
import { parseSeedDocument } from '@werewolf-ui/tokens/seed';
import { WerewolfError } from './errors.mjs';
import { parse } from './native/expr.mjs';

const requireAsset = (condition, message) => {
  if (!condition) throw new WerewolfError('WW_ASSETS', message);
};
const strings = values => Array.isArray(values) && values.every(value => typeof value === 'string');
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const relativePath = value => typeof value === 'string' && value.length > 0 &&
  !/[\\:\0]/.test(value) && !value.startsWith('/') && !value.split('/').some(part => part === '..' || part === '');

function exprTokens(node, found = []) {
  if (node.type === 'token') found.push(node.raw);
  if (node.arg) exprTokens(node.arg, found);
  if (node.left) exprTokens(node.left, found);
  if (node.right) exprTokens(node.right, found);
  return found;
}

function checkExpr(source, names) {
  requireAsset(typeof source === 'string', 'An expression binding must be a string.');
  let ast;
  try { ast = parse(source); } catch (cause) { throw new WerewolfError('WW_ASSETS', `Invalid expression binding: ${source}`, { cause }); }
  for (const raw of exprTokens(ast)) {
    if (raw.includes('${')) continue;
    requireAsset(names.has(raw), `Unknown public token binding: ${raw}`);
  }
}

function checkBindings(bindings, names) {
  if (typeof bindings === 'string') {
    requireAsset(names.has(bindings), `Unknown public token binding: ${bindings}`);
    return;
  }
  if (object(bindings) && Object.hasOwn(bindings, 'expr')) {
    requireAsset(Object.keys(bindings).length === 1, 'An expression binding holds only expr.');
    checkExpr(bindings.expr, names);
    return;
  }
  requireAsset(object(bindings) || Array.isArray(bindings), 'Token bindings must contain public token names.');
  for (const [key, value] of Object.entries(bindings)) {
    if (key !== 'when') checkBindings(value, names);
  }
}

function checkItem(item, names) {
  requireAsset(object(item) && /^[a-z][a-z0-9-]*$/.test(item.name), 'Invalid catalog item name.');
  requireAsset(typeof item.type === 'string' && typeof item.title === 'string' &&
    typeof item.description === 'string', `Invalid item metadata: ${item.name}`);
  requireAsset(strings(item.registryDependencies) && strings(item.dependencies) && strings(item.categories),
    `Invalid dependency or category list: ${item.name}`);
  requireAsset(Array.isArray(item.files) && item.files.length > 0, `Missing source files: ${item.name}`);
  const paths = new Set();
  for (const file of item.files) {
    requireAsset(object(file) && relativePath(file.path) && typeof file.content === 'string' && file.content.length > 0 &&
      typeof file.type === 'string' && (file.target === undefined || relativePath(file.target)),
    `Missing or invalid source: ${item.name}`);
    requireAsset(!paths.has(file.path), `Duplicate source path: ${file.path}`);
    paths.add(file.path);
  }
  if (item.type !== 'registry:ui') return;
  requireAsset(object(item.spec) && item.spec.name === item.name && item.spec.status === item.status &&
    ['draft', 'stable', 'deprecated'].includes(item.status) && object(item.spec.tokens),
  `Missing or mismatched component spec: ${item.name}`);
  requireAsset(object(item.usage) && strings(item.usage.when) && item.usage.when.length > 0 &&
    strings(item.usage.whenNot), `Missing English usage: ${item.name}`);
  checkBindings(item.spec.tokens, names);
}

function checkGraph(items) {
  const byName = new Map();
  for (const item of items) {
    requireAsset(!byName.has(item.name), `Duplicate catalog item: ${item.name}`);
    byName.set(item.name, item);
  }
  const complete = new Set();
  const active = new Set();
  function visit(name) {
    requireAsset(byName.has(name), `Unresolved registry dependency: ${name}`);
    requireAsset(!active.has(name), `Circular registry dependency: ${name}`);
    if (complete.has(name)) return;
    active.add(name);
    for (const dependency of byName.get(name).registryDependencies) visit(dependency);
    active.delete(name);
    complete.add(name);
  }
  for (const name of byName.keys()) visit(name);
}

export function validateAssets(manifest) {
  requireAsset(object(manifest) && manifest.schemaVersion === 1 && typeof manifest.dataVersion === 'string' &&
    manifest.dataVersion.length > 0, 'Unsupported catalog manifest version.');
  requireAsset(Array.isArray(manifest.items) && manifest.items.length > 0, 'Missing catalog items.');
  requireAsset(typeof manifest.siteUrl === 'string' && manifest.siteUrl.length > 0, 'Missing docs origin.');
  requireAsset(object(manifest.skill) && object(manifest.skill.files), 'Missing catalog skill files.');
  const skillNames = Object.keys(manifest.skill.files);
  requireAsset(skillNames.includes('SKILL.md') && skillNames.every(name => name === 'SKILL.md' || /^references\/[a-z0-9-]+\.md$/.test(name))
    && skillNames.every(name => typeof manifest.skill.files[name] === 'string' && manifest.skill.files[name].length > 0),
  'Skill files must be SKILL.md or references/*.md, and each must be non-empty text.');
  requireAsset(object(manifest.tokens) && object(manifest.tokens.seed) && object(manifest.tokens.alias),
    'Missing packaged token data.');
  try {
    parseSeedDocument(manifest.tokens.seed);
  } catch (cause) {
    throw new WerewolfError('WW_ASSETS', 'Invalid packaged seed data.', { cause });
  }
  try {
    chartOrderFromAlias(manifest.tokens.alias);
  } catch (cause) {
    throw new WerewolfError('WW_ASSETS', 'Invalid chart order in alias.', { cause });
  }
  requireAsset(typeof manifest.tokens.utilityTheme === 'string' && manifest.tokens.utilityTheme.includes('@theme'), 'Missing packaged utility theme.');
  const defaults = manifest.tokens.defaults;
  requireAsset(object(defaults) && object(defaults.dark) && object(defaults.light) && object(defaults.touch),
    'Missing built public token values.');
  requireAsset(object(manifest.bindingProperties), 'Missing binding properties.');
  for (const [key, entry] of Object.entries(manifest.bindingProperties)) {
    requireAsset(/^[a-z][a-z0-9-]*$/.test(key) && object(entry) && typeof entry.role === 'string' &&
      (entry.native === undefined || entry.native === 'skip' || entry.native === 'deferred'),
    `Invalid binding property: ${key}`);
  }
  const names = new Set(Object.keys(defaults.dark));
  requireAsset(names.size > 0 && ![...names].some(name => name.includes('_derived')) &&
    names.size === Object.keys(defaults.light).length && Object.keys(defaults.light).every(name => names.has(name)),
  'Invalid public token names.');
  for (const item of manifest.items) checkItem(item, names);
  checkGraph(manifest.items);
  checkNativeCatalog(manifest.native);
  checkFrameworks(manifest);
  return manifest;
}

// Other web frameworks bring their own items under the same names as the React ones (frameworks.vue.items,
// frameworks.svelte.items, frameworks.angular.items).
function checkFrameworks(manifest) {
  if (manifest.frameworks === undefined) return;
  requireAsset(object(manifest.frameworks) && Object.keys(manifest.frameworks).every(key => ['vue', 'svelte', 'angular'].includes(key)), 'Invalid framework catalog.');
  const names = new Set(Object.keys(manifest.tokens.defaults.dark));
  const react = new Map(manifest.items.map(item => [item.name, item]));
  for (const [framework, group] of Object.entries(manifest.frameworks)) {
    requireAsset(object(group) && Array.isArray(group.items) && group.items.length > 0, `Missing ${framework} items.`);
    for (const item of group.items) {
      checkItem(item, names);
      requireAsset(item.type !== 'registry:ui' || react.get(item.name)?.type === 'registry:ui', `${framework} item ${item.name} has no React component.`);
    }
    checkGraph(group.items);
  }
}

function checkNativeCatalog(native) {
  if (native === undefined) return;
  requireAsset(object(native) && Object.keys(native).every(key => key === 'ios' || key === 'android'), 'Invalid native catalog.');
  for (const platform of ['ios', 'android']) {
    const group = native[platform];
    const extension = platform === 'ios' ? '.swift' : '.kt';
    requireAsset(object(group) && Array.isArray(group.components) && Array.isArray(group.runtime), `Invalid native catalog: ${platform}`);
    requireAsset(group.components.length > 0 && group.runtime.length > 0, `Missing native ${platform} files.`);
    const paths = new Set();
    for (const file of [...group.components, ...group.runtime]) {
      const name = typeof file?.path === 'string' ? file.path.slice(platform.length + 1) : '';
      const stem = name.endsWith(extension) ? name.slice(0, -extension.length) : '';
      requireAsset(object(file) && file.path === `${platform}/${name}` && !name.includes('/') &&
        /^Werewolf[A-Za-z0-9]+$/.test(stem) && typeof file.content === 'string' && file.content.length > 0 &&
        !paths.has(file.path), `Invalid native file: ${file?.path ?? platform}`);
      paths.add(file.path);
    }
  }
}
