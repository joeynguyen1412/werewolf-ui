import path from 'node:path';
import { seedChoices } from '../seed.mjs';
import { webFramework } from '../project.mjs';
import { readPlanFile } from '../write-plan.mjs';
import { managedLedger, hashBytes, hashOf } from '../managed-files.mjs';
import { missingDependencies } from '../dependencies.mjs';
import { destination, fileSpecifiers, initializationFiles, installAndWrite, installedContent, mergeSpecs, posixProject } from './add.mjs';

/** Components a release dropped from the catalog, with what to use in their place. */
const REMOVED = [{ name: 'filter-bar', file: 'filter-bar.tsx', replacement: 'build the row from Input, Select and Button' }];

const unix = bytes => Buffer.from(bytes.toString('utf8').replaceAll('\r\n', '\n'));

/**
 * Compares one installed file with the catalog. Git on Windows can turn a file nobody touched into CRLF, so line
 * endings alone are not an edit: the comparison and the record use LF, and the written file keeps the app's endings.
 */
function compare({ target, before, recorded, content }) {
  const latest = Buffer.from(content);
  if (before === null) return { path: target, state: 'missing', before, after: latest, latest };
  const current = unix(before);
  if (before.equals(latest) || current.equals(latest)) return { path: target, state: 'current', before, after: before, latest };
  const crlf = before.length !== current.length;
  if (recorded && [hashBytes(before), hashBytes(current)].includes(recorded)) {
    return { path: target, state: 'outdated', before, after: crlf ? Buffer.from(content.replaceAll('\n', '\r\n')) : latest, latest };
  }
  // The catalog still has what was installed, so an edited file has nothing to take from it.
  return { path: target, state: recorded === hashBytes(latest) ? 'unchanged' : 'edited', before, after: before, latest };
}

function closure(names, byName) {
  const visited = new Set();
  const visit = name => {
    if (visited.has(name) || !byName.has(name)) return;
    visited.add(name);
    byName.get(name).registryDependencies.forEach(visit);
  };
  names.forEach(visit);
  return visited;
}

const inside = (file, directory) => file.startsWith(directory === '.' ? '' : `${directory}/`);

/** Recorded component files the catalog does not own: a component it dropped, or an item from a remote registry. */
function strangers({ files, config, framework }) {
  const folders = ['ui', 'lib', 'hooks'].map(kind => path.posix.normalize(config.directories[kind].replaceAll('\\', '/')).replace(/\/$/, ''));
  const dropped = framework === 'react' ? new Map(REMOVED.map(item => [path.posix.join(folders[0], item.file), item])) : new Map();
  const found = files.filter(file => folders.some(folder => inside(file, folder)));
  return {
    removed: found.filter(file => dropped.has(file)).map(file => ({ path: file, name: dropped.get(file).name, replacement: dropped.get(file).replacement })),
    notInCatalog: found.filter(file => !dropped.has(file)),
  };
}

export async function planUpdate({ project, core }) {
  project = posixProject(project);
  const { root, config } = project;
  const framework = webFramework(config.framework);
  const { ledger, output, guards } = await initializationFiles(project, core);
  const items = core.listItems({ framework }).filter(item => item.name !== 'tokens');
  const byName = new Map(items.map(item => [item.name, item]));
  const targets = new Map();
  for (const item of items) for (const file of item.files) {
    const target = destination(file, config);
    targets.set(target, { file, owners: [...targets.get(target)?.owners ?? [], item.name] });
  }

  const recorded = Object.entries(ledger.hashes).filter(([, value]) => typeof value === 'string' || value.platform === 'web');
  const onDisk = [];
  for (const [file] of recorded) if (await readPlanFile(root, file) !== null) onDisk.push(file);
  const installed = closure(onDisk.flatMap(file => targets.get(file)?.owners ?? []), byName);
  const wanted = [...targets].filter(([, { owners }]) => owners.some(name => installed.has(name)));
  const complete = config.framework === 'sveltekit' ? fileSpecifiers(config, new Set(wanted.map(([target]) => target))) : undefined;
  const recordOf = file => ledger.hashes[file] === undefined ? undefined : hashOf(ledger.hashes[file]);
  const files = [];
  for (const [target, { file, owners }] of wanted) {
    files.push({ owners, ...compare({ target, before: await readPlanFile(root, target), recorded: recordOf(target),
      content: installedContent({ file, target, config, complete }) }) });
  }

  const outdated = files.filter(file => file.state === 'outdated');
  const updatedItems = [...new Set(outdated.flatMap(file => file.owners))];
  // A file the user deleted comes back only when a component that is being updated imports it.
  const needed = closure(updatedItems, byName);
  const added = files.filter(file => file.state === 'missing' && file.owners.some(name => needed.has(name)));
  const edited = files.filter(file => file.state === 'edited');
  // Components on this version that import a file left on an older one are where a mismatch would show.
  const latest = [...new Set(files.filter(file => ['outdated', 'current'].includes(file.state)).flatMap(file => file.owners))]
    .filter(name => byName.get(name).type === 'registry:ui').map(name => [name, closure([name], byName)]);
  const users = file => latest.filter(([name, needs]) => !file.owners.includes(name) && file.owners.some(owner => needs.has(owner))).map(([name]) => name).sort();

  const theme = core.generateTheme({ seed: seedChoices(await readPlanFile(root, config.seed)), colorMode: config.colorMode });
  const css = compare({ target: config.output, before: output.before, recorded: recordOf(config.output),
    content: theme.artifacts.find(file => file.path === 'web/tailwind.css').content });
  const cssWritten = ['outdated', 'missing'].includes(css.state);

  const written = [...outdated, ...added];
  const matching = files.filter(file => file.state === 'current');
  const record = [...(cssWritten || css.state === 'current' ? [css] : []), ...written, ...matching].map(file => ({ path: file.path, after: file.latest }));
  const entry = (file, ownership) => ({ path: file.path, before: file.before, after: file.after, ownership });
  const manifest = JSON.parse((await readPlanFile(root, 'package.json')).toString('utf8').replace(/^\uFEFF/, ''));
  const dependencySpecs = missingDependencies(manifest, mergeSpecs([...needed].flatMap(name => byName.get(name).dependencies)), 'update');
  return {
    writes: { files: [...guards, entry(css, 'generated'), ...written.map(file => entry(file, 'component')), managedLedger(ledger, record)], conflicts: [] },
    dependencySpecs,
    report: {
      version: core.dataVersion,
      updated: [...outdated.map(file => file.path).sort(), ...(css.state === 'outdated' ? [css.path] : [])],
      added: [...added.map(file => file.path).sort(), ...(css.state === 'missing' ? [css.path] : [])],
      kept: [...edited.map(file => ({ path: file.path, usedBy: users(file) })), ...(css.state === 'edited' ? [{ path: css.path, usedBy: [] }] : [])],
      ...strangers({ files: onDisk.filter(file => !targets.has(file) && file !== config.output), config, framework }),
      dependencies: dependencySpecs,
    },
  };
}

/** Previews by default. Only `apply` installs packages or writes files, and an edited file is never written. */
export async function update({ project, core, apply = false }, io = {}) {
  const { writes, dependencySpecs, report } = await planUpdate({ project, core });
  if (!apply) return { ...report, applied: false, changedFiles: [] };
  return { ...report, applied: true, ...await installAndWrite({ project, writes, dependencySpecs }, io) };
}
