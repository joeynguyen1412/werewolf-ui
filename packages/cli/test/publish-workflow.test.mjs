import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const read = async name => (await fs.readFile(new URL(`../../../.github/workflows/${name}`, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
const workflow = await read('publish.yml');
const consumers = await read('consumers.yml');
const native = await read('native.yml');
const ci = await read('ci.yml');
const jobIn = (text, name) => {
  const start = text.indexOf(`\n  ${name}:\n`);
  assert.ok(start > 0, `Missing job ${name}`);
  const next = text.slice(start + 1).search(/\n {2}[a-z-]+:\n/);
  return next < 0 ? text.slice(start) : text.slice(start, start + 1 + next);
};
const job = name => jobIn(workflow, name);

test('only the stage job can request the npm OIDC token', () => {
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.equal(workflow.match(/id-token: write/g)?.length, 1);
  assert.match(job('stage'), /permissions:\n {6}id-token: write\n/);
  for (const name of ['pack', 'gate', 'platforms', 'native']) assert.match(job(name), /permissions:\n {6}contents: read\n/);
  assert.match(consumers, /^permissions:\n {2}contents: read$/m);
  assert.ok(!consumers.includes('id-token'));
  assert.match(native, /^permissions:\n {2}contents: read$/m);
  assert.ok(!native.includes('id-token'));
});

test('the token-holding job runs no repository or dependency code', () => {
  const stage = job('stage');
  for (const forbidden of ['actions/checkout', 'npm ci', 'npm test', 'npm run', 'npm exec', 'npx ']) {
    assert.ok(!stage.includes(forbidden), forbidden);
  }
  assert.match(stage, /npm install --global npm@\d+\.\d+\.\d+ --ignore-scripts/);
  // npm reads a bare "dir/file.tgz" as a GitHub owner/repo shorthand, so the tarball needs an explicit ./ prefix.
  assert.match(stage, /npm stage publish "\.\/candidate\/werewolf-ui-\$VERSION\.tgz"/);
  assert.match(stage, /needs: \[pack, gate, platforms, native\]/);
  assert.match(stage, /needs\.pack\.outputs\.integrity/);
  assert.match(stage, /needs\.gate\.outputs\.integrity/);
});

test('every release layout passes before anything is staged', () => {
  assert.match(job('platforms'), /uses: \.\/\.github\/workflows\/consumers\.yml\n/);
  assert.match(consumers, /^ {2}workflow_call:$/m);
  assert.match(consumers, /^ {2}workflow_dispatch:$/m);
  assert.match(jobIn(consumers, 'smoke'), /if: github\.event_name == 'pull_request'\n/);
  assert.match(jobIn(consumers, 'consumers'), /if: github\.event_name != 'pull_request'\n/);
  const layouts = consumers.match(/^ {10}- \{ os: .+ \}$/gm) ?? [];
  assert.deepEqual(layouts.map(line => line.trim()), [
    "- { os: ubuntu-latest, node: 20, manager: npm, frameworks: 'next,vite' }",
    "- { os: ubuntu-latest, node: 24, manager: npm, frameworks: 'next,vite', native: android }",
    '- { os: windows-latest, node: 20, manager: npm, frameworks: vite }',
    '- { os: windows-latest, node: 24, manager: npm, frameworks: vite }',
    '- { os: ubuntu-latest, node: 24, manager: pnpm, frameworks: vite }',
    '- { os: ubuntu-latest, node: 24, manager: yarn, frameworks: vite }',
    '- { os: ubuntu-latest, node: 24, manager: bun, frameworks: vite }',
  ]);
});

test('generated native code compiles before anything is staged', () => {
  assert.match(job('native'), /uses: \.\/\.github\/workflows\/native\.yml\n/);
  assert.match(native, /^ {2}workflow_call:$/m);
  assert.match(native, /^ {2}workflow_dispatch:$/m);
});

test('every action in the release path is pinned to a full commit SHA', () => {
  for (const [name, text] of [['publish.yml', workflow], ['consumers.yml', consumers], ['native.yml', native]]) {
    const uses = text.match(/uses: \S+/g) ?? [];
    assert.ok(uses.length > 0, name);
    for (const line of uses) {
      if (line === 'uses: ./.github/workflows/consumers.yml' || line === 'uses: ./.github/workflows/native.yml') continue;
      assert.match(line, /^uses: (actions|oven-sh|android-actions)\/[a-z-]+@[0-9a-f]{40}$/, `${name}: ${line}`);
    }
  }
});

test('a release stages under latest and a prerelease under its own label', () => {
  const stage = job('stage');
  assert.match(stage, /flags=\(--tag "\$tag"\)/);
  assert.ok(!/--tag beta/.test(stage), 'the tag follows the version, not a fixed label');
  const start = stage.indexOf('if [[ "$VERSION"');
  const end = stage.indexOf('\n          fi\n', start);
  assert.ok(start > 0 && end > start, 'Missing the tag selection');
  const choose = stage.slice(start, end + '\n          fi'.length);
  const tagFor = version => {
    const run = spawnSync('bash', ['-c', `${choose}\nprintf %s "$tag"`], { env: { ...process.env, VERSION: version }, encoding: 'utf8' });
    return run.status === 0 ? run.stdout : null;
  };
  assert.equal(tagFor('0.1.0'), 'latest');
  assert.equal(tagFor('1.2.3'), 'latest');
  assert.equal(tagFor('0.1.0-beta.9'), 'beta');
  assert.equal(tagFor('0.2.0-alpha.0'), 'alpha');
  assert.equal(tagFor('0.2.0-rc.1'), 'rc');
  for (const refused of ['0.1.0 beta.8', '0.1.0-beta', '1.0.0-latest.1', 'v0.1.0']) assert.equal(tagFor(refused), null, refused);
});

test('dispatch defaults to a dry run, fails closed and refuses other branches', () => {
  assert.match(workflow, /dry_run:\n(?: {8}.+\n)*? {8}default: true\n/);
  assert.match(job('stage'), /if \[ "\$DRY_RUN" != false \]/);
  for (const name of ['pack', 'gate']) {
    assert.ok(!/\n {4}if:/.test(job(name)), `${name} must fail, not skip, off main`);
    assert.match(job(name), /"\$GITHUB_REF" != refs\/heads\/main/);
  }
});

test('CI runs automatically on pull requests and main with comment hygiene and single docs builds', () => {
  assert.match(ci, /^ {2}push:\n {4}branches: \[main\]$/m);
  assert.match(ci, /^ {2}pull_request:$/m);
  assert.match(ci, /^permissions:\n {2}contents: read$/m);
  assert.match(ci, /node scripts\/deslop-comments\.mjs --diff "\$base" --check/);
  assert.ok(!/consumers|test:consumers/.test(ci), 'the consumer matrix stays in consumers.yml');
  const [, build] = ci.split(/^ {2}build:$/m);
  assert.ok(!/matrix/.test(build), 'the builds do not depend on Node, so they run once');
  for (const step of ['Typecheck docs', 'Build docs', 'Build tokens']) {
    assert.equal(ci.split(`- name: ${step}\n`).length, 2, step);
    assert.ok(build.includes(`- name: ${step}\n`), step);
  }
});

test('CI tests every workspace on Node 20 and 24, each in one suite or split into complete parts', async () => {
  const root = new URL('../../../', import.meta.url);
  const tested = [];
  for (const group of ['packages', 'apps']) {
    for (const entry of await fs.readdir(new URL(`${group}/`, root), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const pkg = JSON.parse(await fs.readFile(new URL(`${group}/${entry.name}/package.json`, root), 'utf8'));
      if (pkg.scripts?.test) tested.push(pkg.name);
    }
  }
  assert.match(ci, /^ {8}node: \[20, 24\]$/m);
  const suites = ci.match(/^ {8}suite: \[(.+)\]$/m)[1].split(', ');
  const rows = [...ci.matchAll(/^ {10}- \{ suite: (\S+), args: '(.+)' \}$/gm)];
  assert.deepEqual(rows.map(row => row[1]), suites);
  assert.match(ci, /- run: npm test \$\{\{ matrix\.args \}\}\n/);
  const parts = new Map();
  for (const [, , args] of rows) {
    const [workspaces, shard = '1/1'] = args.split(' -- --shard=');
    for (const name of workspaces.split(/ ?-w /).filter(Boolean)) parts.set(name, [...(parts.get(name) ?? []), shard]);
  }
  assert.deepEqual([...parts.keys()].sort(), tested.sort());
  for (const [name, shards] of parts) {
    assert.deepEqual(shards, shards.map((_, index) => `${index + 1}/${shards.length}`), `${name} runs every part once`);
  }
});
