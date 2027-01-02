import { formatSeedToken, parseSeedDocument } from '@werewolf-ui/tokens/seed';
import { WerewolfError } from '../../../core/src/errors.mjs';
import { seedChoices } from '../seed.mjs';
import { readPlanFile, applyWritePlan } from '../write-plan.mjs';
import { readManagedFiles, managedConflict, managedLedger } from '../managed-files.mjs';
import { withColorMode } from './init.mjs';

function updatedSeed(before, choices, defaults, parsedBefore) {
  const text = before.toString('utf8');
  const document = JSON.parse(text.replace(/^\uFEFF/, ''));
  let changed = false;
  for (const [field, value] of Object.entries(choices)) {
    const nextToken = formatSeedToken(field, value, document.seed[field] ?? defaults.seed[field]);
    const nextChoice = parseSeedDocument({ seed: { [field]: nextToken } })[field];
    if (Object.hasOwn(parsedBefore, field) && parsedBefore[field] === nextChoice) continue;
    document.seed[field] = nextToken;
    changed = true;
  }
  if (!changed) return before;
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  return Buffer.from((text.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(document, null, 2).replaceAll('\n', newline) + newline);
}

export async function planTheme({ project, core, choices = {}, colorMode }) {
  const { root } = project;
  const config = Object.fromEntries(['seed', 'output'].map(key => [key, project.config[key].replaceAll('\\', '/')]));
  if (!config.output.endsWith('.css')) throw new WerewolfError('WW_PROJECT_CONFIG', 'Theme output must be a generated .css file. Select a stylesheet path in werewolf.json, separate from unrelated configuration.', { exitCode: 2 });
  if (!Object.keys(choices).length && colorMode === undefined) throw new WerewolfError('WW_ARGUMENT', 'Choose at least one theme option: npx werewolf-ui theme --accent "<hex>" or --color-mode light|dark|system.', { exitCode: 2 });
  const configBefore = await readPlanFile(root, 'werewolf.json');
  const seedBefore = await readPlanFile(root, config.seed);
  const ledger = await readManagedFiles(root);
  if (configBefore === null || seedBefore === null || ledger.before === null) throw new WerewolfError('WW_NOT_INITIALIZED', 'Initialize the selected app first: npx werewolf-ui init --yes.');
  const parsedBefore = seedChoices(seedBefore, { ignoreFields: Object.keys(choices) });
  const generated = core.generateTheme({ seed: { ...parsedBefore, ...choices }, colorMode: colorMode ?? project.config.colorMode });
  const storedConfig = JSON.parse(configBefore.toString('utf8').replace(/^\uFEFF/, ''));
  const configAfter = colorMode !== undefined && storedConfig.colorMode !== colorMode ? withColorMode(configBefore, colorMode) : configBefore;
  const seedAfter = updatedSeed(seedBefore, choices, core.getInitAssets().seed, parsedBefore);
  const output = { path: config.output, before: await readPlanFile(root, config.output),
    after: Buffer.from(generated.artifacts.find(file => file.path === 'web/tailwind.css').content), ownership: 'generated' };
  const conflicts = managedConflict(output, ledger.hashes).map(item => ({ ...item,
    message: `Generated CSS has edits or is unrecorded. Preserve them or explicitly select --overwrite ${item.path}.` }));
  return { files: [
    { path: 'werewolf.json', before: configBefore, after: configAfter, ownership: 'user-managed-block' },
    { path: config.seed, before: seedBefore, after: seedAfter, ownership: 'user-managed-block' },
    output, managedLedger(ledger, [output]),
  ], conflicts };
}

export async function theme({ project, core, choices, colorMode, overwrite = [] }, io = {}) {
  return applyWritePlan({ project, plan: await planTheme({ project, core, choices, colorMode }), overwrite }, io);
}
