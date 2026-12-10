import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import antigravity, { linkLoginKeychain, printTimeout, toAgyMcpConfig, toolchainDirs, zshenvForToolchain } from "../adapters/antigravity.mjs";
import gpt, { toCodexMcpToml } from "../adapters/codex.mjs";
import grok, { toGrokMcpToml } from "../adapters/grok.mjs";

const mcpServers = { werewolf: { type: "stdio", command: "node", args: ["./node_modules/werewolf-ui/dist/cli.mjs", "mcp"] } };

function setup(prefix) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}-`)));
  const workspace = path.join(root, "work");
  const home = path.join(root, "home");
  const skill = path.join(root, "skills", "werewolf-design");
  fs.mkdirSync(workspace, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(skill, { recursive: true });
  fs.writeFileSync(path.join(skill, "SKILL.md"), "---\nname: werewolf-design\ndescription: test\n---\n");
  return { root, workspace, home, skill };
}

function fakeBin(root, name, body) {
  const file = path.join(root, name);
  fs.writeFileSync(file, `#!/usr/bin/env node\n${body}\n`, { mode: 0o755 });
  return file;
}

function input(adapter, dirs, extraEnv, overrides = {}) {
  const base = { PATH: process.env.PATH, ...extraEnv };
  return {
    prompt: "Build the screen.",
    config: { agent: adapter.name },
    scenario: { key: "login-form@cfg-c", name: "Sign-in", prompt: "x", judge: "x" },
    workingDirectory: dirs.workspace,
    homeDirectory: dirs.home,
    env: { ...base, HOME: dirs.home, ...(adapter.isolationEnv?.({ workspace: dirs.workspace, home: dirs.home }) ?? {}) },
    mcpServers,
    resolvedSkills: [{ name: "werewolf-design", path: dirs.skill }],
    timeoutMs: 20 * 60 * 1000,
    ...overrides,
  };
}

test("antigravity: documented argv, per-run config, transcript, result and usage", async () => {
  const dirs = setup("agy");
  const bin = fakeBin(
    dirs.root,
    "agy",
    `
const fs = require("node:fs"), path = require("node:path");
const a = process.argv.slice(2);
const get = (f) => a[a.indexOf(f) + 1];
const fail = (m) => { console.error(m); process.exit(9); };
if (a[0] !== "-p" || get("-p") !== "Build the screen.") fail("prompt");
if (get("--output-format") !== "stream-json") fail("format");
if (!a.includes("--dangerously-skip-permissions")) fail("permissions");
if (get("--print-timeout") !== "1170s") fail("timeout " + get("--print-timeout"));
if (process.env.GEMINI_API_KEY !== "k") fail("key");
const settings = JSON.parse(fs.readFileSync(path.join(process.env.HOME, ".gemini/antigravity-cli/settings.json"), "utf8"));
if (settings.modelProvider !== "gemini") fail("provider");
const mcp = JSON.parse(fs.readFileSync(path.join(process.env.HOME, ".gemini/config/mcp_config.json"), "utf8"));
const w = mcp.mcpServers.werewolf;
if (w.command !== "node" || !path.isAbsolute(w.args[0]) || !w.args[0].startsWith(process.cwd())) fail("mcp " + JSON.stringify(w));
if (!fs.existsSync(path.join(process.env.HOME, ".gemini/config/skills/werewolf-design/SKILL.md"))) fail("skill");
const c = "conv-1";
const out = (o) => console.log(JSON.stringify(o));
out({ event: "init", conversation_id: c, init: { cwd: process.cwd(), tools: ["run_command"], permission_mode: "always-proceed" } });
out({ event: "step_update", step_update: { conversation_id: c, step_index: 0, state: "DONE", step_type: "user_input" } });
out({ event: "step_update", step_update: { conversation_id: c, step_index: 1, state: "DONE", step_type: "tool", tool_name: "run_command", tool_info: { name: "run_command", parameters: { CommandLine: "npm run build" }, output: "built in 1s" } } });
out({ event: "step_update", step_update: { conversation_id: c, step_index: 2, state: "ACTIVE", step_type: "agent_response", text_delta: "Done: " } });
out({ event: "step_update", step_update: { conversation_id: c, step_index: 2, state: "DONE", step_type: "agent_response", text_delta: "built.\\n", usage: { input_tokens: 5, output_tokens: 1 } } });
out({ event: "result", result: { conversation_id: c, status: "SUCCESS", response: "Done: built.\\n", duration_seconds: 7.5, num_turns: 1, usage: { input_tokens: 10415, output_tokens: 657, thinking_tokens: 616, cache_read_tokens: 8113, total_tokens: 11072 } } });
`,
  );
  process.env.AGY_BIN = bin;
  try {
    const out = await antigravity.run(input(antigravity, dirs, { GEMINI_API_KEY: "k" }));
    assert.equal(out.metadata.exitCode, 0, out.metadata.error);
    assert.equal(out.result, "Done: built.");
    assert.equal(out.metadata.sessionId, "conv-1");
    assert.equal(out.metadata.durationMs, 7500);
    assert.deepEqual(out.metadata.tokenUsage, { input: 2302, output: 657, cacheReadInput: 8113 });
    const types = out.transcript.map((e) => e.type);
    assert.deepEqual(types, ["system", "tool_use", "tool_result", "assistant"]);
    assert.equal(out.transcript[1].content.tool_name, "run_command");
    assert.equal(out.transcript[1].content.tool_id, out.transcript[2].content.tool_id);
    assert.equal(out.transcript[2].content.output, "built in 1s");
  } finally {
    delete process.env.AGY_BIN;
  }
});

test("antigravity: an ERROR status is a failed run with the CLI's message", async () => {
  const dirs = setup("agy-err");
  const bin = fakeBin(
    dirs.root,
    "agy",
    `console.log(JSON.stringify({ event: "result", result: { conversation_id: "", status: "ERROR", response: "", error: "authentication required", duration_seconds: 0, num_turns: 0, usage: { input_tokens: 0, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 0 } } })); process.exit(1);`,
  );
  process.env.AGY_BIN = bin;
  try {
    const out = await antigravity.run(input(antigravity, dirs, { GEMINI_API_KEY: "k" }, { mcpServers: undefined, resolvedSkills: [] }));
    assert.equal(out.result, null);
    assert.match(out.metadata.error, /authentication required/);
  } finally {
    delete process.env.AGY_BIN;
  }
});

test("antigravity: account mode skips the provider setting and the key, and links the login keychain", async () => {
  const dirs = setup("agy-account");
  const realHome = path.join(dirs.root, "real-home");
  fs.mkdirSync(path.join(realHome, "Library", "Keychains"), { recursive: true });
  const bin = fakeBin(
    dirs.root,
    "agy",
    `
const fs = require("node:fs"), path = require("node:path");
const fail = (m) => { console.error(m); process.exit(9); };
if (fs.existsSync(path.join(process.env.HOME, ".gemini/antigravity-cli/settings.json"))) fail("settings");
if (!fs.lstatSync(path.join(process.env.HOME, "Library/Keychains")).isSymbolicLink()) fail("keychain");
if (process.env.GEMINI_API_KEY !== undefined) fail("key forwarded");
console.log(JSON.stringify({ event: "result", result: { conversation_id: "conv-2", status: "SUCCESS", response: "Done.", duration_seconds: 1, num_turns: 1, usage: { input_tokens: 0, output_tokens: 0, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 0 } } }));
`,
  );
  const savedHome = process.env.HOME;
  process.env.HOME = realHome;
  process.env.AGY_BIN = bin;
  process.env.AGY_AUTH = "account";
  try {
    assert.deepEqual(antigravity.requiredEnv(), []);
    const out = await antigravity.run(input(antigravity, dirs, { GEMINI_API_KEY: "stray" }));
    assert.equal(out.metadata.exitCode, 0, out.metadata.error);
    assert.equal(out.result, "Done.");
    assert.equal(fs.readlinkSync(path.join(dirs.home, "Library", "Keychains")), path.join(realHome, "Library", "Keychains"));
  } finally {
    process.env.HOME = savedHome;
    delete process.env.AGY_BIN;
    delete process.env.AGY_AUTH;
  }
});

test("antigravity: the keychain link is idempotent and refuses a missing keychain folder", () => {
  const dirs = setup("agy-keychain");
  const realHome = path.join(dirs.root, "real-home");
  assert.throws(() => linkLoginKeychain(dirs.home, realHome), /AGY_AUTH=account needs the macOS login keychain folder/);
  assert.equal(fs.existsSync(path.join(dirs.home, "Library")), false);
  fs.mkdirSync(path.join(realHome, "Library", "Keychains"), { recursive: true });
  linkLoginKeychain(dirs.home, realHome);
  linkLoginKeychain(dirs.home, realHome);
  assert.equal(fs.readlinkSync(path.join(dirs.home, "Library", "Keychains")), path.join(realHome, "Library", "Keychains"));
});

test("antigravity: the print timeout ends before AXIS would kill the run, never below one minute", () => {
  assert.equal(printTimeout(25 * 60 * 1000), "1470s");
  assert.equal(printTimeout(undefined), "570s");
  assert.equal(printTimeout(10 * 1000), "60s");
});

test("antigravity: MCP config uses serverUrl for remote servers", () => {
  const cfg = toAgyMcpConfig({ remote: { type: "http", url: "https://example.com/mcp", headers: { A: "b" } } }, "/w");
  assert.deepEqual(cfg, { mcpServers: { remote: { serverUrl: "https://example.com/mcp", headers: { A: "b" } } } });
});

test("antigravity: toolchain dirs are the running node's folder and the first npm on PATH that resolves", () => {
  const dirs = setup("agy-toolchain");
  const broken = path.join(dirs.root, "broken");
  const working = path.join(dirs.root, "working");
  fs.mkdirSync(broken);
  fs.mkdirSync(working);
  fs.symlinkSync(path.join(dirs.root, "missing", "npm-cli.js"), path.join(broken, "npm"));
  fakeBin(working, "npm", "");
  const nodeBin = path.join(dirs.root, "node-bin", "node");
  const searchPath = ["relative", broken, working].join(path.delimiter);
  assert.deepEqual(toolchainDirs(nodeBin, searchPath), [path.dirname(nodeBin), working]);
  assert.deepEqual(toolchainDirs(path.join(working, "node"), searchPath), [working]);
  assert.deepEqual(toolchainDirs(nodeBin, broken), [path.dirname(nodeBin)]);
});

test("antigravity: the .zshenv prepends quoted folders, and a zsh with a reset PATH reads it", { skip: !fs.existsSync("/bin/zsh") }, async () => {
  const dirs = setup("agy-zshenv");
  const odd = path.join(dirs.root, "it's a dir");
  assert.equal(zshenvForToolchain(["/a", odd]), `export PATH='/a':'${odd.replace("'", "'\\''")}':"$PATH"\n`);
  fs.writeFileSync(path.join(dirs.home, ".zshenv"), zshenvForToolchain(["/a", odd]));
  const { execFileSync } = await import("node:child_process");
  const printed = execFileSync("/bin/zsh", ["-c", 'print -r -- "$PATH"'], { env: { HOME: dirs.home, PATH: "/usr/bin:/bin" }, encoding: "utf8" });
  assert.ok(printed.startsWith(`/a:${odd}:`), printed);
});

test("antigravity: in both auth modes, npm resolves in a zsh agy starts with a PATH that lost the AXIS toolchain", { skip: !fs.existsSync("/bin/zsh") }, async () => {
  const expected = toolchainDirs();
  for (const mode of ["key", "account"]) {
    const dirs = setup(`agy-path-${mode}`);
    const realHome = path.join(dirs.root, "real-home");
    fs.mkdirSync(path.join(realHome, "Library", "Keychains"), { recursive: true });
    const bin = fakeBin(
      dirs.root,
      "agy",
      `
const { execFileSync } = require("node:child_process");
const env = { ...process.env, PATH: "/usr/bin:/bin" };
const npm = execFileSync("/bin/zsh", ["-c", "command -v npm"], { env, encoding: "utf8" }).trim();
const node = execFileSync("/bin/zsh", ["-c", "command -v node"], { env, encoding: "utf8" }).trim();
console.log(JSON.stringify({ event: "result", result: { conversation_id: "c", status: "SUCCESS", response: JSON.stringify({ npm, node }), duration_seconds: 1, num_turns: 1 } }));
`,
    );
    const savedHome = process.env.HOME;
    process.env.HOME = realHome;
    process.env.AGY_BIN = bin;
    if (mode === "account") process.env.AGY_AUTH = "account";
    try {
      const out = await antigravity.run(input(antigravity, dirs, { GEMINI_API_KEY: "k", ZDOTDIR: dirs.root }));
      assert.equal(out.metadata.exitCode, 0, out.metadata.error);
      const { npm, node } = JSON.parse(out.result);
      assert.ok(expected.includes(path.dirname(npm)), `${mode}: npm ${npm} not in ${expected}`);
      assert.equal(node, process.execPath, mode);
    } finally {
      process.env.HOME = savedHome;
      delete process.env.AGY_BIN;
      delete process.env.AGY_AUTH;
    }
  }
});

test("grok: documented argv, GROK_HOME config and skills, transcript, result and usage", async () => {
  const dirs = setup("grok");
  const bin = fakeBin(
    dirs.root,
    "grok",
    `
const fs = require("node:fs"), path = require("node:path");
const a = process.argv.slice(2);
const get = (f) => a[a.indexOf(f) + 1];
const fail = (m) => { console.error(m); process.exit(9); };
if (!a.includes("--no-auto-update")) fail("auto-update");
if (get("-p") !== "Build the screen.") fail("prompt");
if (get("--output-format") !== "streaming-json") fail("format");
if (!a.includes("--always-approve")) fail("approve");
if (process.env.XAI_API_KEY !== "x") fail("key");
const home = process.env.GROK_HOME;
if (!home || !home.startsWith(process.env.HOME)) fail("GROK_HOME " + home);
const toml = fs.readFileSync(path.join(home, "config.toml"), "utf8");
if (!toml.includes("[mcp_servers.werewolf]") || !toml.includes('command = "node"') || !toml.includes(path.join(process.cwd(), "node_modules/werewolf-ui/dist/cli.mjs"))) fail("toml " + toml);
if (!fs.existsSync(path.join(home, "skills/werewolf-design/SKILL.md"))) fail("skill");
if (fs.existsSync(path.join(process.env.HOME, ".zshenv"))) fail("zshenv");
const out = (o) => console.log(JSON.stringify(o));
out({ type: "thought", data: "plan" });
out({ type: "text", data: "I will add a button. " });
out({ type: "tool_call", toolCallId: "call_1", title: "Shell", kind: "execute", status: "in_progress", toolName: "run_terminal_cmd", rawInput: { command: "npm run build" }, content: [], locations: [] });
out({ type: "tool_call_update", toolCallId: "call_1", status: "in_progress", content: [], locations: [] });
out({ type: "tool_call_update", toolCallId: "call_1", status: "completed", rawOutput: { stdout: "built" }, content: [], locations: [] });
out({ type: "text", data: "Done: " });
out({ type: "text", data: "built." });
out({ type: "usage", messageId: "m", stopReason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } });
out({ type: "end", stopReason: "end_turn", sessionId: "s-1", requestId: "r", num_turns: 2, usage: { input_tokens: 7210, cache_read_input_tokens: 41000, cache_creation_input_tokens: 0, output_tokens: 1893, reasoning_tokens: 412, total_tokens: 50103 }, total_cost_usd: 0.0127 });
`,
  );
  process.env.GROK_BIN = bin;
  try {
    const out = await grok.run(input(grok, dirs, { XAI_API_KEY: "x" }));
    assert.equal(out.metadata.exitCode, 0, out.metadata.error);
    assert.equal(out.result, "Done: built.");
    assert.equal(out.metadata.sessionId, "s-1");
    assert.equal(out.metadata.totalCostUsd, 0.0127);
    assert.deepEqual(out.metadata.tokenUsage, { input: 7210, output: 1893, cacheReadInput: 41000 });
    assert.deepEqual(out.transcript.map((e) => e.type), ["assistant", "tool_use", "tool_result", "assistant"]);
    assert.equal(out.transcript[1].content.tool_name, "run_terminal_cmd");
    assert.equal(out.transcript[2].content.tool_id, "call_1");
    assert.equal(out.transcript[2].content.output, '{"stdout":"built"}');
  } finally {
    delete process.env.GROK_BIN;
  }
});

test("grok: an error event is a failed run", async () => {
  const dirs = setup("grok-err");
  const bin = fakeBin(dirs.root, "grok", `console.log(JSON.stringify({ type: "error", message: "Couldn't start session: not signed in" })); process.exit(1);`);
  process.env.GROK_BIN = bin;
  try {
    const out = await grok.run(input(grok, dirs, { XAI_API_KEY: "x" }, { mcpServers: undefined, resolvedSkills: [] }));
    assert.equal(out.result, null);
    assert.match(out.metadata.error, /not signed in/);
  } finally {
    delete process.env.GROK_BIN;
  }
});

test("grok: MCP servers become config.toml tables, remote ones with url and headers", () => {
  const toml = toGrokMcpToml(
    { local: { type: "stdio", command: "node", args: ["./a.mjs"], env: { K: "v" } }, remote: { type: "http", url: "https://example.com/mcp", headers: { Authorization: "Bearer t" } } },
    "/w",
  );
  assert.equal(
    toml,
    '[mcp_servers.local]\ncommand = "node"\nargs = ["/w/a.mjs"]\nenv = { K = "v" }\n\n[mcp_servers.remote]\nurl = "https://example.com/mcp"\nheaders = { Authorization = "Bearer t" }\n',
  );
  assert.throws(() => toGrokMcpToml({ "bad name": { type: "stdio", command: "x" } }, "/w"), /hyphens/);
});

function withRealHome(dirs, auth) {
  const realHome = path.join(dirs.root, "real-home");
  fs.mkdirSync(path.join(realHome, ".codex"), { recursive: true });
  if (auth) fs.writeFileSync(path.join(realHome, ".codex", "auth.json"), auth);
  return realHome;
}

async function runGpt(dirs, body, { auth = '{"auth_mode":"chatgpt"}', env = {}, overrides = {} } = {}) {
  const realHome = withRealHome(dirs, auth);
  const savedHome = process.env.HOME;
  process.env.HOME = realHome;
  process.env.CODEX_BIN = fakeBin(dirs.root, "codex", body);
  try {
    return await gpt.run(input(gpt, dirs, env, { config: { agent: "gpt", model: "gpt-6.2-sol", flags: { config: 'model_reasoning_effort="medium"', disable: "image_generation" } }, ...overrides }));
  } finally {
    process.env.HOME = savedHome;
    delete process.env.CODEX_BIN;
  }
}

test("gpt: codex exec argv, prompt on stdin, CODEX_HOME login copy, config and skills, transcript, result and usage", async () => {
  const dirs = setup("codex");
  const out = await runGpt(
    dirs,
    `
const fs = require("node:fs"), path = require("node:path");
const a = process.argv.slice(2);
const fail = (m) => { console.error(m); process.exit(9); };
const expected = ["exec", "--json", "--dangerously-bypass-approvals-and-sandbox", "--skip-git-repo-check", "--model", "gpt-6.2-sol", "--config", 'model_reasoning_effort="medium"', "--disable", "image_generation"];
if (JSON.stringify(a) !== JSON.stringify(expected)) fail("argv " + JSON.stringify(a));
if (fs.readFileSync(0, "utf8") !== "Build the screen.") fail("stdin");
if (process.env.CODEX_API_KEY !== undefined) fail("key");
const home = process.env.CODEX_HOME;
if (!home || home !== path.join(process.env.HOME, ".codex")) fail("CODEX_HOME " + home);
const auth = path.join(home, "auth.json");
if (fs.readFileSync(auth, "utf8") !== '{"auth_mode":"chatgpt"}' || (fs.statSync(auth).mode & 0o777) !== 0o600) fail("auth");
const toml = fs.readFileSync(path.join(home, "config.toml"), "utf8");
if (!toml.includes("[mcp_servers.werewolf]") || !toml.includes(path.join(process.cwd(), "node_modules/werewolf-ui/dist/cli.mjs"))) fail("toml " + toml);
if (!fs.existsSync(path.join(home, "skills/werewolf-design/SKILL.md"))) fail("skill");
if (fs.existsSync(path.join(process.cwd(), ".agents"))) fail("skills in workspace");
if (!fs.readFileSync(path.join(process.env.HOME, ".zshenv"), "utf8").includes(path.dirname(process.execPath))) fail("zshenv");
if (process.env.ZDOTDIR !== undefined) fail("ZDOTDIR");
const out = (o) => console.log(JSON.stringify(o));
out({ type: "thread.started", thread_id: "t-1" });
out({ type: "turn.started" });
out({ type: "item.completed", item: { id: "item_0", type: "reasoning", text: "plan" } });
out({ type: "item.started", item: { id: "item_1", type: "command_execution", command: "bash -lc 'npm run build'", aggregated_output: "", exit_code: null, status: "in_progress" } });
out({ type: "item.completed", item: { id: "item_1", type: "command_execution", command: "bash -lc 'npm run build'", aggregated_output: "built", exit_code: 0, status: "completed" } });
out({ type: "item.completed", item: { id: "item_2", type: "file_change", changes: [{ path: "src/screens/login.tsx", kind: "add" }], status: "completed" } });
out({ type: "item.started", item: { id: "item_3", type: "mcp_tool_call", server: "werewolf", tool: "list_components", arguments: {}, status: "in_progress" } });
out({ type: "item.completed", item: { id: "item_3", type: "mcp_tool_call", server: "werewolf", tool: "list_components", arguments: {}, result: { content: [] }, status: "completed" } });
out({ type: "item.completed", item: { id: "item_4", type: "command_execution", command: "npm run lint", aggregated_output: "1 error", exit_code: 1, status: "failed" } });
out({ type: "item.completed", item: { id: "item_5", type: "agent_message", text: "Done: built." } });
out({ type: "turn.completed", usage: { input_tokens: 48210, cached_input_tokens: 41000, output_tokens: 1893, reasoning_output_tokens: 412 } });
`,
  );
  assert.equal(out.metadata.exitCode, 0, out.metadata.error);
  assert.equal(out.result, "Done: built.");
  assert.equal(out.metadata.sessionId, "t-1");
  assert.equal(out.metadata.error, undefined);
  assert.equal(out.metadata.totalCostUsd, undefined);
  assert.deepEqual(out.metadata.tokenUsage, { input: 7210, output: 1893, cacheReadInput: 41000 });
  assert.deepEqual(
    out.transcript.map((e) => [e.type, e.content.tool_name ?? null]),
    [
      ["tool_use", "command_execution"],
      ["tool_result", "command_execution"],
      ["tool_use", "file_change"],
      ["tool_result", "file_change"],
      ["tool_use", "werewolf.list_components"],
      ["tool_result", "werewolf.list_components"],
      ["tool_use", "command_execution"],
      ["tool_result", "command_execution"],
      ["assistant", null],
    ],
  );
  assert.deepEqual(out.transcript[0].content.parameters, { command: "bash -lc 'npm run build'" });
  assert.equal(out.transcript[1].content.output, "built");
  assert.equal(out.transcript[3].content.output, "add src/screens/login.tsx");
  assert.equal(out.transcript[7].content.output, "FAILED: 1 error");
  assert.equal(out.transcript[8].content.content, "Done: built.");
});

test("gpt: a failed turn is a failed run with the CLI's message", async () => {
  const dirs = setup("codex-fail");
  const out = await runGpt(
    dirs,
    `
require("node:fs").readFileSync(0);
const out = (o) => console.log(JSON.stringify(o));
out({ type: "thread.started", thread_id: "t-2" });
out({ type: "turn.started" });
out({ type: "error", message: "stream disconnected before completion" });
out({ type: "turn.failed", error: { message: "You've hit your usage limit." } });
process.exit(1);
`,
    { overrides: { mcpServers: undefined, resolvedSkills: [] } },
  );
  assert.equal(out.result, null);
  assert.match(out.metadata.error, /usage limit/);
  assert.deepEqual(out.transcript.map((e) => e.type), ["error"]);
});

test("gpt: the stream codex-cli 0.174.0 printed for a run with no login is one failed run, retries left out of the transcript", async () => {
  const dirs = setup("codex-401");
  const fixture = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures", "codex-exec-401.jsonl");
  const out = await runGpt(dirs, `require("node:fs").readFileSync(0); process.stdout.write(require("node:fs").readFileSync(${JSON.stringify(fixture)})); process.exit(1);`, {
    overrides: { mcpServers: undefined, resolvedSkills: [] },
  });
  assert.equal(out.result, null);
  assert.equal(out.metadata.sessionId, "thread-x");
  assert.match(out.metadata.error, /^unexpected status 401 Unauthorized/);
  assert.equal(out.metadata.tokenUsage, undefined);
  assert.deepEqual(out.transcript.map((e) => e.type), ["error"]);
});

test("gpt: a run that ends before the turn completes is failed, with stderr as the reason", async () => {
  const dirs = setup("codex-exit");
  const out = await runGpt(dirs, `require("node:fs").readFileSync(0); console.error("Not logged in"); process.exit(1);`, {
    overrides: { mcpServers: undefined, resolvedSkills: [] },
  });
  assert.equal(out.result, null);
  assert.match(out.metadata.error, /Not logged in/);
});

test("gpt: the login is detected and copied from the real ~/.codex/auth.json only", async () => {
  const dirs = setup("codex-auth");
  const realHome = withRealHome(dirs, null);
  const savedHome = process.env.HOME;
  process.env.HOME = realHome;
  try {
    assert.deepEqual(gpt.requiredEnv(), ["CODEX_API_KEY"]);
    assert.equal(await gpt.hasLocalSession(), false);
    fs.writeFileSync(path.join(realHome, ".codex", "auth.json"), "{}");
    assert.equal(await gpt.hasLocalSession(), true);
  } finally {
    process.env.HOME = savedHome;
  }
});

test("gpt: MCP servers become config.toml tables, remote ones with url and http_headers", () => {
  const toml = toCodexMcpToml(
    { local: { type: "stdio", command: "node", args: ["./a.mjs"], env: { K: "v" } }, remote: { type: "http", url: "https://example.com/mcp", headers: { Authorization: "Bearer t" } } },
    "/w",
  );
  assert.equal(
    toml,
    '[mcp_servers.local]\ncommand = "node"\nargs = ["/w/a.mjs"]\nenv = { K = "v" }\n\n[mcp_servers.remote]\nurl = "https://example.com/mcp"\nhttp_headers = { Authorization = "Bearer t" }\n',
  );
  assert.throws(() => toCodexMcpToml({ "bad name": { type: "stdio", command: "x" } }, "/w"), /Codex MCP server names/);
});
