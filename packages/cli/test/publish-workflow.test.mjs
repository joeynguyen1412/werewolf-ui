import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const workflow = (await fs.readFile(new URL('../../../.github/workflows/publish.yml', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
const job = name => {
  const start = workflow.indexOf(`\n  ${name}:\n`);
  assert.ok(start > 0, `Missing job ${name}`);
  const next = workflow.slice(start + 1).search(/\n {2}[a-z-]+:\n/);
  return next < 0 ? workflow.slice(start) : workflow.slice(start, start + 1 + next);
};

test('only the stage job can request the npm OIDC token', () => {
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.equal(workflow.match(/id-token: write/g)?.length, 1);
  assert.match(job('stage'), /permissions:\n {6}id-token: write\n/);
  for (const name of ['pack', 'gate']) assert.match(job(name), /permissions:\n {6}contents: read\n/);
});

test('the token-holding job runs no repository or dependency code', () => {
  const stage = job('stage');
  for (const forbidden of ['actions/checkout', 'npm ci', 'npm test', 'npm run', 'npm exec', 'npx ']) {
    assert.ok(!stage.includes(forbidden), forbidden);
  }
  assert.match(stage, /npm install --global npm@\d+\.\d+\.\d+ --ignore-scripts/);
  // npm reads a bare "dir/file.tgz" as a GitHub owner/repo shorthand, so the tarball needs an explicit ./ prefix.
  assert.match(stage, /npm stage publish "\.\/candidate\/werewolf-ui-\$VERSION\.tgz"/);
  assert.match(stage, /needs: \[pack, gate\]/);
  assert.match(stage, /needs\.pack\.outputs\.integrity/);
  assert.match(stage, /needs\.gate\.outputs\.integrity/);
});

test('every action is pinned to a full commit SHA', () => {
  const uses = workflow.match(/uses: \S+/g) ?? [];
  assert.ok(uses.length > 0);
  for (const line of uses) assert.match(line, /^uses: actions\/[a-z-]+@[0-9a-f]{40}$/, line);
});

test('dispatch defaults to a dry run, fails closed and refuses other branches', () => {
  assert.match(workflow, /dry_run:\n(?: {8}.+\n)*? {8}default: true\n/);
  assert.match(job('stage'), /if \[ "\$DRY_RUN" != false \]/);
  for (const name of ['pack', 'gate']) {
    assert.ok(!/\n {4}if:/.test(job(name)), `${name} must fail, not skip, off main`);
    assert.match(job(name), /"\$GITHUB_REF" != refs\/heads\/main/);
  }
});
