import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { joinSkill, loadSkillFiles } from '../../core/src/skill-files.mjs';
import { runCli } from '../src/run.mjs';
import { managedInstructions, pointerInstructions, updateManagedBlock, agentBlockAfter, parseAgentIds, detectAgentsFromEnv, detectAgents, resolveAgents,
  AGENT_IDS, AGENT_TARGETS, RESERVED_PATHS, cursorInstructions, copilotInstructions, windsurfInstructions, clineInstructions } from '../src/rules.mjs';

test('updateManagedBlock defaults to AGENTS.md and names the selected file in errors', () => {
  assert.match(updateManagedBlock(null).toString(), /^<!-- werewolf:start -->\n## Werewolf\n/);
  assert.throws(() => updateManagedBlock(Buffer.from('<!-- werewolf:start -->\n')), /AGENTS\.md has incomplete/);
  assert.throws(() => updateManagedBlock(Buffer.from('<!-- werewolf:end -->\n'), { file: 'CLAUDE.md', body: '@AGENTS.md' }), /CLAUDE\.md has incomplete/);
  assert.throws(() => updateManagedBlock(Buffer.from([0xff]), { file: 'GEMINI.md', body: '@./AGENTS.md' }), /GEMINI\.md must contain valid UTF-8/);
});

test('rules written into user projects leave the theme choice to the app', () => {
  const written = [updateManagedBlock(null), cursorInstructions(), copilotInstructions(), windsurfInstructions(), clineInstructions()];
  for (const bytes of written) {
    assert.match(bytes.toString(), /Use public alias tokens\. Preserve the existing seed\./);
    assert.doesNotMatch(bytes.toString(), /default theme/i);
  }
});

test('agent instructions name only shipped commands and nothing planned', async () => {
  const { result } = await runCli(['--help']);
  for (const body of [managedInstructions(), pointerInstructions()]) {
    assert.doesNotMatch(body, /planned|later task/i);
    for (const [, command] of body.matchAll(/npx werewolf-ui ([a-z]+)/g)) {
      assert.match(result.data.help, new RegExp(`npx werewolf-ui ${command}\\b`), command);
    }
  }
  for (const command of ['add', 'theme', 'lint', 'mcp']) assert.match(managedInstructions(), new RegExp(`npx werewolf-ui ${command}\\b`));
});

test('agent instructions point at the Markdown docs, the check command and the MCP config', () => {
  const managed = managedInstructions();
  for (const body of [managed, pointerInstructions()]) {
    assert.match(body, /https:\/\/www\.werewolf-ui\.dev\/llms\.txt/);
    assert.match(body, /add \.md to any docs page path/i);
  }
  assert.match(managed, /https:\/\/www\.werewolf-ui\.dev\/docs\/installation\.md/);
  assert.match(managed, /npx werewolf-ui check <url>/);
  const [config] = managed.match(/\{"command".*?\]\}/) ?? [];
  assert.deepEqual(JSON.parse(config), { command: 'npx', args: ['--yes', 'werewolf-ui', 'mcp', '--cwd', '/absolute/path/to/app'] });
});

test('agent blocks keep BOM, CRLF and an existing standalone import', () => {
  const block = AGENT_TARGETS.claude.blocks[0];
  const before = Buffer.from('\uFEFFIntro\r\n');
  assert.equal(agentBlockAfter(before, block).toString(), '\uFEFFIntro\r\n\r\n<!-- werewolf:start -->\r\n@AGENTS.md\r\n<!-- werewolf:end -->\r\n');
  const imported = Buffer.from('Intro\n  @AGENTS.md\n');
  assert.ok(agentBlockAfter(imported, block).equals(imported));
  assert.match(agentBlockAfter(Buffer.from('See @AGENTS.md here\n'), block).toString(), /werewolf:start/);
});

test('parseAgentIds accepts lists, repeats and all; rejects unknown ids', () => {
  assert.deepEqual(parseAgentIds(['cline, claude', 'claude']), ['claude', 'cline']);
  assert.deepEqual(parseAgentIds(['all']), AGENT_IDS.filter(id => id !== 'other'));
  assert.deepEqual(parseAgentIds(['other']), ['other']);
  assert.throws(() => parseAgentIds(['foo']), error => error.code === 'WW_PROJECT_CONFIG' && error.exitCode === 2);
  assert.throws(() => parseAgentIds(['']), error => error.code === 'WW_PROJECT_CONFIG');
});

test('environment detection reads only the injected object and ignores empty values', () => {
  assert.deepEqual(detectAgentsFromEnv({ CLAUDECODE: '1', GEMINI_CLI: '' }), ['claude']);
  assert.deepEqual(detectAgentsFromEnv({}), []);
  assert.deepEqual(detectAgentsFromEnv({ WINDSURF_CASCADE_TERMINAL: '1', CURSOR_TRACE_ID: 'x', CLINE_ACTIVE: '1' }), []);
  assert.deepEqual(detectAgentsFromEnv({ CLINE_ACTIVE: 'true' }), ['cline']);
  for (const id of ['windsurf', 'jules', 'amp', 'other']) assert.deepEqual(AGENT_TARGETS[id].env, [], id);
});

test('--agent replaces detection; otherwise env and markers add to Cursor', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf rules '));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  assert.deepEqual(await resolveAgents({ root, env: {} }), { selected: ['cursor'], source: 'default', sources: { cursor: 'default' }, detected: { env: [], marker: [], signals: [] } });
  await fs.writeFile(path.join(root, 'GEMINI.md'), '');
  assert.deepEqual(await detectAgents(root), ['gemini']);
  assert.equal((await resolveAgents({ root, env: {} })).source, 'marker');
  assert.deepEqual((await resolveAgents({ root, env: { GEMINI_CLI: '1', CODEX_THREAD_ID: 't' } })).selected, ['gemini', 'cursor', 'codex']);
  assert.deepEqual((await resolveAgents({ root, flag: ['amp'], env: { GEMINI_CLI: '1' } })).selected, ['amp']);
});

test('reserved paths cover every agent file and never the Copilot repository-wide file', () => {
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', '.claude/skills/werewolf-design/SKILL.md', '.github/instructions/werewolf.instructions.md',
    '.windsurf/rules/werewolf.md', '.devin/rules/werewolf.md', '.clinerules/werewolf.md', '.cursor/rules/werewolf.mdc', '.claude/settings.json', '.cursor/hooks.json', '.werewolf/managed.json',
    '.agents/skills/werewolf-design/references/type.md', '.claude/skills/werewolf-design/references/type.md']) {
    assert.ok(RESERVED_PATHS.includes(file), file);
  }
  assert.ok(!RESERVED_PATHS.includes('.github/copilot-instructions.md'));
});

test('agent rules and the design skill say to search MCP for an existing screen or effect before building one', async () => {
  assert.match(managedInstructions(), /Before you build a page or an effect, call the MCP search tool with the intent/);
  assert.match(managedInstructions(), /prefer an existing screen or effect/i);
  const skill = await fs.readFile(new URL('../../../skills/werewolf-design/SKILL.md', import.meta.url), 'utf8');
  const start = skill.slice(skill.indexOf('## Start from the closest example'), skill.indexOf('## Which file to read'));
  assert.match(start, /Before you build a page or an effect, call the MCP `search` tool with the intent/);
});

test('the managed block tells native apps to use --platform and never to handwrite a component that has native status', async () => {
  const managed = managedInstructions();
  assert.match(managed, /--platform ios/);
  assert.match(managed, /--platform android/);
  assert.match(managed, /npx werewolf-ui init\b/);
  assert.match(managed, /npx werewolf-ui add <name>/);
  assert.match(managed, /Never handwrite a Werewolf component that has native status/);
  assert.ok(RESERVED_PATHS.includes('.agents/skills/werewolf-design/references/native.md'));
  const native = await fs.readFile(new URL('../../../skills/werewolf-design/references/native.md', import.meta.url), 'utf8');
  assert.match(native, /^## Native\b/m);
  assert.match(native, /WerewolfTokens/);
  assert.match(native, /werewolfHitArea\(\)/);
  assert.match(native, /werewolfPressScale/);
  assert.match(native, /WerewolfMotion/);
  assert.match(native, /rememberReduceMotion\(\)/);
  const skill = await fs.readFile(new URL('../../../skills/werewolf-design/SKILL.md', import.meta.url), 'utf8');
  const routes = skill.slice(skill.indexOf('## Which file to read'), skill.indexOf('## Before you hand UI back'));
  assert.match(routes, /references\/native\.md/);
});

test('the joined design skill includes native guidance for the web, iOS and Android platforms', () => {
  const root = path.resolve(import.meta.dirname, '../../..');
  const joined = joinSkill(loadSkillFiles(root));
  const native = joined.slice(joined.indexOf('\n## Native\n'), joined.indexOf('\n## Before you hand UI back'));
  assert.match(native, /^## Native\b/m);
  assert.match(native, /web, iOS and Android/);
  assert.match(native, /WerewolfTokens/);
  assert.match(native, /werewolfHitArea\(\)/);
  assert.match(native, /werewolfPressScale/);
  assert.match(native, /--platform ios/);
  assert.match(native, /--platform android/);
  assert.doesNotMatch(native, /^### /m);
  assert.doesNotMatch(joined, /references\//);
  assert.match(joined, /^## Refinement\b/m);
  assert.match(joined, /#### bolder/);
  assert.match(joined, /#### quieter/);
  assert.match(joined, /#### polish/);
});

test('the design skill routes refinement verbs and reads platforms in werewolf.json', async () => {
  assert.ok(RESERVED_PATHS.includes('.agents/skills/werewolf-design/references/refine.md'));
  assert.ok(RESERVED_PATHS.includes('.claude/skills/werewolf-design/references/refine.md'));
  const skill = await fs.readFile(new URL('../../../skills/werewolf-design/SKILL.md', import.meta.url), 'utf8');
  const intro = skill.slice(0, skill.indexOf('## The one idea'));
  assert.match(intro, /`platforms` in `werewolf\.json`/);
  assert.match(intro, /references\/native\.md/);
  const routes = skill.slice(skill.indexOf('## Which file to read'), skill.indexOf('## Before you hand UI back'));
  assert.match(routes, /do not bulk-read every reference file up front/i);
  assert.match(routes, /`bolder`[\s\S]*references\/refine\.md/);
  assert.match(routes, /`quieter`[\s\S]*references\/refine\.md/);
  assert.match(routes, /`polish`[\s\S]*references\/refine\.md/);
  const refine = await fs.readFile(new URL('../../../skills/werewolf-design/references/refine.md', import.meta.url), 'utf8');
  assert.match(refine, /^## Refinement\b/m);
  assert.doesNotMatch(refine, /^### /m);
  assert.match(refine, /npx werewolf-ui@latest lint/);
  assert.doesNotMatch(refine, /npx wolf\b/);
});
