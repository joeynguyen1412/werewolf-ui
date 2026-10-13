import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { verifyCandidate } from '../scripts/release-candidate.mjs';

const VERSION = '0.1.0-alpha.0';
const BYTES = Buffer.from('tested candidate bytes');

async function evidence(t, { bytes = BYTES, cases, version = VERSION } = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf candidate '));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, `werewolf-ui-${VERSION}.tgz`), bytes);
  await fs.writeFile(path.join(root, 'report.json'), JSON.stringify({
    completedAt: '2026-10-13T00:00:00.000Z',
    package: { name: 'werewolf-ui', version,
      integrity: `sha512-${createHash('sha512').update(BYTES).digest('base64')}`,
      sha256: createHash('sha256').update(BYTES).digest('hex') },
    cases: cases ?? [
      { framework: 'next', manager: 'npm', status: 'passed' },
      { framework: 'vite', manager: 'npm', status: 'passed' },
    ],
  }));
  return root;
}

test('a fully passed npm gate yields its exact tarball and integrity', async t => {
  const root = await evidence(t);
  const candidate = await verifyCandidate({ evidence: root, version: VERSION, metadata: { name: 'werewolf-ui', version: VERSION } });
  assert.equal(candidate.tarball, path.join(root, `werewolf-ui-${VERSION}.tgz`));
  assert.equal(candidate.integrity, `sha512-${createHash('sha512').update(BYTES).digest('base64')}`);
});

test('the requested version must match the package and the tested report', async t => {
  const root = await evidence(t);
  await assert.rejects(verifyCandidate({ evidence: root, version: '0.1.0', metadata: { name: 'werewolf-ui', version: VERSION } }),
    /Requested version 0\.1\.0 does not match package version 0\.1\.0-alpha\.0/);
  const stale = await evidence(t, { version: '0.0.9' });
  await assert.rejects(verifyCandidate({ evidence: stale, version: VERSION, metadata: { name: 'werewolf-ui', version: VERSION } }),
    /Tested report is for werewolf-ui@0\.0\.9/);
});

test('every required npm layout must pass before staging', async t => {
  for (const cases of [
    [{ framework: 'vite', manager: 'npm', status: 'passed' }],
    [{ framework: 'next', manager: 'npm', status: 'failed' }, { framework: 'vite', manager: 'npm', status: 'passed' }],
  ]) {
    const root = await evidence(t, { cases });
    await assert.rejects(verifyCandidate({ evidence: root, version: VERSION, metadata: { name: 'werewolf-ui', version: VERSION } }),
      /Consumer case next\/npm (has not passed|failed)/);
  }
});

test('any failed case refuses the candidate, even beyond the required layouts', async t => {
  const root = await evidence(t, { cases: [
    { framework: 'next', manager: 'npm', status: 'passed' },
    { framework: 'vite', manager: 'npm', status: 'passed' },
    { framework: 'vite', manager: 'pnpm', status: 'failed' },
  ] });
  await assert.rejects(verifyCandidate({ evidence: root, version: VERSION, metadata: { name: 'werewolf-ui', version: VERSION } }),
    /vite\/pnpm failed/);
});

test('incomplete evidence is refused', async t => {
  const metadata = { name: 'werewolf-ui', version: VERSION };
  const unfinished = await evidence(t);
  const report = JSON.parse(await fs.readFile(path.join(unfinished, 'report.json'), 'utf8'));
  delete report.completedAt;
  await fs.writeFile(path.join(unfinished, 'report.json'), JSON.stringify(report));
  await assert.rejects(verifyCandidate({ evidence: unfinished, version: VERSION, metadata }), /did not complete/);
  const noReport = await evidence(t);
  await fs.rm(path.join(noReport, 'report.json'));
  await assert.rejects(verifyCandidate({ evidence: noReport, version: VERSION, metadata }), { code: 'ENOENT' });
  const noTarball = await evidence(t);
  await fs.rm(path.join(noTarball, `werewolf-ui-${VERSION}.tgz`));
  await assert.rejects(verifyCandidate({ evidence: noTarball, version: VERSION, metadata }), { code: 'ENOENT' });
});

test('a report for another package or with another integrity is refused', async t => {
  const root = await evidence(t);
  await assert.rejects(verifyCandidate({ evidence: root, version: VERSION, metadata: { name: 'other-package', version: VERSION } }),
    /Tested report is for werewolf-ui@0\.1\.0-alpha\.0, not other-package/);
  const report = JSON.parse(await fs.readFile(path.join(root, 'report.json'), 'utf8'));
  report.package.integrity = 'sha512-different';
  await fs.writeFile(path.join(root, 'report.json'), JSON.stringify(report));
  await assert.rejects(verifyCandidate({ evidence: root, version: VERSION, metadata: { name: 'werewolf-ui', version: VERSION } }),
    /does not match the tested integrity/);
});

test('the command prints exactly the workflow outputs for the package version', async t => {
  const metadata = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf candidate cli '));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const tarball = path.join(root, `werewolf-ui-${metadata.version}.tgz`);
  await fs.writeFile(tarball, BYTES);
  const integrity = `sha512-${createHash('sha512').update(BYTES).digest('base64')}`;
  await fs.writeFile(path.join(root, 'report.json'), JSON.stringify({ completedAt: 'done',
    package: { name: 'werewolf-ui', version: metadata.version, integrity, sha256: createHash('sha256').update(BYTES).digest('hex') },
    cases: [{ framework: 'next', manager: 'npm', status: 'passed' }, { framework: 'vite', manager: 'npm', status: 'passed' }] }));
  const { stdout } = await promisify(execFile)(process.execPath,
    [fileURLToPath(new URL('../scripts/release-candidate.mjs', import.meta.url)), '--version', metadata.version, '--evidence', root]);
  assert.equal(stdout, `tarball=${tarball}\nintegrity=${integrity}\n`);
});

test('tarball bytes that differ from the tested report are refused', async t => {
  const root = await evidence(t, { bytes: Buffer.from('rebuilt after the gate') });
  await assert.rejects(verifyCandidate({ evidence: root, version: VERSION, metadata: { name: 'werewolf-ui', version: VERSION } }),
    /does not match the tested sha256/);
});
