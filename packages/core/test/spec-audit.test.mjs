import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { auditSpecDirectory, auditSpecs } from '../scripts/audit-specs.mjs';

const fixtureDir = new URL('./fixtures/spec-audit/', import.meta.url);
const componentsDir = new URL('../../../components/', import.meta.url);
const script = new URL('../scripts/audit-specs.mjs', import.meta.url);

const expectedFixture = {
  specCount: 2,
  bindingKeyCount: 4,
  bindingKeys: {
    'background-color': 2,
    color: 1,
    gap: 2,
    'padding-inline': 1,
  },
  propsByType: {
    boolean: 1,
    enum: 1,
    function: 3,
    node: 2,
    string: 1,
  },
  states: {
    default: 2,
    hover: 1,
    pressed: 1,
  },
  platforms: [{ spec: 'alpha', prop: 'kind', platforms: ['web'] }],
  missingAnatomy: [{ spec: 'alpha', part: 'missing' }],
  unsigned: [
    { spec: 'alpha', prop: 'icon', type: 'node' },
    { spec: 'alpha', prop: 'onPress', type: 'function' },
  ],
};

test('audit reports binding keys, prop types, states, platforms, missing parts and unsigned slots', async () => {
  const report = auditSpecs(await readSpecs(fixtureDir));
  assert.deepEqual(report, expectedFixture);
});

test('the component directory has 77 specs and 49 binding keys', async () => {
  const report = await auditSpecDirectory(componentsDir);
  assert.equal(report.specCount, 77);
  assert.equal(report.bindingKeyCount, 49);
  assert.equal(Object.keys(report.bindingKeys).length, 49);
});

test('the audit command prints the same JSON', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(script), fileURLToPath(fixtureDir)], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), expectedFixture);
});

async function readSpecs(dir) {
  const names = (await fs.readdir(dir)).filter(name => name.endsWith('.spec.json')).sort();
  return Promise.all(names.map(async name => JSON.parse(await fs.readFile(new URL(name, dir), 'utf8'))));
}
