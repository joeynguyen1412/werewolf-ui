import semver from 'semver';
import { WerewolfError } from '../../core/src/errors.mjs';
import { normalizeDependencySpecs } from './package-manager.mjs';
import { readPlanFile } from './write-plan.mjs';

const DEPENDENCY_FILES = ['package.json', 'package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb'];

export function missingDependencies(manifest, specs, command = 'add') {
  return normalizeDependencySpecs(specs).filter(spec => {
    const split = spec.lastIndexOf('@');
    const versioned = split > 0;
    const name = versioned ? spec.slice(0, split) : spec;
    const requested = versioned ? spec.slice(split + 1) : '';
    const declarations = [manifest.dependencies?.[name], manifest.devDependencies?.[name], manifest.optionalDependencies?.[name]].filter(value => value !== undefined);
    if (!declarations.length) return true;
    const compatible = declarations.every(existing => typeof existing === 'string' && (!requested || existing === requested
      || (!semver.valid(requested) && semver.validRange(existing) && semver.validRange(requested) && semver.subset(existing, requested))));
    if (!compatible) throw new WerewolfError('WW_DEPENDENCY_CONFLICT', `${name} requires ${requested || 'a package declaration'}, but the app declares ${declarations.join(', ')}. Review package.json explicitly before running npx werewolf-ui ${command} again.`, { exitCode: 2 });
    return false;
  });
}

export async function dependencySnapshot(root) {
  return new Map(await Promise.all(DEPENDENCY_FILES.map(async file => [file, await readPlanFile(root, file)])));
}

export async function dependencyChanges(root, before) {
  const changed = [];
  const inspectionFailures = [];
  for (const [file, bytes] of before) {
    try {
      const after = await readPlanFile(root, file);
      if (bytes === null ? after !== null : after === null || !bytes.equals(after)) changed.push(file);
    } catch (cause) { inspectionFailures.push({ path: file, message: cause.message }); }
  }
  return { dependencyChanges: changed, dependencyInspectionFailures: inspectionFailures };
}
