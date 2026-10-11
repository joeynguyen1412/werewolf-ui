import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { resolveProjectPaths } from '../src/paths.mjs';

test('all consumer destinations use the shared root confinement policy', async t => {
  const app = await consumer(t);
  const config = { css: 'src/index.css', seed: 'tokens/seed.json', output: 'styles/werewolf.css',
    directories: { ui: 'src/components/ui', lib: 'src/lib', hooks: 'src/hooks' } };
  const paths = await resolveProjectPaths({ root: app.root, config });
  assert.equal(paths.css, path.join(app.root, config.css));
  assert.equal(paths.directories.ui, path.join(app.root, config.directories.ui));
  await assert.rejects(resolveProjectPaths({ root: app.root, config: { ...config, seed: '../seed.json' } }), { code: 'WW_PATH' });
});
