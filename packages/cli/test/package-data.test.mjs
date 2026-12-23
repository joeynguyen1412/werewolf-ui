import test from 'node:test';
import assert from 'node:assert/strict';
import { readPackageData } from '../scripts/package-data.mjs';

const dataUrl = new URL('../../core/data/manifest.json', import.meta.url);

test('package builder rejects stale catalog data after a package version change', async () => {
  const manifest = await readPackageData({ dataUrl, version: '0.2.1' });
  assert.equal(manifest.dataVersion, '0.2.1');
  await assert.rejects(readPackageData({ dataUrl, version: '0.2.2' }), { code: 'WW_ASSETS' });
});
