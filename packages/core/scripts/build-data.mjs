import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';
import Ajv from 'ajv/dist/2020.js';
import { resolveTheme } from '@werewolf-ui/tokens/resolve';
import { parseSeedDocument } from '@werewolf-ui/tokens/seed';
import { validateSeed } from '../src/theme.mjs';
import { buildRegistry } from '../src/registry.mjs';
import { WerewolfError } from '../src/errors.mjs';
import { validateAssets } from '../src/validate-assets.mjs';
import { joinSkill, loadSkillFiles } from '../src/skill-files.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { publicType } from '../src/native/mapping/naming.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { SITE_URL } from '../../../apps/docs/lib/site-url.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const readJson = async file => JSON.parse(await fs.readFile(file, 'utf8'));

async function loadUsage(root) {
  const source = await fs.readFile(path.join(root, 'apps/docs/lib/usage.ts'), 'utf8');
  const { code } = await transform(source, { loader: 'ts', format: 'esm' });
  const { usage } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  return usage;
}

async function loadSpecs(root) {
  const schema = await readJson(path.join(root, 'components/spec.schema.json'));
  const validate = new Ajv({ strict: false }).compile(schema);
  const names = (await fs.readdir(path.join(root, 'components'))).filter(name => name.endsWith('.spec.json')).sort();
  const specs = new Map();
  for (const filename of names) {
    const spec = await readJson(path.join(root, 'components', filename));
    if (!validate(spec) || filename !== `${spec.name}.spec.json` || specs.has(spec.name)) {
      throw new WerewolfError('WW_ASSETS', `Invalid or duplicate component spec: ${filename}`);
    }
    specs.set(spec.name, spec);
  }
  return specs;
}

export async function buildData({ root = ROOT, joinSkill: oneFile = false } = {}) {
  const { version } = await readJson(path.join(root, 'packages/cli/package.json'));
  const { items } = buildRegistry({ root });
  const specs = await loadSpecs(root);
  const usage = await loadUsage(root);
  const alias = await readJson(path.join(root, 'tokens/alias.json'));
  const seed = await readJson(path.join(root, 'tokens/seed.json'));
  const bindingProperties = await readJson(path.join(root, 'components/binding-properties.json'));
  let choices;
  try {
    choices = parseSeedDocument(seed);
  } catch (cause) {
    throw new WerewolfError('WW_SEED', cause.message, { cause, exitCode: 2 });
  }
  const { dark, light, touch } = resolveTheme(validateSeed(choices, choices), alias);
  const records = items.map(item => {
    const spec = item.type === 'registry:ui' ? specs.get(item.name) : undefined;
    if (item.type === 'registry:ui' && (!spec || !usage[item.name])) {
      throw new WerewolfError('WW_ASSETS', `Missing spec or English usage: ${item.name}`);
    }
    specs.delete(item.name);
    return {
      ...item,
      registryDependencies: (item.registryDependencies ?? []).map(dependency => dependency.replace(/^@werewolf\//, '')),
      dependencies: item.dependencies ?? [],
      categories: item.categories ?? [],
      ...(spec && { title: spec.title, description: spec.description, status: spec.status, spec, usage: usage[item.name] }),
    };
  });
  if (specs.size > 0) throw new WerewolfError('WW_ASSETS', `Specs have no registry component: ${[...specs.keys()].join(', ')}`);
  // A Vue, Svelte or Angular component carries the spec, usage and docs metadata of the React component it mirrors.
  const reactRecords = new Map(records.map(record => [record.name, record]));
  const frameworkItems = framework => buildRegistry({ root, framework }).items.map(item => {
    const twin = item.type === 'registry:ui' ? reactRecords.get(item.name) : undefined;
    return {
      ...item,
      registryDependencies: (item.registryDependencies ?? []).map(dependency => dependency.replace(/^@werewolf\//, '')),
      dependencies: item.dependencies ?? [],
      categories: item.categories ?? [],
      ...(twin && { title: twin.title, description: twin.description, status: twin.status, spec: twin.spec, usage: twin.usage }),
    };
  });
  const files = loadSkillFiles(root);
  const skill = { files: oneFile ? { 'SKILL.md': joinSkill(files) } : files };
  const manifest = validateAssets({
    schemaVersion: 1,
    dataVersion: version,
    siteUrl: SITE_URL,
    items: records,
    tokens: { seed, alias, utilityTheme: await fs.readFile(fileURLToPath(import.meta.resolve('tailwindcss/theme.css')), 'utf8'), defaults: { dark, light, touch } },
    skill,
    bindingProperties,
    frameworks: { vue: { items: frameworkItems('vue') }, svelte: { items: frameworkItems('svelte') }, angular: { items: frameworkItems('angular') } },
  });
  manifest.native = await collectNative(manifest);
  return validateAssets(manifest);
}

const EMITTERS = {
  ios: { emit: emitSwift, extension: '.swift' },
  android: { emit: emitKotlin, extension: '.kt' },
};

const NATIVE_PATH = /^(ios|android)\/Werewolf[A-Za-z0-9]+\.(swift|kt)$/;

function pilotsFor(items, platform) {
  return items
    .map(item => item.spec)
    .filter(spec => typeof spec?.native?.status?.[platform] === 'string' && spec.native.status[platform].length > 0)
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
}

async function collectNative(manifest) {
  const runtimeRoot = fileURLToPath(new URL('../src/native/runtime/', import.meta.url));
  const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
  const native = {};
  for (const [platform, emitter] of Object.entries(EMITTERS)) {
    const components = pilotsFor(manifest.items, platform).map(spec => {
      checkNativeSpec(spec, options);
      const emitted = emitter.emit(resolveSpec(spec, options), { version: manifest.dataVersion });
      return { path: `${platform}/${publicType(spec.name)}${emitter.extension}`, content: emitted.content };
    });
    const runtimeDir = path.join(runtimeRoot, platform);
    const names = (await fs.readdir(runtimeDir)).filter(name => name.endsWith(emitter.extension)).sort();
    const runtime = [];
    for (const name of names) {
      runtime.push({ path: `${platform}/${name}`, content: await fs.readFile(path.join(runtimeDir, name), 'utf8') });
    }
    native[platform] = { components, runtime };
  }
  return native;
}

export async function writeCatalog(manifest, directory) {
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  const nativeRoot = path.join(directory, 'native');
  await fs.rm(nativeRoot, { recursive: true, force: true });
  const files = ['ios', 'android'].flatMap(platform => {
    const group = manifest.native?.[platform];
    return group ? [...group.components, ...group.runtime] : [];
  });
  for (const file of files) {
    if (!NATIVE_PATH.test(file.path)) throw new WerewolfError('WW_ASSETS', `Invalid native catalog path: ${file.path}`);
    const destination = path.join(nativeRoot, ...file.path.split('/'));
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, file.content);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifest = await buildData();
  await writeCatalog(manifest, fileURLToPath(new URL('../data/', import.meta.url)));
}
