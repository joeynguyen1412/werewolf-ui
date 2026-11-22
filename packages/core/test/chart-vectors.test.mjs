import test from 'node:test';
import assert from 'node:assert/strict';
import { chartVectors, loadGeometry, readChartVectors } from '../scripts/chart-vectors.mjs';

test('the committed chart geometry vectors equal what the web geometry computes now', async () => {
  const fresh = JSON.parse(JSON.stringify(chartVectors(await loadGeometry())));
  assert.deepEqual(fresh, readChartVectors(), 'run npm run chart:vectors -w @werewolf-ui/core and revisit the native ports');
});

test('every vector section has cases and a finite result', () => {
  const vectors = readChartVectors();
  const sections = Object.keys(vectors).filter((key) => Array.isArray(vectors[key]));
  assert.deepEqual(sections, ['scaleLinear', 'valueDomain', 'normalizedShares', 'stackValues', 'lineSegments', 'smoothPath', 'chartTicks', 'niceDomain', 'tickIntervals', 'donutSector', 'barBand', 'valueGutter', 'plotFrame', 'labelThinning', 'donutLayout', 'donutAngles', 'compositionSegments']);
  for (const key of sections) {
    assert.ok(vectors[key].length > 0, key);
    const finite = (value) => (typeof value === 'number' ? Number.isFinite(value) : value === null || typeof value !== 'object' || Object.values(value).every(finite));
    for (const item of vectors[key]) assert.ok(finite(item), `${key} has a non-finite number`);
  }
  assert.equal(vectors.tolerance, 1e-9);
});
