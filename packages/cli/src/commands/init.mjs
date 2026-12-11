import { seedChoices } from '../seed.mjs';
import { WerewolfError } from '../../../core/src/errors.mjs';
import { readPlanFile, applyWritePlan } from '../write-plan.mjs';
import { insertThemeImport } from '../css-imports.mjs';
import { initNative } from '../native-init.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { updateManagedBlock, agentBlockAfter, hasManagedMarkers, AGENT_IDS, AGENT_TARGETS, RESERVED_PATHS, SKILL_ROOT, resolveAgents, planHookManifests } from '../rules.mjs';
import { readManagedFiles, managedConflict, managedLedger } from '../managed-files.mjs';
import { colorModeHint } from '../color-mode.mjs';

async function fileEntry(root, file, after, ownership) {
  return { path: file, before: await readPlanFile(root, file), after: Buffer.from(after), ownership };
}

export function withColorMode(before, colorMode) {
  const text = before.toString('utf8');
  const document = { ...JSON.parse(text.replace(/^\uFEFF/, '')), colorMode };
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  return Buffer.from((text.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(document, null, 2).replaceAll('\n', newline) + newline);
}

function configMatches(stored, config) {
  return Object.entries(stored).every(([key, value]) => value && typeof value === 'object'
    ? configMatches(value, config[key]) : typeof value === 'string' && typeof config[key] === 'string'
      ? value.replaceAll('\\', '/') === config[key].replaceAll('\\', '/') : value === config[key]);
}

export async function planInit({ project, core, agents = { selected: ['cursor'], source: 'default', detected: { env: [], marker: [], signals: [] } }, hook = false }) {
  const { root } = project;
  const config = {
    ...project.config,
    ...Object.fromEntries(['css', 'seed', 'output'].filter(key => project.config[key] !== undefined).map(key => [key, project.config[key].replaceAll('\\', '/')])),
    ...(project.config.platforms === undefined ? { platforms: ['web'] } : {}),
  };
  if ([config.css, config.seed, config.output].filter(Boolean).some(file => RESERVED_PATHS.includes(file))) throw new WerewolfError('WW_PROJECT_CONFIG', 'CSS, seed and output must not replace Werewolf config, ownership records or agent instruction files. Select separate paths.', { exitCode: 2 });
  const { seed: defaultSeed, skill } = core.getInitAssets();
  const isDirectory = file => fs.stat(path.join(root, file)).then(stat => stat.isDirectory(), () => false);
  const context = { skill, devin: await isDirectory('.devin') };
  const targets = agents.selected.map(id => AGENT_TARGETS[id]);
  const ledger = await readManagedFiles(root);
  // Files of unselected agents that init wrote before keep updating through the ledger; nothing is deleted.
  const known = AGENT_IDS.flatMap(id => [...AGENT_TARGETS[id].generated({ ...context, devin: false }), ...AGENT_TARGETS[id].generated({ ...context, devin: true })]);
  const agentFiles = [...new Map([...targets.flatMap(target => target.generated(context)),
    ...known.filter(file => Object.hasOwn(ledger.hashes, file.path))].map(file => [file.path, file])).values()];
  if (agentFiles.some(file => file.path.startsWith('.clinerules/')) && await fs.stat(path.join(root, '.clinerules')).then(stat => !stat.isDirectory(), () => false)) {
    throw new WerewolfError('WW_CONFLICT', '.clinerules is a file. Move its rules into a .clinerules/ directory before running npx werewolf-ui init --agent cline.');
  }
  const seedBefore = await readPlanFile(root, config.seed);
  const seedAfter = seedBefore ?? Buffer.from(JSON.stringify(defaultSeed, null, 2) + '\n');
  const theme = core.generateTheme({ seed: seedChoices(seedAfter), colorMode: config.colorMode });
  const artifact = theme.artifacts.find(file => file.path === 'web/tailwind.css');
  const configFile = await fileEntry(root, 'werewolf.json', JSON.stringify(config, null, 2) + '\n', 'user-managed-block');
  const conflicts = [];
  if (configFile.before !== null) {
    const stored = JSON.parse(configFile.before.toString('utf8').replace(/^\uFEFF/, ''));
    if (!configMatches(stored, config)) conflicts.push({ path: 'werewolf.json', message: 'Explicit options differ from stored config. Edit werewolf.json to select the desired paths and run init again.' });
    configFile.after = !Object.hasOwn(stored, 'colorMode') && project.colorMode?.source === 'flag'
      ? withColorMode(configFile.before, config.colorMode) : Buffer.from(configFile.before);
  }
  const generated = [await fileEntry(root, config.output, artifact.content, 'generated')];
  for (const [file, text] of Object.entries(skill.files)) generated.push(await fileEntry(root, `${SKILL_ROOT}/${file}`, text, 'generated'));
  for (const file of agentFiles) generated.push(await fileEntry(root, file.path, file.after, 'generated'));
  conflicts.push(...generated.flatMap(file => managedConflict(file, ledger.hashes)));
  const files = [configFile, { path: config.seed, before: seedBefore, after: seedAfter, ownership: 'user-managed-block' }, ...generated];
  if (config.css !== undefined) {
    const cssBefore = await readPlanFile(root, config.css);
    if (cssBefore === null) throw new WerewolfError('WW_CSS_IMPORT', 'Configured CSS is missing. Restore it before initializing.', { exitCode: 2 });
    files.push({ path: config.css, before: cssBefore, after: insertThemeImport({ before: cssBefore, css: config.css, output: config.output }), ownership: 'user-managed-block' });
  }
  const agentsBefore = await readPlanFile(root, 'AGENTS.md');
  files.push({ path: 'AGENTS.md', before: agentsBefore, after: updateManagedBlock(agentsBefore), ownership: 'user-managed-block' });
  const blocks = [];
  for (const id of AGENT_IDS) {
    for (const block of AGENT_TARGETS[id].blocks) {
      if (blocks.some(item => item.block.file === block.file)) continue;
      const before = await readPlanFile(root, block.file);
      // Existing Werewolf blocks stay current even when their agent is not selected.
      if (agents.selected.includes(id) || hasManagedMarkers(before)) blocks.push({ block, before });
    }
  }
  for (const { block, before } of blocks) {
    files.push({ path: block.file, before, after: agentBlockAfter(before, block), ownership: 'user-managed-block' });
  }
  const hookPlan = await planHookManifests({ root, selected: agents.selected, ledgerHooks: ledger.hooks, install: hook, readFile: readPlanFile });
  files.push(...hookPlan.files);
  files.push(managedLedger(ledger, generated, hookPlan.hooks));
  const hints = targets.map(target => target.hint).filter(Boolean);
  if (!hook && hookPlan.missingHookAgents.length) {
    const labels = hookPlan.missingHookAgents.map(id => AGENT_TARGETS[id].label).join(' and ');
    hints.push(`Post-edit lint hook is not installed for ${labels}. Run npx werewolf-ui init --hook to check edited UI files automatically.`);
  }
  if (project.standalone) hints.unshift('Initialized tokens and agent rules without a React/Tailwind app. Run npx werewolf-ui init again after scaffolding your app to wire CSS imports and component aliases.');
  if (project.colorMode) hints.unshift(colorModeHint(project.colorMode));
  if (agents.source !== 'flag') hints.unshift(`Init wrote AGENTS.md and rules for ${agents.selected.join(', ')}. Choose agents explicitly with --agent <id> (comma list, all or other).`);
  return { files, conflicts, agents, hints };
}

export async function init({ project, core, overwrite = [], agent, hook = false, env = {}, platform, cwd, colorMode, nativeProject, nativeModule } = {}) {
  if (platform === 'ios' || platform === 'android') {
    return initNative({ cwd: cwd ?? project?.root, core, overwrite, colorMode, nativeProject, nativeModule, platform });
  }
  const agents = await resolveAgents({ root: project.root, flag: agent, env });
  const plan = await planInit({ project, core, agents, hook });
  const result = await applyWritePlan({ project, plan, overwrite });
  const files = plan.files.map(file => ({ path: file.path,
    action: file.before === null ? 'created' : file.before.equals(file.after) ? 'unchanged' : 'updated' }));
  return { ...result, agents: { selected: agents.selected, source: agents.source, sources: agents.sources, detected: agents.detected },
    ...(project.colorMode && { colorMode: project.colorMode }), files, conflicts: [], hints: plan.hints };
}
