import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import { runCli } from '../src/run.mjs';
const entry = fileURLToPath(new URL('../dist/cli.mjs', import.meta.url));
for (const args of [['--cwd'], ['--cwd', '.', '--cwd', '.'], ['--fix'], ['extra'], ['--cwd', '/werewolf/nonexistent']]) {
  test(`MCP startup errors use only stderr even with --json: ${args.join(' ')}`, () => {
    const result = spawnSync(process.execPath, [entry, 'mcp', ...args, '--json'], { encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /WW_(ARGUMENT|PATH)/);
  });
}
test('help documents MCP streaming exception and default cwd', async () => {
  const { result } = await runCli(['--help']);
  assert.match(result.data.help, /npx werewolf-ui mcp/);
  assert.match(result.data.help, /stdout.*protocol/i);
  assert.match(result.data.help, /current directory/i);
});
test('missing package assets fail before protocol connection, with stderr only', async () => {
  let stdout = '', stderr = '';
  const result = await runCli(['mcp', '--json'], {
    dataUrl: new URL('file:///werewolf/missing/manifest.json'),
    stdout: { write: chunk => { stdout += chunk; } }, stderr: { write: chunk => { stderr += chunk; } },
  });
  assert.equal(result.exitCode, 1);
  assert.equal(stdout, '');
  assert.match(stderr, /WW_/);
  assert.doesNotMatch(stderr, /\n\s+at /);
});
test('CLI bundle retains full SDK licenses and does not load UI frameworks', async () => {
  const notices = await fs.readFile(new URL('../dist/THIRD-PARTY-NOTICES.txt', import.meta.url), 'utf8');
  for (const name of ['server', 'core']) {
    const license = await fs.readFile(new URL(`../../../node_modules/@modelcontextprotocol/${name}/LICENSE`, import.meta.url), 'utf8');
    assert.ok(notices.includes(license));
  }
  const source = await fs.readFile(entry, 'utf8');
  assert.doesNotMatch(source, /node_modules\/(?:react|next|@tabler)\//);
});
