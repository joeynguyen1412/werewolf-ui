import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const root = new URL('../../../', import.meta.url);
const workflow = (await fs.readFile(new URL('.github/workflows/interaction-checks.yml', root), 'utf8')).replaceAll('\r\n', '\n');

test('every playground check runs in Interaction checks', async () => {
  const scripts = (await fs.readdir(new URL('.claude/skills/verify/playground/examples/', root)))
    .filter(file => file.endsWith('.mjs'))
    .map(file => file.slice(0, -'.mjs'.length))
    // Measurements and the homepage pictures assert nothing a change has to keep.
    .filter(name => !name.endsWith('-cost') && name !== 'home-combobox');
  // A line of a `checks` block, with a framework name when it runs one.
  const listed = [...workflow.matchAll(/^(?: {14}| {12}checks: )([a-z-]+)(?: (react|vue|svelte|angular))?$/gm)];
  for (const name of scripts) {
    const frameworks = listed.filter(line => line[1] === name).map(line => line[2] ?? 'all').sort();
    assert.ok(
      frameworks.join() === 'all' || frameworks.join() === 'react,svelte,vue' || frameworks.join() === 'angular,react,svelte,vue',
      `${name}: ${frameworks.join() || 'not run'}`,
    );
  }
});

test('pull requests and main watch the same paths', () => {
  const paths = [...workflow.matchAll(/^ {4}paths:\n((?: {6}.*\n)+)/gm)].map(match => match[1]);
  assert.equal(paths.length, 2);
  assert.equal(paths[0], paths[1]);
});

test('Interaction checks can only read, and its actions are pinned', () => {
  assert.match(workflow, /^permissions:\n {2}contents: read$/m);
  assert.equal(workflow.match(/persist-credentials: false/g)?.length, 1);
  for (const line of workflow.match(/uses: \S+/g)) assert.match(line, /^uses: actions\/[a-z-]+@[0-9a-f]{40}$/);
});
