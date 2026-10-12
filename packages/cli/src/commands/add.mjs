import path from 'node:path';
import { WerewolfError } from '../../../core/src/errors.mjs';
import { validateRelativePath } from '../../../core/src/path-policy.mjs';
import { readPlanFile, preflightWritePlan, applyWritePlan } from '../write-plan.mjs';
import { MANAGED_PATH, readManagedFiles, managedLedger } from '../managed-files.mjs';
import { remapImports } from '../imports.mjs';
import { seedChoices } from '../seed.mjs';
import { insertThemeImport } from '../css-imports.mjs';
import { missingDependencies, dependencySnapshot, dependencyChanges } from '../dependencies.mjs';
import { installDependencies } from '../package-manager.mjs';

const uninitialized = () => new WerewolfError('WW_NOT_INITIALIZED', 'Initialize the selected app first: npx werewolf-ui init --yes.');
const guard = (file, bytes) => ({ path: file, before: bytes, after: bytes, ownership: 'user-managed-block' });

async function initializationFiles(project, core) {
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
    ? { path: config.output, before: null, after: Buffer.from(core.generateTheme({ seed: seedChoices(seedBefore) }).artifacts.find(file => file.path === 'web/tailwind.css').content), ownership: 'generated' }
    : guard(config.output, outputBefore);
  return { ledger, output, guards: [guard('werewolf.json', configBefore), guard(config.seed, seedBefore), guard(config.css, cssBefore)] };
}

function destination(file, config) {
  const kind = file.type.replace(/^registry:/, '');
  const prefix = `registry/werewolf/${kind}/`;
  if (!['ui', 'lib', 'hooks'].includes(kind) || !file.path.startsWith(prefix)) {
    throw new WerewolfError('WW_ASSETS', `Unsupported install source ${file.path} (${file.type}).`);
  }
  return validateRelativePath(path.posix.join(config.directories[kind].replaceAll('\\', '/'), validateRelativePath(file.path.slice(prefix.length))));
}

export async function planAdd({ project, core, names }) {
  project = { ...project, config: { ...project.config,
    ...Object.fromEntries(['css', 'seed', 'output'].map(key => [key, project.config[key].replaceAll('\\', '/')])) } };
  const { items, componentNames } = core.resolveComponents({ names });
  const { ledger, output, guards } = await initializationFiles(project, core);
  const files = new Map();
  const reserved = ['werewolf.json', 'AGENTS.md', MANAGED_PATH, project.config.seed, project.config.css, project.config.output,
    '.agents/skills/werewolf-design/SKILL.md', '.cursor/rules/werewolf.mdc'];
  for (const file of items.filter(item => item.name !== 'tokens').flatMap(item => item.files)) {
    const target = destination(file, project.config);
    if (reserved.includes(target)) throw new WerewolfError('WW_PROJECT_CONFIG', `Component target ${target} overlaps project configuration. Select separate install directories.`, { exitCode: 2 });
    const after = Buffer.from(remapImports({ source: file.content, aliases: project.config.aliases, fileName: file.path }));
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
  return { writes, dependencySpecs: missingDependencies(manifest, items.flatMap(item => item.dependencies)), componentNames };
}

/** Dependencies are external side effects; file rollback never undoes their installation. */
export async function add({ project, core, names, overwrite = [] }, io = {}) {
  const { writes, dependencySpecs, componentNames } = await planAdd({ project, core, names });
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
    return { ...await applyWritePlan({ project, plan: writes, overwrite }, io), componentNames, installedDependencies: installed, ...changes };
  } catch (cause) {
    throw new WerewolfError(cause.code?.startsWith('WW_') ? cause.code : 'WW_WRITE', `${cause.message} File rollback does not undo dependency installation. Review the reported manifest and lockfile changes.`, {
      cause, exitCode: cause.exitCode ?? 1, details: { ...cause.details, ...changes, installedDependencies: installed },
    });
  }
}
