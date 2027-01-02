import fs from 'node:fs';
import path from 'node:path';
import { readSeed } from '@werewolf-ui/tokens/build';
import { tokensCss } from '@werewolf-ui/tokens/resolve';
import { WerewolfError } from './errors.mjs';

function sourceContent(root, file) {
  if (file.path === 'dist/tokens/web/tailwind.css') {
    let seed;
    try {
      seed = readSeed(path.join(root, 'tokens/seed.json'));
    } catch (cause) {
      throw new WerewolfError('WW_SEED', cause.message, { cause, exitCode: 2 });
    }
    const alias = JSON.parse(fs.readFileSync(path.join(root, 'tokens/alias.json'), 'utf8'));
    return tokensCss(seed, alias, 'light');
  }
  const destination = path.resolve(root, file.path);
  const relative = path.relative(root, destination);
  if (path.isAbsolute(file.path) || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new WerewolfError('WW_ASSETS', `Source path escapes the repository: ${file.path}`);
  }
  try {
    return fs.readFileSync(destination, 'utf8');
  } catch (cause) {
    throw new WerewolfError('WW_ASSETS', `Missing registry source: ${file.path}`, { cause });
  }
}

/**
 * The React registry (registry.json, served at /r/{name}.json) or, with framework "vue", "svelte" or "angular", that
 * framework's (registry/werewolf/vue/registry.json, served at /r/vue/{name}.json, and the same for the others).
 */
export const REGISTRY_FILES = { react: 'registry.json', vue: 'registry/werewolf/vue/registry.json', svelte: 'registry/werewolf/svelte/registry.json', angular: 'registry/werewolf/angular/registry.json' };

export function buildRegistry({ root, base, framework = 'react' } = {}) {
  const registry = JSON.parse(fs.readFileSync(path.join(root, REGISTRY_FILES[framework]), 'utf8'));
  const folder = framework === 'react' ? '' : `/${framework}`;
  const schema = registry.$schema.replace(/registry\.json$/, 'registry-item.json');
  const items = registry.items.map(item => ({
    $schema: schema,
    ...item,
    ...(item.registryDependencies && {
      registryDependencies: item.registryDependencies.map(dependency =>
        base === undefined ? dependency : dependency.replace(/^@werewolf\/(.+)$/, (_, name) => `${base}/r${folder}/${name}.json`)),
    }),
    files: item.files.map(file => ({ ...file, content: sourceContent(root, file) })),
  }));
  return { registry, items };
}
