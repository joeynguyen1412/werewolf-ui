import test from 'node:test';
import assert from 'node:assert/strict';
import { missingDependencies } from '../src/dependencies.mjs';

test('compatible declarations skip installs, including development dependencies', () => {
  assert.deepEqual(missingDependencies({ dependencies: { cn: '0.4.0', react: '^19.1.0' }, devDependencies: { example: '^1.2.0' } },
    ['cn@0.4.0', 'react@^19.0.0', 'example@^1.0.0', '@scope/new@2.0.0', '@scope/new@2.0.0']), ['@scope/new@2.0.0']);
});

for (const declarations of [{ cn: '^0.4.0' }, { cn: '0.3.0' }, { cn: 'latest' }, { react: '*' }, { react: '>=18' }]) {
  test(`incompatible consumer declaration fails: ${JSON.stringify(declarations)}`, () => {
    const specs = Object.hasOwn(declarations, 'cn') ? ['cn@0.4.0'] : ['react@^19.0.0'];
    assert.throws(() => missingDependencies({ dependencies: declarations }, specs), { code: 'WW_DEPENDENCY_CONFLICT' });
  });
}

test('conflicting requested versions fail even when the consumer already has a version', () => {
  assert.throws(() => missingDependencies({ dependencies: { cn: '0.4.0' } }, ['cn@0.4.0', 'cn@0.5.0']), { code: 'WW_DEPENDENCY_CONFLICT' });
});

test('conflicting dependency sections cannot hide a version conflict', () => {
  assert.throws(() => missingDependencies({ dependencies: { cn: '0.4.0' }, devDependencies: { cn: '0.3.0' } }, ['cn@0.4.0']), { code: 'WW_DEPENDENCY_CONFLICT' });
});
