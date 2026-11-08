import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';
import Ajv from 'ajv/dist/2020.js';
import { resolveTheme } from '@werewolf-ui/tokens/resolve';
import { validateSeed } from '../src/theme.mjs';
import { buildRegistry } from '../src/registry.mjs';
import { WerewolfError } from '../src/errors.mjs';
import { validateAssets } from '../src/validate-assets.mjs';
import { joinSkill, loadSkillFiles } from '../src/skill-files.mjs';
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
  const chart = await readJson(path.join(root, 'tokens/chart-palette.json'));
  const bindingProperties = await readJson(path.join(root, 'components/binding-properties.json'));
  const choices = Object.fromEntries(Object.entries(seed.seed).map(([field, token]) => [field, token.$value]));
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
  const files = loadSkillFiles(root);
  const skill = { files: oneFile ? { 'SKILL.md': joinSkill(files) } : files };
  return validateAssets({
    schemaVersion: 1,
    dataVersion: version,
    siteUrl: SITE_URL,
    items: records,
    tokens: { seed, alias, chart, utilityTheme: await fs.readFile(fileURLToPath(import.meta.resolve('tailwindcss/theme.css')), 'utf8'), defaults: { dark, light, touch } },
    skill,
    bindingProperties,
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifest = await buildData();
  const out = new URL('../data/manifest.json', import.meta.url);
  await fs.mkdir(new URL('../data/', import.meta.url), { recursive: true });
  await fs.writeFile(out, JSON.stringify(manifest, null, 2) + '\n');
}
