import { WerewolfError } from '../../../core/src/errors.mjs';
import { readPlanFile, applyWritePlan } from '../write-plan.mjs';
import { insertThemeImport } from '../css-imports.mjs';
import { updateManagedBlock, cursorInstructions } from '../rules.mjs';
import { MANAGED_PATH, readManagedFiles, managedConflict, managedLedger } from '../managed-files.mjs';

function seedChoices(bytes) {
  try {
    const data = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    if (!data || typeof data !== 'object' || !data.seed || typeof data.seed !== 'object' || Array.isArray(data.seed)
      || Object.keys(data).some(key => key !== 'seed' && !key.startsWith('$'))) throw new Error('Expected a DTCG seed document with a seed group.');
    const choices = {};
    const types = { accent: ['color'], 'gray-tint': ['number'], 'radius-base': ['string', 'dimension'] };
    for (const [field, token] of Object.entries(data.seed)) {
      if (field.startsWith('$')) continue;
      if (!token || typeof token !== 'object' || !Object.hasOwn(token, '$value') || (types[field] && !types[field].includes(token.$type ?? data.seed.$type))) throw new Error(`seed.${field} requires a typed DTCG $value.`);
      choices[field] = token.$value;
    }
    return choices;
  } catch (cause) { throw new WerewolfError('WW_SEED', `Invalid existing seed: ${cause.message} Repair the seed before running npx werewolf-ui init.`, { cause, exitCode: 2 }); }
}

async function fileEntry(root, file, after, ownership) {
  return { path: file, before: await readPlanFile(root, file), after: Buffer.from(after), ownership };
}

function configMatches(stored, config) {
  return Object.entries(stored).every(([key, value]) => value && typeof value === 'object'
    ? configMatches(value, config[key]) : typeof value === 'string' && typeof config[key] === 'string'
      ? value.replaceAll('\\', '/') === config[key].replaceAll('\\', '/') : value === config[key]);
}

export async function planInit({ project, core }) {
  const { root } = project;
  const config = { ...project.config, ...Object.fromEntries(['css', 'seed', 'output'].map(key => [key, project.config[key].replaceAll('\\', '/')])) };
  const { seed: defaultSeed, rules } = core.getInitAssets();
  const ledger = await readManagedFiles(root);
  const seedBefore = await readPlanFile(root, config.seed);
  const seedAfter = seedBefore ?? Buffer.from(JSON.stringify(defaultSeed, null, 2) + '\n');
  const theme = core.generateTheme({ seed: seedChoices(seedAfter) });
  const artifact = theme.artifacts.find(file => file.path === 'web/tailwind.css');
  const configFile = await fileEntry(root, 'werewolf.json', JSON.stringify(config, null, 2) + '\n', 'user-managed-block');
  const conflicts = [];
  if (configFile.before !== null) {
    const stored = JSON.parse(configFile.before.toString('utf8').replace(/^\uFEFF/, ''));
    if (!configMatches(stored, config)) conflicts.push({ path: 'werewolf.json', message: 'Explicit options differ from stored config. Edit werewolf.json to select the desired paths and run init again.' });
    configFile.after = Buffer.from(configFile.before);
  }
  const generated = [
    await fileEntry(root, config.output, artifact.content, 'generated'),
    await fileEntry(root, '.agents/skills/werewolf-design/SKILL.md', rules, 'generated'),
    await fileEntry(root, '.cursor/rules/werewolf.mdc', cursorInstructions(), 'generated'),
  ];
  conflicts.push(...generated.flatMap(file => managedConflict(file, ledger.hashes)));
  const cssBefore = await readPlanFile(root, config.css);
  if (cssBefore === null) throw new WerewolfError('WW_CSS_IMPORT', 'Configured CSS is missing. Restore it before initializing.', { exitCode: 2 });
  const agentsBefore = await readPlanFile(root, 'AGENTS.md');
  const files = [configFile, { path: config.seed, before: seedBefore, after: seedAfter, ownership: 'user-managed-block' }, ...generated,
    { path: config.css, before: cssBefore, after: insertThemeImport({ before: cssBefore, css: config.css, output: config.output }), ownership: 'user-managed-block' },
    { path: 'AGENTS.md', before: agentsBefore, after: updateManagedBlock(agentsBefore), ownership: 'user-managed-block' }, managedLedger(ledger, generated)];
  const reserved = ['werewolf.json', 'AGENTS.md', MANAGED_PATH, ...generated.slice(1).map(file => file.path)];
  if ([config.css, config.seed, config.output].some(file => reserved.includes(file))) throw new WerewolfError('WW_PROJECT_CONFIG', 'CSS, seed and output must not replace Werewolf config, ownership records or agent instruction files. Select separate paths.', { exitCode: 2 });
  return { files, conflicts };
}

export async function init({ project, core, overwrite = [] }) {
  const plan = await planInit({ project, core });
  return applyWritePlan({ project, plan, overwrite });
}
