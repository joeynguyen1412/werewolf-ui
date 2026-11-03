import path from 'node:path';
import { WerewolfError } from '../../../core/src/errors.mjs';
import { resolveProjectPath, validateRelativePath } from '../../../core/src/path-policy.mjs';
import { seedChoices } from '../seed.mjs';
import { readPlanFile, applyWritePlan } from '../write-plan.mjs';
import { readManagedFiles, managedConflict, managedLedger } from '../managed-files.mjs';

export async function planTokensBuild({ project, core, platform = 'web', out }) {
  if (!['web', 'ios', 'android'].includes(platform)) throw new WerewolfError('WW_PLATFORM', 'Choose --platform web, ios or android.', { exitCode: 2 });
  const directory = validateRelativePath(out);
  const { root } = project;
  await resolveProjectPath({ root, relativePath: directory });
  const seedPath = validateRelativePath(project.config.seed);
  const configBefore = await readPlanFile(root, 'werewolf.json');
  const seedBefore = await readPlanFile(root, seedPath);
  const ledger = await readManagedFiles(root);
  if (configBefore === null || seedBefore === null || ledger.before === null) throw new WerewolfError('WW_NOT_INITIALIZED', 'Initialize the selected app first: npx werewolf-ui init --yes.');
  const storedSeed = JSON.parse(configBefore.toString('utf8').replace(/^\uFEFF/, '')).seed ?? 'tokens/seed.json';
  if (validateRelativePath(storedSeed) !== seedPath) throw new WerewolfError('WW_CONFLICT', 'Seed selection changed after project detection. Review werewolf.json and retry npx werewolf-ui tokens build.');
  const artifacts = await core.renderTokens({ seed: seedChoices(seedBefore), platforms: [platform], colorMode: project.config.colorMode });
  const generated = [];
  for (const file of artifacts) {
    const target = path.posix.join(directory, validateRelativePath(file.path));
    generated.push({ path: target, before: await readPlanFile(root, target), after: Buffer.from(file.content), ownership: 'generated' });
  }
  const stylesheetGuards = [];
  for (const field of ['css', 'output']) {
    const file = validateRelativePath(project.config[field]);
    const before = await readPlanFile(root, file);
    stylesheetGuards.push({ path: file, before, after: before, ownership: 'user-managed-block' });
  }
  const conflicts = generated.flatMap(file => managedConflict(file, ledger.hashes)).map(item => ({ ...item,
    message: `Generated artifact has edits or is unrecorded. Preserve them or explicitly select --overwrite ${item.path}.` }));
  return { directory, files: [
    { path: 'werewolf.json', before: configBefore, after: configBefore, ownership: 'user-managed-block' },
    { path: seedPath, before: seedBefore, after: seedBefore, ownership: 'user-managed-block' },
    ...stylesheetGuards, ...generated, managedLedger(ledger, generated),
  ], conflicts, artifacts: generated.map(file => file.path) };
}

export async function tokensBuild({ project, core, platform = 'web', out, overwrite = [] }, io = {}) {
  const plan = await planTokensBuild({ project, core, platform, out });
  const writes = await applyWritePlan({ project, plan, overwrite: overwrite.map(validateRelativePath) }, io);
  return { dataVersion: core.dataVersion, platform, out: plan.directory, files: plan.artifacts, ...writes };
}
