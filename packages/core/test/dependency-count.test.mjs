import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { dependencyCounts, packageName } from '../src/dependency-count.mjs';

const items = [
  { name: 'utils', dependencies: ['cn@0.4.0'] },
  { name: 'tokens' },
  { name: 'button', dependencies: ['@radix-ui/react-slot@^1.3.3', 'cva@^0.7.1'], registryDependencies: ['@werewolf/utils', '@werewolf/tokens'] },
  { name: 'dialog', dependencies: ['@radix-ui/react-dialog@^1.1.0', 'cva@^0.7.2'], registryDependencies: ['button', 'utils'] },
];

test('counts direct and transitive npm packages and registry items', () => {
  const counts = dependencyCounts(items);
  assert.deepEqual(counts.get('utils'), { npm: { direct: 1, total: 1 }, registry: { direct: 0, total: 0 } });
  assert.deepEqual(counts.get('tokens'), { npm: { direct: 0, total: 0 }, registry: { direct: 0, total: 0 } });
  assert.deepEqual(counts.get('button'), { npm: { direct: 2, total: 3 }, registry: { direct: 2, total: 2 } });
  assert.deepEqual(counts.get('dialog'), { npm: { direct: 2, total: 4 }, registry: { direct: 2, total: 3 } });
});

test('package names drop the version range, scoped or not', () => {
  assert.equal(packageName('@radix-ui/react-slot@^1.3.3'), '@radix-ui/react-slot');
  assert.equal(packageName('cn@0.4.0'), 'cn');
  assert.equal(packageName('@scope/name'), '@scope/name');
  assert.equal(packageName('plain'), 'plain');
});

test('rejects unknown and circular registry dependencies', () => {
  assert.throws(() => dependencyCounts([{ name: 'a', registryDependencies: ['missing'] }]), /Unresolved registry dependency: missing/);
  assert.throws(() => dependencyCounts([
    { name: 'a', registryDependencies: ['b'] },
    { name: 'b', registryDependencies: ['@werewolf/a'] },
  ]), /Circular registry dependency/);
});

test('every registry.json item resolves and each component pulls at least one registry item', async () => {
  const registry = JSON.parse(await fs.readFile(new URL('../../../registry.json', import.meta.url), 'utf8'));
  const counts = dependencyCounts(registry.items);
  for (const item of registry.items) {
    const count = counts.get(item.name);
    assert.ok(count.npm.direct <= count.npm.total, item.name);
    assert.ok(count.registry.direct <= count.registry.total, item.name);
    if (item.type === 'registry:ui') assert.ok(count.registry.total >= 1, `${item.name} pulls no registry item`);
  }
});
