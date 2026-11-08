import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SLOT_TYPES = new Set(['node', 'function']);

export function auditSpecs(specs) {
  const bindingCounts = new Map();
  const typeCounts = new Map();
  const stateCounts = new Map();
  const platforms = [];
  const missingAnatomy = [];
  const unsigned = [];
  const seenMissing = new Set();

  for (const spec of specs) {
    const anatomy = spec.anatomy ?? {};
    for (const [prop, definition] of Object.entries(spec.props ?? {})) {
      bump(typeCounts, definition.type);
      if (Array.isArray(definition.platforms)) {
        platforms.push({ spec: spec.name, prop, platforms: [...definition.platforms] });
      }
      if (SLOT_TYPES.has(definition.type) && !hasSignature(definition)) {
        unsigned.push({ spec: spec.name, prop, type: definition.type });
      }
    }
    for (const state of spec.states ?? []) bump(stateCounts, state);
    for (const parts of partBindingMaps(spec.tokens)) {
      for (const [part, properties] of Object.entries(parts)) {
        if (!Object.hasOwn(anatomy, part) && !seenMissing.has(`${spec.name}\0${part}`)) {
          seenMissing.add(`${spec.name}\0${part}`);
          missingAnatomy.push({ spec: spec.name, part });
        }
        if (!properties || typeof properties !== 'object') continue;
        for (const property of Object.keys(properties)) bump(bindingCounts, property);
      }
    }
  }

  platforms.sort(bySpecThen('prop'));
  missingAnatomy.sort(bySpecThen('part'));
  unsigned.sort(bySpecThen('prop'));
  const bindingKeys = objectFrom(bindingCounts);
  return {
    specCount: specs.length,
    bindingKeyCount: Object.keys(bindingKeys).length,
    bindingKeys,
    propsByType: objectFrom(typeCounts),
    states: objectFrom(stateCounts),
    platforms,
    missingAnatomy,
    unsigned,
  };
}

export async function auditSpecDirectory(dir) {
  const directory = dir instanceof URL ? fileURLToPath(dir) : dir;
  const names = (await fs.readdir(directory)).filter(name => name.endsWith('.spec.json')).sort();
  const specs = [];
  for (const name of names) {
    specs.push(JSON.parse(await fs.readFile(path.join(directory, name), 'utf8')));
  }
  return auditSpecs(specs);
}

function hasSignature(prop) {
  if (Array.isArray(prop.params) && prop.params.length > 0) return true;
  return typeof prop.tsType === 'string' && prop.tsType.trim() !== '';
}

function partBindingMaps(tokens) {
  if (!tokens || typeof tokens !== 'object') return [];
  const maps = [];
  const push = value => {
    if (value && typeof value === 'object') maps.push(value);
  };
  push(tokens.base);
  for (const values of Object.values(tokens.variants ?? {})) {
    for (const parts of Object.values(values ?? {})) push(parts);
  }
  for (const parts of Object.values(tokens.states ?? {})) push(parts);
  for (const values of Object.values(tokens.variantStates ?? {})) {
    for (const byState of Object.values(values ?? {})) {
      for (const parts of Object.values(byState ?? {})) push(parts);
    }
  }
  for (const compound of tokens.compoundVariants ?? []) push(compound?.bindings);
  return maps;
}

function bump(map, key) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function objectFrom(map) {
  return Object.fromEntries([...map.entries()].sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)));
}

function bySpecThen(field) {
  return (left, right) => {
    if (left.spec !== right.spec) return left.spec < right.spec ? -1 : 1;
    if (left[field] !== right[field]) return left[field] < right[field] ? -1 : 1;
    return 0;
  };
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(path.resolve(entry)).href) {
  const dir = process.argv[2]
    ? path.resolve(process.argv[2])
    : fileURLToPath(new URL('../../../components/', import.meta.url));
  const report = await auditSpecDirectory(dir);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}
