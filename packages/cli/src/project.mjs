import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import semver from 'semver';
import { WerewolfError } from '../../core/src/errors.mjs';
import { resolveProjectPath } from '../../core/src/path-policy.mjs';
import { insertThemeImport } from './css-imports.mjs';
import { readPlanFile } from './write-plan.mjs';
import { resolveProjectPaths } from './paths.mjs';
import { readProjectJson, validateConfig, registryConfig, projectError } from './project-config.mjs';
import { compilerMappings, defaultAliases, resolveAlias } from './compiler-aliases.mjs';
import { resolveColorMode } from './color-mode.mjs';
import { detectPackageManager } from './package-manager.mjs';
import { validateRegistries } from './registries.mjs';

async function projectRoot(cwd, { optional = false } = {}) {
  if (typeof cwd !== 'string' || !cwd) throw projectError('WW_PROJECT_ROOT', 'Choose a project directory with --cwd.');
  try {
    const resolved = path.resolve(cwd);
    if (!(await fs.stat(resolved)).isDirectory()) throw new Error('Target is not a directory.');
    const root = await fs.realpath(resolved);
    if (!optional) {
      const manifest = await resolveProjectPath({ root, relativePath: 'package.json', mustExist: true });
      if (!(await fs.stat(manifest)).isFile()) throw new Error('package.json is not a file.');
    }
    return root;
  } catch (cause) {
    if (cause.code === 'WW_PATH' && cause.cause?.code !== 'ENOENT') throw cause;
    throw projectError('WW_PROJECT_ROOT', `No app package.json at ${cwd}. Select the app directory with --cwd; parent or workspace apps are not guessed.`, cause);
  }
}

// "react" covers any other React setup (React Router, Astro, Electron, Storybook, a component package). "vue" is a Vue
// app on Vite, "nuxt" a Nuxt app; both install the Vue components. "svelte" is a Svelte app on Vite, "sveltekit" a
// SvelteKit app; both install the Svelte components. "angular" is an app made with the Angular CLI.
export const FRAMEWORKS = ['next', 'vite', 'react', 'vue', 'nuxt', 'svelte', 'sveltekit', 'angular'];
const COMPONENT_SOURCES = { vue: 'vue', nuxt: 'vue', svelte: 'svelte', sveltekit: 'svelte', angular: 'angular' };
/** The component source an app framework installs: the React files, the Vue, the Svelte or the Angular ones. */
export const webFramework = framework => COMPONENT_SOURCES[framework] ?? 'react';
const CSS_CANDIDATES = {
  next: ['app/globals.css', 'src/app/globals.css'],
  vite: ['src/index.css'],
  react: ['src/index.css', 'src/styles.css', 'src/app.css', 'app/globals.css', 'src/app/globals.css', 'app/app.css'],
  vue: ['src/style.css', 'src/assets/main.css'],
  nuxt: ['app/assets/css/main.css', 'assets/css/main.css'],
  svelte: ['src/app.css'],
  // The second is where `sv create` puts it with the Tailwind add-on.
  sveltekit: ['src/app.css', 'src/routes/layout.css'],
  angular: ['src/styles.css'],
};

function frameworkFor(manifest, overrides) {
  if (manifest.workspaces) throw projectError('WW_PROJECT_AMBIGUOUS', 'A workspace root is not a selected app. Use --cwd to select the consumer app package.');
  const dependencies = { ...manifest.devDependencies, ...manifest.dependencies };
  const has = name => Object.hasOwn(dependencies, name);
  // Vue first: a Vue app on Vite also lists vite, and React is what tells a Vite app's components apart.
  const vue = has('nuxt') ? 'nuxt' : has('vue') && !has('react') ? 'vue' : null;
  const svelte = has('@sveltejs/kit') ? 'sveltekit' : has('svelte') && !has('react') && !has('vue') ? 'svelte' : null;
  // An Angular app's tests can list vite.
  const angular = has('@angular/core') && !has('react') && !has('vue') ? 'angular' : null;
  const frameworks = vue || svelte || angular ? [vue, svelte, angular].filter(Boolean) : ['next', 'vite'].filter(has);
  if (frameworks.length > 1 || (has('nuxt') && has('next')) || (has('@sveltejs/kit') && has('next'))) throw projectError('WW_PROJECT_AMBIGUOUS', 'Multiple app frameworks found. Select an app manifest containing one supported framework.');
  const detected = frameworks[0] ?? 'react';
  if (overrides.framework && overrides.framework !== detected) throw projectError('WW_PROJECT_CONFIG', `Configured framework ${overrides.framework} does not match package.json (${detected}).`);
  return detected;
}

async function installedPackage(root, name) {
  try { return createRequire(path.join(root, 'package.json')).resolve(`${name}/package.json`); }
  catch (cause) {
    if (!['MODULE_NOT_FOUND', 'ERR_PACKAGE_PATH_NOT_EXPORTED'].includes(cause.code)) throw cause;
    // Some packages hide metadata through exports; their physical installation still takes precedence.
    const local = path.join(root, 'node_modules', name, 'package.json');
    try { await fs.access(local); return local; } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return undefined;
}

async function compatibleVersion(root, manifest, name, major, { maxMajor = major } = {}) {
  const declared = manifest.dependencies?.[name] ?? manifest.devDependencies?.[name];
  const versions = maxMajor === major ? `${major}` : `${major} or ${maxMajor}`;
  if (typeof declared !== 'string') throw projectError('WW_PROJECT_VERSION', `Declare ${name} version ${versions} in the selected app package.json.`);
  const installed = await installedPackage(root, name);
  const supported = `>=${major}.0.0 <${maxMajor + 1}.0.0`;
  if (installed) {
    let metadata;
    try { metadata = JSON.parse(await fs.readFile(installed, 'utf8')); }
    catch (cause) { throw projectError('WW_PROJECT_CONFIG', `Cannot read installed ${name} metadata. Repair the installation.`, cause); }
    if (!semver.valid(metadata.version) || !semver.satisfies(metadata.version, supported)) throw projectError('WW_PROJECT_VERSION', `Installed ${name} ${metadata.version} is unsupported. Install version ${versions} in the selected app.`);
    return metadata.version;
  }
  const range = semver.validRange(declared);
  if (!range || !semver.minVersion(range) || !semver.subset(range, supported) || /\d-[0-9a-zA-Z]/.test(declared)) {
    throw projectError('WW_PROJECT_VERSION', `Cannot establish ${name} version ${versions} compatibility from ${JSON.stringify(declared)}. Install dependencies or declare a range confined to major ${versions}.`);
  }
  return declared;
}

// Nuxt supplies Vue 3 as a transitive dependency when package.json omits vue directly.
async function compatibleVueVersion(root, manifest, framework) {
  const declared = manifest.dependencies?.vue ?? manifest.devDependencies?.vue;
  if (typeof declared === 'string' || framework !== 'nuxt') return compatibleVersion(root, manifest, 'vue', 3);
  const installed = await installedPackage(root, 'vue');
  if (installed) return compatibleVersion(root, { dependencies: { vue: '^3.0.0' } }, 'vue', 3);
  await compatibleVersion(root, manifest, 'nuxt', 3, { maxMajor: 4 });
  return '^3.0.0';
}

async function cssPath(root, framework, explicit) {
  if (explicit !== undefined) {
    await resolveProjectPath({ root, relativePath: explicit, mustExist: true });
    return explicit;
  }
  const candidates = CSS_CANDIDATES[framework];
  const found = [];
  for (const candidate of candidates) {
    const resolved = await resolveProjectPath({ root, relativePath: candidate, mustExist: false });
    try { if ((await fs.stat(resolved)).isFile()) found.push(candidate); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  if (found.length > 1) throw projectError('WW_PROJECT_AMBIGUOUS', 'Multiple app CSS files found. Set css explicitly in werewolf.json or pass a CSS override.');
  if (!found.length) throw projectError('WW_PROJECT_CONFIG', `No supported app CSS file found. Create ${candidates.join(' or ')}, or pass --css <file> (or set css in werewolf.json).`);
  return found[0];
}

async function aliasConfig(root, config, framework) {
  const mappings = await compilerMappings(root, { framework });
  const aliases = { ...(Object.keys(config.aliases ?? {}).length === 3 ? {} : defaultAliases(mappings)), ...config.aliases };
  const directories = {};
  for (const key of ['ui', 'lib', 'hooks']) {
    directories[key] = await resolveAlias(root, aliases[key], mappings);
    if (config.directories?.[key] !== undefined && config.directories[key] !== directories[key]) throw projectError('WW_PROJECT_ALIAS', `directories.${key} must match compiler alias ${aliases[key]} (${directories[key]}). Update the mapping explicitly.`);
  }
  return { aliases, directories };
}

async function themeImport(root, css, output) {
  const before = await readPlanFile(root, css);
  if (before === null) throw new WerewolfError('WW_CSS_IMPORT', 'Configured CSS is missing. Restore it before initializing.', { exitCode: 2 });
  insertThemeImport({ before, css: css.replaceAll('\\', '/'), output: output.replaceAll('\\', '/') });
}

function requirementsError(failures) {
  if (failures.length === 1) return failures[0];
  const list = failures.map(({ code, message }) => `- ${code}: ${message}`).join('\n');
  return new WerewolfError('WW_PROJECT_REQUIREMENTS', `${failures.length} project requirements are not met. Fix all of them, then run the command again:\n${list}`,
    { exitCode: Math.max(...failures.map(failure => failure.exitCode)), details: { failures: failures.map(({ code, message }) => ({ code, message })) } });
}

/**
 * Independent requirement failures are reported together; a check whose input failed is skipped.
 * Read-only callers pass requirePackageManager: false; they keep an explicit or stored choice but never detect one.
 */
export async function detectProject({ cwd = process.cwd(), overrides = {}, requirePackageManager = true, requireThemeImport = false, allowStandalone = false } = {}, { nodeVersion = process.versions.node } = {}) {
  const failures = [];
  const attempt = async check => {
    try { return await check(); }
    catch (error) {
      if (!(error instanceof WerewolfError)) throw error;
      failures.push(error);
      return undefined;
    }
  };
  const settle = () => { if (failures.length) throw requirementsError(failures); };

  await attempt(() => {
    if (!semver.valid(nodeVersion) || !semver.satisfies(nodeVersion, '>=20.0.0')) throw projectError('WW_PROJECT_VERSION', 'Werewolf requires Node.js 20 or newer. Upgrade Node.js before running npx werewolf-ui init.');
  });
  const validOverrides = await attempt(() => validateConfig(overrides));
  const root = await attempt(() => projectRoot(cwd, { optional: allowStandalone }));
  if (!root) settle();
  const manifest = await attempt(() => readProjectJson(root, 'package.json', { optional: allowStandalone }));
  if (!manifest && !allowStandalone) settle();
  const settings = await attempt(async () => {
    const stored = await readProjectJson(root, 'werewolf.json', { optional: true });
    if (stored) validateConfig(stored, { stored: true });
    const components = await readProjectJson(root, 'components.json', { optional: true });
    const registry = registryConfig(components);
    const registries = { ...validateRegistries(components?.registries ?? {}, 'components.json registries'),
      ...validateRegistries(stored?.registries ?? {}, 'werewolf.json registries') };
    return { stored, registry, registries };
  });
  const { stored, registry, registries } = settings ?? {};
  const merged = validOverrides && settings && { ...registry, ...stored, ...overrides, aliases: { ...registry.aliases, ...stored?.aliases, ...overrides.aliases }, directories: { ...stored?.directories, ...overrides.directories } };
  const deps = { ...manifest?.devDependencies, ...manifest?.dependencies };
  const hasWebDep = ['next', 'vite', 'react', 'vue', 'nuxt', 'svelte', '@sveltejs/kit', '@angular/core', 'tailwindcss'].some(name => Object.hasOwn(deps, name));
  const wantsWeb = hasWebDep || merged?.css !== undefined || merged?.framework !== undefined;
  const output = merged?.output ?? 'styles/werewolf.css';

  if (allowStandalone && !wantsWeb) {
    if (manifest?.workspaces) await attempt(() => { throw projectError('WW_PROJECT_AMBIGUOUS', 'A workspace root is not a selected app. Use --cwd to select the consumer app package.'); });
    settle();
    const colorMode = await resolveColorMode({ root, css: undefined, override: overrides.colorMode, stored });
    const config = { schemaVersion: 1, seed: merged.seed ?? 'tokens/seed.json', output, colorMode: colorMode.value,
      ...(merged.packageManager !== undefined && { packageManager: merged.packageManager }),
      ...(merged.platforms !== undefined && { platforms: merged.platforms }),
      ...(merged.native !== undefined && { native: merged.native }),
      ...(stored?.registries !== undefined && { registries: stored.registries }) };
    return { root, standalone: true, framework: null, packageManager: merged.packageManager ?? null, config, colorMode, stored: stored ?? null, registries, reactVersion: null, vueVersion: null, svelteVersion: null, angularVersion: null, tailwindVersion: null,
      paths: await resolveProjectPaths({ root, config }) };
  }

  if (!manifest) {
    await attempt(() => { throw projectError('WW_PROJECT_ROOT', `No app package.json at ${cwd}. Select the app directory with --cwd; parent or workspace apps are not guessed.`); });
    settle();
  }
  const framework = await attempt(() => frameworkFor(manifest, merged || {}));
  const packageManager = !requirePackageManager ? merged?.packageManager ?? null
    : merged ? await attempt(() => detectPackageManager({ root, explicit: merged.packageManager, declared: manifest.packageManager })) : undefined;
  // A Vue app needs Vue 3 instead of React 19, a Svelte app Svelte 5 (the components use runes), an Angular app 21 or 22.
  const source = framework === undefined ? undefined : webFramework(framework);
  const reactVersion = source !== undefined && source !== 'react' ? null : await attempt(() => compatibleVersion(root, manifest, 'react', 19));
  const vueVersion = source === 'vue' ? await attempt(() => compatibleVueVersion(root, manifest, framework)) : null;
  const svelteVersion = source === 'svelte' ? await attempt(() => compatibleVersion(root, manifest, 'svelte', 5)) : null;
  const angularVersion = source === 'angular' ? await attempt(() => compatibleVersion(root, manifest, '@angular/core', 21, { maxMajor: 22 })) : null;
  const tailwindVersion = await attempt(() => compatibleVersion(root, manifest, 'tailwindcss', 4));
  const css = merged && (framework || merged.css !== undefined) ? await attempt(() => cssPath(root, framework, merged.css)) : undefined;
  if (css && requireThemeImport) await attempt(() => themeImport(root, css, output));
  const aliases = merged ? await attempt(() => aliasConfig(root, merged, framework)) : undefined;
  settle();
  const colorMode = await resolveColorMode({ root, css, override: overrides.colorMode, stored });
  const config = { schemaVersion: 1, framework, packageManager, css, seed: merged.seed ?? 'tokens/seed.json', output, colorMode: colorMode.value, ...aliases,
    ...(merged.platforms !== undefined && { platforms: merged.platforms }),
    ...(merged.native !== undefined && { native: merged.native }),
    ...(stored?.registries !== undefined && { registries: stored.registries }) };
  return { root, framework, packageManager, config, colorMode, stored: stored ?? null, registries, reactVersion, vueVersion, svelteVersion, angularVersion, tailwindVersion,
    paths: await resolveProjectPaths({ root, config }) };
}
