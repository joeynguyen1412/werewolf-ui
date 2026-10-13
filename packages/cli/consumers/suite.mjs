import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { packRelease, packedConsumer, recordConsumer, repository } from './packed.mjs';
import { verifyInstall, verifyLifecycle, verifyLint, verifyMcp } from './checks.mjs';
import { verifyBrowser } from './browser.mjs';

function selected(name, allowed, defaults) {
  const value = process.env[name];
  if (!value) return defaults;
  const values = value.split(',');
  if (!values.every(value => allowed.includes(value))) throw new Error(`Invalid ${name}: ${value}`);
  return [...new Set(values)];
}

const frameworks = selected('WW_CONSUMER_FRAMEWORKS', ['next', 'vite'], ['next', 'vite']);
const managers = selected('WW_CONSUMER_MANAGERS', ['npm', 'pnpm', 'yarn', 'bun'], ['npm']);
const evidence = path.join(repository, 'dist/release', `${process.platform}-node${process.versions.node}-${managers.join('-')}`);
await fs.mkdir(evidence, { recursive: true });
const report = { node: process.version, platform: process.platform, startedAt: new Date().toISOString(), cases: [] };

test('packed release consumer matrix', { timeout: 1800000 }, async t => {
  t.after(() => fs.writeFile(path.join(evidence, 'report.json'), JSON.stringify(report, null, 2) + '\n'));
  const packed = await packRelease(t, report);
  await fs.copyFile(packed.tarball, path.join(evidence, packed.metadata.filename));
  for (const framework of frameworks) {
    for (const manager of managers) {
      await t.test(`${framework} / ${manager}`, { timeout: 600000 }, async () => {
        const entry = { framework, manager, commands: [], status: 'running' };
        report.cases.push(entry);
        try {
          const app = await packedConsumer({ packed, framework, manager, report: entry });
          await verifyInstall(app, packed);
          await verifyLifecycle(app);
          await recordConsumer(app, entry, evidence);
          await verifyLint(app);
          await verifyMcp(app, packed.metadata.version);
          const built = await app.build();
          assert.equal(built.code, 0, built.stdout + built.stderr);
          entry.build = 'passed';
          await verifyBrowser(app, framework, entry, evidence);
          entry.status = 'passed';
        } catch (error) {
          entry.status = 'failed';
          entry.error = error.stack;
          throw error;
        }
      });
    }
  }
  report.completedAt = new Date().toISOString();
  console.log(`Release evidence: ${evidence}`);
});
