import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import {
  SNAPSHOT_TAG,
  buildMetadata,
  snapshotVersion,
  staleAssets,
  tarballName,
} from '../scripts/snapshot.mjs';

const workflowPath = new URL('../../../.github/workflows/snapshot.yml', import.meta.url);
const scriptFile = fileURLToPath(new URL('../scripts/snapshot.mjs', import.meta.url));
const workflow = (await fs.readFile(workflowPath, 'utf8')).replaceAll('\r\n', '\n');

test('snapshotVersion builds valid semver for releases and prereleases', () => {
  assert.equal(snapshotVersion('0.2.2', '7d08d65abc1234'), '0.2.2-dev.7d08d65');
  assert.equal(snapshotVersion('0.2.2', 'ABCDEF1234567'), '0.2.2-dev.abcdef1');
  assert.equal(snapshotVersion('0.3.0-beta.1', '7d08d65abc1234'), '0.3.0-beta.1.dev.7d08d65');
  assert.equal(tarballName('0.2.2-dev.7d08d65'), 'werewolf-ui-0.2.2-dev.7d08d65.tgz');
  assert.throws(() => snapshotVersion('v0.2.2', '7d08d65'), /Invalid base version/);
  assert.throws(() => snapshotVersion('0.2.2', 'short'), /Invalid commit SHA/);
});

test('buildMetadata produces an immutable GitHub Release asset URL', () => {
  const meta = buildMetadata({
    repo: 'joeynguyen1412/werewolf-ui',
    version: '0.2.2-dev.7d08d65',
    sha: '7D08D65000000000000000000000000000000000',
    integrity: 'sha512-abc123==',
    publishedAt: '2026-12-23T14:00:00.000Z',
  });
  assert.deepEqual(meta, {
    version: '0.2.2-dev.7d08d65',
    sha: '7d08d65000000000000000000000000000000000',
    tag: SNAPSHOT_TAG,
    asset: 'werewolf-ui-0.2.2-dev.7d08d65.tgz',
    url: 'https://github.com/joeynguyen1412/werewolf-ui/releases/download/cli-snapshots/werewolf-ui-0.2.2-dev.7d08d65.tgz',
    integrity: 'sha512-abc123==',
    publishedAt: '2026-12-23T14:00:00.000Z',
  });
  assert.throws(() => buildMetadata({ repo: 'bad', version: '0.2.2-dev.7d08d65', sha: '7d08d65', integrity: 'sha512-x' }), /Invalid repository/);
  assert.throws(() => buildMetadata({ repo: 'a/b', version: '0.2.2-dev.7d08d65', sha: '7d08d65', integrity: 'md5-x' }), /Invalid tarball integrity/);
});

test('staleAssets keeps the newest tarballs, ignores non-tarball assets and preserves the current upload', () => {
  const assets = [
    { name: 'latest.json', createdAt: '2026-12-01T00:00:00Z' },
    { name: 'werewolf-ui-0.2.2-dev.0000001.tgz', createdAt: '2026-12-01T00:00:00Z' },
    { name: 'werewolf-ui-0.2.2-dev.0000002.tgz', createdAt: '2026-12-02T00:00:00Z' },
    { name: 'werewolf-ui-0.2.2-dev.0000003.tgz', createdAt: '2026-12-03T00:00:00Z' },
    { name: 'werewolf-ui-0.2.2-dev.0000004.tgz', createdAt: '2026-12-04T00:00:00Z' },
  ];
  assert.deepEqual(
    staleAssets(assets, { keep: 2, preserve: new Set(['werewolf-ui-0.2.2-dev.0000001.tgz']) }),
    ['werewolf-ui-0.2.2-dev.0000002.tgz'],
  );
});

test('snapshot CLI stamps package.json, writes metadata and lists stale assets', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-snapshot-'));
  try {
    const pkgPath = path.join(dir, 'package.json');
    await fs.writeFile(pkgPath, JSON.stringify({ name: 'werewolf-ui', version: '0.2.2' }, null, 2) + '\n');
    const stamped = execFileSync(process.execPath, [scriptFile, '--set-version', 'abcdef1234567', '--package', pkgPath], { encoding: 'utf8' }).trim();
    assert.equal(stamped, '0.2.2-dev.abcdef1');
    const updated = JSON.parse(await fs.readFile(pkgPath, 'utf8'));
    assert.equal(updated.version, '0.2.2-dev.abcdef1');

    const metaPath = path.join(dir, 'latest.json');
    execFileSync(process.execPath, [
      scriptFile,
      '--write-meta',
      '--repo', 'joeynguyen1412/werewolf-ui',
      '--sha', 'abcdef1234567',
      '--version', stamped,
      '--integrity', 'sha512-test==',
      '--out', metaPath,
    ]);
    const meta = JSON.parse(await fs.readFile(metaPath, 'utf8'));
    assert.equal(meta.asset, 'werewolf-ui-0.2.2-dev.abcdef1.tgz');

    const stale = execFileSync(process.execPath, [
      scriptFile,
      '--stale-assets',
      '--keep', '1',
      '--preserve', 'werewolf-ui-0.2.2-dev.0000001.tgz',
    ], {
      encoding: 'utf8',
      input: JSON.stringify({
        assets: [
          { name: 'latest.json', createdAt: '2026-12-01T00:00:00Z' },
          { name: 'werewolf-ui-0.2.2-dev.0000001.tgz', createdAt: '2026-12-01T00:00:00Z' },
          { name: 'werewolf-ui-0.2.2-dev.0000002.tgz', createdAt: '2026-12-02T00:00:00Z' },
          { name: 'werewolf-ui-0.2.2-dev.0000003.tgz', createdAt: '2026-12-03T00:00:00Z' },
        ],
      }),
    }).trim().split('\n').filter(Boolean);
    assert.deepEqual(stale, ['werewolf-ui-0.2.2-dev.0000002.tgz']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('snapshot workflow never touches npm, refuses non-main branches and pins every action SHA', () => {
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.ok(!workflow.includes('id-token'));
  assert.doesNotMatch(workflow, /\bnpm\s+(publish|stage)\b/);
  assert.match(workflow, /"\$GITHUB_REF" != refs\/heads\/main/);
  assert.match(workflow, /--prerelease/);
  assert.match(workflow, /--latest=false/);
  const uses = workflow.match(/uses: \S+/g) ?? [];
  assert.ok(uses.length > 0);
  for (const line of uses) {
    assert.match(line, /^uses: actions\/[a-z-]+@[0-9a-f]{40}$/, line);
  }
});
