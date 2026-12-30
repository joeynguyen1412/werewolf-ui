import path from 'node:path';
import { WerewolfError } from '../../../core/src/errors.mjs';
import { validateRelativePath } from '../../../core/src/path-policy.mjs';
import { readPlanFile, preflightWritePlan, applyWritePlan } from '../write-plan.mjs';
import { readManagedFiles, managedLedger } from '../managed-files.mjs';
import { remapImports, remapComponentImports } from '../imports.mjs';
import { RESERVED_PATHS } from '../rules.mjs';
import { seedChoices } from '../seed.mjs';
import { insertThemeImport } from '../css-imports.mjs';
import { missingDependencies, dependencySnapshot, dependencyChanges } from '../dependencies.mjs';
import { installDependencies } from '../package-manager.mjs';
import { parseItemName, resolveRemoteItems, remoteDestination, remoteWritable, validateRegistries, NATIVE_FILE_TYPES } from '../registries.mjs';
import { credentialsPath, readCredentials } from '../credentials.mjs';
import { detectNativeProject } from '../native-project.mjs';
import { projectError, readProjectJson } from '../project-config.mjs';
import { webFramework } from '../project.mjs';

const uninitialized = () => new WerewolfError('WW_NOT_INITIALIZED', 'Initialize the selected app first: npx werewolf-ui init --yes.');
const guard = (file, bytes) => ({ path: file, before: bytes, after: bytes, ownership: 'user-managed-block' });

export async function initializationFiles(project, core) {
  const { root, config } = project;
  const configBefore = await readPlanFile(root, 'werewolf.json');
  const seedBefore = await readPlanFile(root, config.seed);
  const ledger = await readManagedFiles(root);
  if (configBefore === null || seedBefore === null || ledger.before === null) throw uninitialized();
  const cssBefore = await readPlanFile(root, config.css);
  if (cssBefore === null || !insertThemeImport({ before: cssBefore, css: config.css, output: config.output }).equals(cssBefore)) {
    throw new WerewolfError('WW_CSS_IMPORT', 'Configured app CSS needs its theme import. Restore it with npx werewolf-ui init --yes before adding components.', { exitCode: 2 });
  }
  const outputBefore = await readPlanFile(root, config.output);
  const output = outputBefore === null
    ? { path: config.output, before: null, after: Buffer.from(core.generateTheme({ seed: seedChoices(seedBefore), colorMode: config.colorMode }).artifacts.find(file => file.path === 'web/tailwind.css').content), ownership: 'generated' }
    : guard(config.output, outputBefore);
  return { ledger, output, guards: [guard('werewolf.json', configBefore), guard(config.seed, seedBefore), guard(config.css, cssBefore)] };
}

export function destination(file, config) {
  const kind = file.type.replace(/^registry:/, '');
  // Vue, Svelte and Angular files sit under a folder of their own (registry/werewolf/vue/) and install into the same folders as the React ones.
  const framework = /^registry\/werewolf\/(vue|svelte|angular)\//.exec(file.path)?.[1];
  const prefix = framework ? `registry/werewolf/${framework}/${kind}/` : `registry/werewolf/${kind}/`;
  if (!['ui', 'lib', 'hooks'].includes(kind) || !file.path.startsWith(prefix)) {
    throw new WerewolfError('WW_ASSETS', `Unsupported install source ${file.path} (${file.type}).`);
  }
  return validateRelativePath(path.posix.join(config.directories[kind].replaceAll('\\', '/'), validateRelativePath(file.path.slice(prefix.length))));
}

/**
 * SvelteKit 3 maps #lib in package.json, where a specifier names its file: neither TypeScript nor SvelteKit adds an
 * extension or index to it. A TypeScript file goes by its .js name, as SvelteKit writes it.
 */
export function fileSpecifiers({ aliases, directories }, targets) {
  const mapped = ['ui', 'lib', 'hooks'].filter(kind => aliases[kind]?.startsWith('#'))
    .map(kind => [`${aliases[kind].replace(/\/$/, '')}/`, `${directories[kind].replaceAll('\\', '/')}/`])
    .sort(([a], [b]) => b.length - a.length);
  return specifier => {
    const [alias, directory] = mapped.find(([prefix]) => specifier.startsWith(prefix)) ?? [];
    if (!alias) return specifier;
    const file = directory + specifier.slice(alias.length);
    const suffix = [['', ''], ['.ts', '.js'], ['/index.ts', '/index.js']].find(([source]) => targets.has(file + source))?.[1];
    return specifier + (suffix ?? '');
  };
}

const SCRIPT = /\.[cm]?[jt]sx?$/;
// A remote item may create source files and stylesheets, never tooling, dependency or hidden files.
const PROTECTED = /(^|\/)(\.[^/]*|node_modules)(\/|$)|^(package\.json|package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|tsconfig\.json|jsconfig\.json|components\.json)$/;

// Registries often list a package without a version; it then takes the version another item asks for.
export function mergeSpecs(specs) {
  const name = spec => spec.lastIndexOf('@') > 0 ? spec.slice(0, spec.lastIndexOf('@')) : spec;
  const versioned = new Set(specs.filter(spec => spec.lastIndexOf('@') > 0).map(name));
  return specs.filter(spec => spec.lastIndexOf('@') > 0 || !versioned.has(spec));
}

/**
 * A URL on the Werewolf site, such as https://www.werewolf-ui.dev/r/button.json, or /r/vue/button.json for another framework, names an item
 * this CLI bundles. It installs from the bundled catalog, so the generated theme and tokens stay the ones init wrote.
 */
function bundledName(core, { url, item }, framework = 'react') {
  if (!url || typeof core.siteUrl !== 'string' || !core.hasItem?.(item, framework)) return null;
  const parsed = new URL(url);
  if (parsed.origin !== new URL(core.siteUrl).origin || parsed.search) return null;
  const paths = framework === 'react' ? [`/r/${item}.json`] : [`/r/${item}.json`, `/r/${framework}/${item}.json`];
  return paths.includes(parsed.pathname) ? item : null;
}

/** Remote items are fetched before planning; io carries env, fetch, signal and the credentials file for tests. */
async function remoteItems(project, core, requested, io, framework = 'react') {
  if (!requested.length) return { items: [], builtin: [] };
  const env = io.env ?? process.env;
  const credentials = await readCredentials(io.credentialsFile ?? credentialsPath({ env }));
  return resolveRemoteItems({ requested, registries: project.registries ?? {}, credentials, env, fetch: io.fetch, signal: io.signal,
    builtinName: name => bundledName(core, name, framework) });
}

/** Configured paths with forward slashes, as write plans and the ownership record store them. */
export const posixProject = project => ({ ...project, config: { ...project.config,
  ...Object.fromEntries(['css', 'seed', 'output'].map(key => [key, project.config[key].replaceAll('\\', '/')])) } });

/** The bytes a catalog file has in this app: its imports use the app's aliases. */
export function installedContent({ file, target, config, remote = false, complete }) {
  const fileName = remote ? target : file.path;
  if (target.endsWith('.vue') || target.endsWith('.svelte')) return remapComponentImports({ source: file.content, aliases: config.aliases, fileName, remote, complete });
  return !remote || SCRIPT.test(target) ? remapImports({ source: file.content, aliases: config.aliases, fileName, remote, complete }) : file.content;
}

export async function planAdd({ project, core, names }, io = {}) {
  project = posixProject(project);
  const framework = webFramework(project.config.framework);
  const parsed = names.map(parseItemName).map(name => bundledName(core, name, framework) ? { namespace: null, item: name.item } : name);
  const localNames = parsed.filter(name => name.namespace === null).map(name => name.item);
  if (localNames.length) core.resolveComponents({ names: localNames, framework });
  const { ledger, output, guards } = await initializationFiles(project, core);
  const remote = await remoteItems(project, core, parsed.filter(name => name.namespace !== null), io, framework);
  const { items, componentNames } = localNames.length || remote.builtin.length
    ? core.resolveComponents({ names: localNames, dependencies: remote.builtin, framework }) : { items: [], componentNames: [] };
  const files = new Map();
  const reserved = [...RESERVED_PATHS, project.config.seed, project.config.css, project.config.output];
  const sources = [
    ...items.filter(item => item.name !== 'tokens').flatMap(item => item.files).map(file => ({ file, target: destination(file, project.config), remote: false })),
    ...remote.items.flatMap(item => item.files.filter(file => !Object.values(NATIVE_FILE_TYPES).includes(file.type)).map(file => ({ file, target: remoteDestination(file, project.config.directories), remote: true, item }))),
  ];
  const complete = project.config.framework === 'sveltekit' ? fileSpecifiers(project.config, new Set(sources.map(({ target }) => target))) : undefined;
  for (const { file, target, remote: fromRegistry, item } of sources) {
    if (reserved.includes(target)) throw new WerewolfError('WW_PROJECT_CONFIG', `Component target ${target} overlaps project configuration. Select separate install directories.`, { exitCode: 2 });
    if (fromRegistry && (PROTECTED.test(target) || !remoteWritable(target, project.config.directories))) throw new WerewolfError('WW_REGISTRY_RESPONSE', `${item.url ?? `${item.namespace}/${item.name}`} may not write ${target}.`);
    const after = Buffer.from(installedContent({ file, target, config: project.config, remote: fromRegistry, complete }));
    if (files.has(target)) {
      if (!files.get(target).after.equals(after)) throw new WerewolfError('WW_CONFLICT', `Catalog sources disagree on ${target}.`);
      continue;
    }
    files.set(target, { path: target, before: await readPlanFile(project.root, target), after, ownership: 'component' });
  }
  const components = [...files.values()];
  const conflicts = components.filter(file => file.before !== null && !file.before.equals(file.after))
    .map(file => ({ path: file.path, message: `Different component content exists. Preserve your edits or explicitly select --overwrite ${file.path}.` }));
  const generated = [...components, ...(output.ownership === 'generated' ? [output] : [])];
  const writes = { files: [...guards, output, ...components, managedLedger(ledger, generated)], conflicts };
  const manifest = JSON.parse((await readPlanFile(project.root, 'package.json')).toString('utf8').replace(/^\uFEFF/, ''));
  const dependencies = mergeSpecs([...items, ...remote.items].flatMap(item => item.dependencies));
  return { writes, dependencySpecs: missingDependencies(manifest, dependencies), componentNames,
    registryItems: remote.items.map(item => item.url ?? `${item.namespace}/${item.name}`) };
}

const TOKEN_ROOT = 'dev.werewolfui';
const packageRoot = name => name.replace(/\.(?:tokens|runtime)$/, '');

const KOTLIN_ROOT = /^([ \t]*(?:package|import)[ \t]+)dev\.werewolfui(?![\w])/gm;
const NATIVE_EXTENSION = { ios: /\.swift$/, android: /\.kt$/ };
const NATIVE_RESERVED = /^(?:tokens|runtime)(?:\/|$)/i;

/** A remote native file lands under the native source folder; its target is relative to that folder. */
function remoteNativeTarget(file, { directory, platform, label }) {
  const refuse = reason => new WerewolfError('WW_REGISTRY_RESPONSE', `${label} may not write ${file.target ?? file.path}: ${reason}.`);
  let relative;
  try { relative = validateRelativePath(file.target ?? path.posix.basename(file.path)); } catch { throw refuse('the target must stay inside the native source folder'); }
  if (PROTECTED.test(relative) || NATIVE_RESERVED.test(relative)) throw refuse('the target is reserved');
  if (!NATIVE_EXTENSION[platform].test(relative)) throw refuse(`${platform} files must end in ${platform === 'ios' ? '.swift' : '.kt'}`);
  return validateRelativePath(`${directory.replaceAll('\\', '/')}/${relative}`);
}

export async function planNativeAdd({ cwd, core, names, platform }, io = {}) {
  const detected = await detectNativeProject({ cwd, platform });
  const { root } = detected;
  const configBefore = await readPlanFile(root, 'werewolf.json');
  const stored = await readProjectJson(root, 'werewolf.json', { optional: true });
  const seedPath = validateRelativePath(stored?.seed ?? 'tokens/seed.json');
  const seedBefore = stored ? await readPlanFile(root, seedPath) : null;
  const ledger = await readManagedFiles(root);
  if (!stored || configBefore === null || seedBefore === null || ledger.before === null) throw uninitialized();
  const directory = stored.native?.[platform]?.directory;
  if (typeof directory !== 'string' || !directory) {
    throw projectError('WW_PROJECT_CONFIG', `native.${platform}.directory is missing. Run npx werewolf-ui init --platform ${platform}.`);
  }
  const packageName = platform === 'android' ? stored.native?.android?.package : undefined;
  if (platform === 'android' && typeof packageName !== 'string') {
    throw projectError('WW_PROJECT_CONFIG', 'native.android.package is missing. Run npx werewolf-ui init --platform android.');
  }
  const rootPackage = platform === 'android' ? packageRoot(packageName) : TOKEN_ROOT;
  const parsed = names.map(parseItemName).map(name => bundledName(core, name) ? { namespace: null, item: name.item } : name);
  const remoteNames = parsed.filter(name => name.namespace !== null);
  // Remote items are fetched before any file is planned: a missing license or an unsupported dependency writes nothing.
  const remote = remoteNames.length
    ? await remoteItems({ registries: validateRegistries(stored.registries ?? {}, 'werewolf.json registries') }, core, remoteNames, io)
    : { items: [], builtin: [] };
  const named = [...new Set([...parsed.filter(name => name.namespace === null).map(name => name.item), ...remote.builtin.map(entry => entry.name)])];
  const bundled = [...new Set(named.flatMap(name => [name, ...core.native.requires({ name })]))];
  const files = new Map();
  const place = async (target, content) => {
    const after = Buffer.from(content);
    if (files.has(target)) {
      if (!files.get(target).after.equals(after)) throw new WerewolfError('WW_CONFLICT', `Catalog sources disagree on ${target}.`);
      return;
    }
    files.set(target, { path: target, before: await readPlanFile(root, target), after, ownership: 'component', platform });
  };
  for (const name of bundled) {
    const source = core.native.source({ name, platform });
    const target = validateRelativePath(`${String(directory).replaceAll('\\', '/')}/${path.posix.basename(source.path)}`);
    await place(target, rootPackage === TOKEN_ROOT ? source.content : source.content.replaceAll(TOKEN_ROOT, rootPackage));
  }
  for (const item of remote.items) {
    const label = item.url ?? `${item.namespace}/${item.name}`;
    const own = item.files.filter(file => file.type === NATIVE_FILE_TYPES[platform]);
    if (!own.length) {
      throw new WerewolfError('WW_NATIVE_UNSUPPORTED', `${label} has no ${platform} files. Status: none. Deferred: none.`, { exitCode: 2, details: { name: item.name, platform, status: 'none', deferred: {} } });
    }
    for (const file of own) {
      const target = remoteNativeTarget(file, { directory: String(directory), platform, label });
      await place(target, platform === 'android' && rootPackage !== TOKEN_ROOT ? file.content.replace(KOTLIN_ROOT, `$1${rootPackage}`) : file.content);
    }
  }
  const components = [...files.values()];
  const conflicts = components.filter(file => file.before !== null && !file.before.equals(file.after))
    .map(file => ({ path: file.path, message: `Different component content exists. Preserve your edits or explicitly select --overwrite ${file.path}.` }));
  const guards = [
    { path: 'werewolf.json', before: configBefore, after: configBefore, ownership: 'user-managed-block' },
    { path: seedPath, before: seedBefore, after: seedBefore, ownership: 'user-managed-block' },
  ];
  return { project: { root }, componentNames: bundled,
    registryItems: remote.items.map(item => item.url ?? `${item.namespace}/${item.name}`),
    writes: { files: [...guards, ...components, managedLedger(ledger, components)], conflicts } };
}

export async function add({ project, core, names, overwrite = [], platform, cwd } = {}, io = {}) {
  if (platform === 'ios' || platform === 'android') {
    const plan = await planNativeAdd({ cwd: cwd ?? project?.root, core, names, platform }, io);
    const result = await applyWritePlan({ project: plan.project, plan: plan.writes, overwrite }, io);
    return { ...result, componentNames: plan.componentNames, registryItems: plan.registryItems, installedDependencies: [], platform };
  }
  const { writes, dependencySpecs, componentNames, registryItems } = await planAdd({ project, core, names }, io);
  const { installedDependencies, dependencyChanges: changed, dependencyInspectionFailures, ...result } = await installAndWrite({ project, writes, dependencySpecs, overwrite }, io);
  return { ...result, componentNames, registryItems, installedDependencies, dependencyChanges: changed, dependencyInspectionFailures };
}

/**
 * Installs missing packages, then commits the files; a failed install commits no file. Dependencies are external side
 * effects; file rollback never undoes their installation.
 */
export async function installAndWrite({ project, writes, dependencySpecs, overwrite = [] }, io = {}) {
  const initialTargets = await preflightWritePlan({ project, plan: writes, overwrite }, io);
  const snapshot = await dependencySnapshot(project.root);
  let installed = [];
  try {
    if (dependencySpecs.length) ({ installed } = await (io.installDependencies ?? installDependencies)({ project, specs: dependencySpecs }));
  } catch (cause) {
    throw new WerewolfError('WW_INSTALL', `Dependency installation failed: ${cause.message} No component files were committed. Review manifest and lockfile changes before retrying.`, {
      cause, details: { ...cause.details, ...await dependencyChanges(project.root, snapshot) },
    });
  }
  const changes = await dependencyChanges(project.root, snapshot);
  try {
    const targets = await preflightWritePlan({ project, plan: writes, overwrite }, io);
    if (targets.some((target, index) => target !== initialTargets[index])) throw new WerewolfError('WW_PATH', 'Install target changed through a symbolic link during dependency installation. Review the configured directories before retrying.', { exitCode: 2 });
    return { ...await applyWritePlan({ project, plan: writes, overwrite }, io), installedDependencies: installed, ...changes };
  } catch (cause) {
    throw new WerewolfError(cause.code?.startsWith('WW_') ? cause.code : 'WW_WRITE', `${cause.message} File rollback does not undo dependency installation. Review the reported manifest and lockfile changes.`, {
      cause, exitCode: cause.exitCode ?? 1, details: { ...cause.details, ...changes, installedDependencies: installed },
    });
  }
}
