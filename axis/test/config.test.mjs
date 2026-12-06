import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { discoverScenarios, loadConfig, applySuiteSelector } from "@netlify/axis";

const axisDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configPath = path.join(axisDir, "axis.config.json");
const tasks = ["dashboard-cards", "filterable-table", "login-form", "settings-page"];
const agentNames = ["claude-code", "antigravity", "grok"];

async function load(profile) {
  const { config, configDir } = await loadConfig(configPath, profile ? { profile } : {});
  const scenarios = await discoverScenarios(configDir, config.scenarios, undefined, { include: config.include, exclude: config.exclude });
  return { config, scenarios };
}

test("the suite is exactly the three agents, with an odd run count and no gemini adapter", async () => {
  const { config } = await load();
  assert.deepEqual(config.agents.map((a) => a.name), agentNames);
  assert.equal(config.settings.runs, 3);
  assert.equal(config.settings.runs % 2, 1);
  assert.ok(!JSON.stringify(config).includes('"gemini"'), "the deprecated Gemini CLI adapter must not be used");
  for (const name of ["antigravity", "grok"]) assert.ok(fs.existsSync(path.join(axisDir, config.adapters[name])), `${name} adapter file`);
});

test("every task has the three configs, and a profile selects one config of every task", async () => {
  for (const id of ["a", "b", "c"]) {
    const { scenarios } = await load(`config-${id}`);
    assert.deepEqual(scenarios.map((s) => s.key).sort(), tasks.map((t) => `${t}@cfg-${id}`));
  }
  const { scenarios } = await load();
  assert.equal(scenarios.length, tasks.length * 3);
});

test("only config c carries the skill and the MCP server; b and c start from the same Werewolf workspace", async () => {
  const { scenarios } = await load();
  for (const s of scenarios) {
    const id = s.key.split("@cfg-")[1];
    assert.equal((s.skills ?? []).length, id === "c" ? 1 : 0, s.key);
    assert.deepEqual(Object.keys(s.mcp_servers ?? {}), id === "c" ? ["werewolf"] : [], s.key);
    assert.ok(s.setup[0].command.endsWith(` ${id}`) && s.teardown[0].command.endsWith(` ${id}`), s.key);
    if (id === "c") {
      assert.match(s.prompt, /werewolf-ui lint --fix/);
      assert.match(s.prompt, /werewolf-design/);
    } else {
      assert.doesNotMatch(s.prompt, /werewolf-design|--fix/);
    }
    if (id === "a") assert.doesNotMatch(s.prompt, /werewolf-ui/);
  }
});

test("the judge rubric is identical across configs, so Goal Achievement is comparable, and its weights sum to 1", async () => {
  const { scenarios } = await load();
  const byTask = new Map();
  for (const s of scenarios) {
    const task = s.key.split("@")[0];
    const rubric = JSON.stringify(s.judge);
    byTask.set(task, new Set([...(byTask.get(task) ?? []), rubric]));
    const sum = s.judge.reduce((total, c) => total + c.weight, 0);
    assert.ok(Math.abs(sum - 1) < 1e-9, `${s.key} weights sum to ${sum}`);
  }
  for (const [task, rubrics] of byTask) assert.equal(rubrics.size, 1, `${task} rubric differs between configs`);
});

test("hooks point at scripts that exist, and the MCP server entry matches the CLI layout", async () => {
  const { config, scenarios } = await load();
  for (const script of ["stage", "prepare-workspace", "measure", "lib"]) assert.ok(fs.existsSync(path.join(axisDir, "scripts", `${script}.mjs`)), script);
  assert.match(config.beforeAll[0].command, /scripts\/stage\.mjs/);
  const c = scenarios.find((s) => s.key === "login-form@cfg-c");
  assert.equal(c.mcp_servers.werewolf.args.at(-1), "mcp");
  assert.ok(c.mcp_servers.werewolf.args[0].endsWith("node_modules/werewolf-ui/dist/cli.mjs"));
  assert.equal(c.skills[0], "./.axis/stage/skills/werewolf-design");
});

test("the smoke profile is one cheap scenario with one agent", async () => {
  const { config, scenarios } = await load("smoke");
  assert.deepEqual(scenarios.map((s) => s.key), ["login-form@cfg-a"]);
  assert.deepEqual(config.agents.map((a) => a.name), ["claude-code"]);
  assert.equal(config.settings.runs, 1);
});

test("applySuiteSelector keeps its documented meaning for the globs used here", () => {
  const keys = ["x@cfg-a", "x@cfg-b"].map((key) => ({ key }));
  assert.deepEqual(applySuiteSelector(keys, ["*@cfg-b"]).map((s) => s.key), ["x@cfg-b"]);
});
