import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { runCli } from '../src/run.mjs';

const COMMANDS = ['init', 'add', 'update', 'login', 'logout', 'theme', 'lint', 'hook', 'mcp', 'tokens', 'docs'];
const read = file => fs.readFile(new URL(`../../../${file}`, import.meta.url), 'utf8');
const commandsIn = text => [...text.matchAll(/\bnpx[ \t]+(?:--no-install[ \t]+)?([^\s`'"]+)/g)].map(match => match[1]);
// Copyable text in Markdown: fenced blocks and inline code spans.
const codeIn = markdown => [...markdown.matchAll(/```[^\n]*\n([\s\S]*?)```|`([^`\n]+)`/g)].map(match => match[1] ?? match[2]).join('\n');

test('full help lists every command and the exit codes, with nothing left planned', async () => {
  const { exitCode, result } = await runCli(['--help']);
  assert.equal(exitCode, 0);
  for (const command of COMMANDS) assert.match(result.data.help, new RegExp(`npx werewolf-ui ${command}\\b`));
  assert.match(result.data.help, /npx werewolf-ui <command> --help/);
  assert.match(result.data.help, /Exit codes: 0 .*1 .*2 .*130/);
  assert.match(result.data.help, /npx werewolf-ui tokens build /);
  assert.doesNotMatch(result.data.help, /planned/i);
});

for (const command of COMMANDS) {
  for (const flag of ['--help', '-h']) {
    test(`${command} ${flag} prints that command's usage without loading a project`, async () => {
      const { exitCode, result } = await runCli([command, flag, '--json'], { cwd: '/werewolf/missing-consumer', dataUrl: new URL('file:///werewolf/missing/manifest.json') });
      assert.equal(exitCode, 0, JSON.stringify(result));
      assert.equal(result.command, 'help');
      assert.match(result.data.help, new RegExp(`^Usage: npx werewolf-ui ${command}\\b`));
      for (const other of COMMANDS.filter(name => name !== command)) assert.doesNotMatch(result.data.help, new RegExp(`npx werewolf-ui ${other}\\b`));
    });
  }
}

test('help for an unknown command or with extra arguments stays an argument error', async () => {
  for (const argv of [['publish', '--help'], ['--help', 'add'], ['--version', 'extra'], ['help']]) {
    const { exitCode, result } = await runCli([...argv, '--json']);
    assert.equal(exitCode, 2, argv.join(' '));
    assert.equal(result.diagnostics[0].code, 'WW_COMMAND');
  }
});

test('every copyable command in help and CLI docs runs werewolf-ui through npx', async () => {
  const sources = { help: (await runCli(['--help'])).result.data.help };
  for (const command of COMMANDS) sources[`${command} --help`] = (await runCli([command, '--help'])).result.data.help;
  for (const file of ['docs/cli.md', 'packages/cli/README.md', 'docs/mcp.md', 'README.md']) sources[file] = codeIn(await read(file));
  // The installation page keeps one registry install line that runs through the docs site, not this CLI.
  sources.installation = (await read('apps/docs/lib/docs/installation.ts')).replaceAll('\\n', '\n')
    .split('\n').filter(line => !line.includes('registryItemUrl(')).join('\n');
  for (const [source, text] of Object.entries(sources)) {
    assert.deepEqual([...new Set(commandsIn(text))].filter(name => !['werewolf-ui', 'werewolf-ui@latest'].includes(name)), [], source);
    assert.doesNotMatch(text, /(?:^|\s)wolf[ \t]+(?:init|add|theme|lint|mcp|docs|tokens)\b/m, source);
  }
});

test('every option shown in command help is accepted by the parser', async () => {
  const io = { cwd: '/werewolf/missing-consumer', dataUrl: new URL('file:///werewolf/missing/manifest.json') };
  let checked = 0;
  for (const command of COMMANDS) {
    const { help } = (await runCli([command, '--help'])).result.data;
    for (const [, flag, value] of help.matchAll(/\[(--[a-z-]+)(?: ([^\]]+))?\]/g)) {
      if (['--yes', '--json'].includes(flag)) continue;
      const required = command === 'add' ? ['button'] : command === 'tokens' ? ['build', '--out', 'export']
        : command === 'theme' && flag !== '--accent' ? ['--accent', '#111111'] : [];
      const argv = [command, ...required, flag, ...(value ? [value.split('|')[0].replace(/^<.*>$/, 'value')] : [])];
      const { result } = await runCli(flag === '--format' ? argv : [...argv, '--json'], io);
      assert.notEqual(result?.diagnostics?.[0]?.code, 'WW_ARGUMENT', `${argv.join(' ')}: ${result?.diagnostics?.[0]?.message}`);
      checked++;
    }
  }
  assert.ok(checked >= 15);
});

test('the CLI reference documents every diagnostic code the CLI, core and MCP can emit', async () => {
  const reference = await read('docs/cli.md');
  const sources = [];
  for (const workspace of ['cli', 'core', 'mcp']) {
    const directory = new URL(`../../${workspace}/src/`, import.meta.url);
    for (const entry of await fs.readdir(directory, { recursive: true })) {
      if (entry.endsWith('.mjs')) sources.push(await fs.readFile(new URL(entry, directory), 'utf8'));
    }
  }
  const codes = [...new Set(sources.join('\n').match(/\bWW_[A-Z_]+\b/g))].sort();
  assert.ok(codes.length > 40);
  assert.ok(codes.includes('WW_OPEN'));
  const documented = new Set(reference.match(/^\| `(WW_[A-Z_]+)` \|/gm).map(row => row.slice(3, -3)));
  assert.deepEqual(codes.filter(code => !documented.has(code)), []);
  assert.deepEqual([...documented].filter(code => !codes.includes(code)), []);
});
