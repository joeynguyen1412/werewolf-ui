import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { discoverScenarios, loadConfig, applySuiteSelector } from "@netlify/axis";
import { resolveJudgeAgent } from "@netlify/axis/dist/scoring/judge.js";
import { getBuiltinAdapterNames } from "@netlify/axis/dist/adapters/registry.js";
import { flagArgs } from "../adapters/shared.mjs";

const axisDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configPath = path.join(axisDir, "axis.config.json");
const tasks = ["dashboard-cards", "filterable-table", "login-form", "settings-page"];
const agentNames = ["claude-code", "antigravity", "gpt"];
const profileNames = Object.keys(JSON.parse(fs.readFileSync(configPath, "utf8")).profiles);
const cliOf = (adapterName) => (adapterName === "claude-code-judge" ? "claude-code" : adapterName);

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
  for (const name of ["antigravity", "gpt", "grok"]) assert.ok(fs.existsSync(path.join(axisDir, config.adapters[name])), `${name} adapter file`);
});

test("every task has the three configs, and a profile selects one config of every task", async () => {
  for (const id of ["a", "b", "c"]) {
    const { scenarios } = await load(`config-${id}`);
    assert.deepEqual(scenarios.map((s) => s.key).sort(), tasks.map((t) => `${t}@cfg-${id}`));
  }
  const { scenarios } = await load();
  assert.equal(scenarios.length, tasks.length * 3 + 1);
  assert.deepEqual(scenarios.map((s) => s.key).filter((key) => key.endsWith("@cfg-d")), ["settings-page@cfg-d"]);
});

test("only configs c and d carry the skill and the MCP server; b and c start from the same Werewolf workspace", async () => {
  const { scenarios } = await load();
  for (const s of scenarios) {
    const id = s.key.split("@cfg-")[1];
    const helped = id === "c" || id === "d";
    assert.equal((s.skills ?? []).length, helped ? 1 : 0, s.key);
    assert.deepEqual(Object.keys(s.mcp_servers ?? {}), helped ? ["werewolf"] : [], s.key);
    assert.ok(s.setup[0].command.endsWith(` ${id}`) && s.teardown[0].command.endsWith(` ${id}`), s.key);
    assert.equal(/operate_page|AgentBridge/.test(s.prompt), id === "d", s.key);
    if (helped) {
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

test("config d is config c plus the operate_page paragraph, and its profile compares the two on settings-page", async () => {
  const { config, scenarios } = await load("operate-page");
  assert.deepEqual(scenarios.map((s) => s.key).sort(), ["settings-page@cfg-c", "settings-page@cfg-d"]);
  assert.equal(config.settings.runs % 2, 1);
  const [c, d] = ["c", "d"].map((id) => scenarios.find((s) => s.key === `settings-page@cfg-${id}`));
  assert.deepEqual(d.mcp_servers, c.mcp_servers);
  assert.deepEqual(d.skills, c.skills);
  const paragraphs = (prompt) => prompt.split("\n\n");
  const added = paragraphs(d.prompt).filter((paragraph) => !paragraphs(c.prompt).includes(paragraph));
  assert.equal(added.length, 2, "d changes the MCP tool list and adds one paragraph");
  assert.match(added[0], /`lint`, `operate_page`\)/);
  assert.match(added[1], /werewolf-ui add agent-bridge/);
  assert.match(added[1], /request\.risk !== "destructive"/);
  assert.equal(paragraphs(c.prompt).filter((paragraph) => !paragraphs(d.prompt).includes(paragraph)).length, 1);
});

test("config d installs the Playwright version the repo pins", async () => {
  const { PLAYWRIGHT_CORE_VERSION } = await import("../scripts/lib.mjs");
  const root = JSON.parse(fs.readFileSync(path.join(axisDir, "..", "package.json"), "utf8"));
  assert.equal(PLAYWRIGHT_CORE_VERSION, root.devDependencies.playwright);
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

test("no agent is judged by the Claude Code CLI it runs on, in the main list and in configs a, b and c", async () => {
  for (const profile of [undefined, "config-a", "config-b", "config-c"]) {
    const { config } = await load(profile);
    for (const agent of config.agents) {
      const judge = resolveJudgeAgent({ agentConfig: agent }, config.judging?.agents);
      assert.notEqual(cliOf(judge.agent), cliOf(agent.agent), `${profile ?? "default"}: ${agent.agent} judged by ${judge.agent}`);
      assert.ok(judge.model, `${profile ?? "default"}: ${agent.agent} is judged by ${judge.agent} with no model pin`);
    }
  }
});

test("every agent and every judge in every profile pins a model; the offline fake agent is the only exception", async () => {
  for (const profile of [undefined, ...profileNames]) {
    const { config } = await load(profile);
    for (const entry of [...config.agents, ...config.judging.agents]) {
      if (entry.agent === "fake") continue;
      assert.ok(typeof entry.model === "string" && entry.model.trim() !== "", `${profile ?? "default"}: ${entry.agent} has no model`);
    }
  }
});

test("a judge runs the model of the agent on the same CLI, so judging does not change the model under test", async () => {
  const { config: main } = await load();
  for (const profile of [undefined, ...profileNames]) {
    const { config } = await load(profile);
    const modelByCli = new Map([...main.agents, ...config.agents].map((agent) => [cliOf(agent.agent), agent.model]));
    for (const judge of config.judging.agents) {
      if (judge.agent === "fake") continue;
      assert.equal(judge.model, modelByCli.get(cliOf(judge.agent)), `${profile ?? "default"}: judge ${judge.agent}`);
    }
  }
});

test("smoke has one agent, so its judge is Claude Code as well; the wrapper only changes the adapter name", async () => {
  const { config } = await load("smoke");
  assert.equal(config.agents.length, 1);
  assert.equal(cliOf(resolveJudgeAgent({ agentConfig: config.agents[0] }, config.judging.agents).agent), "claude-code");
});

test("every profile's agents and judges resolve to a registered adapter", async () => {
  for (const profile of profileNames) {
    const { config } = await load(profile);
    const registered = new Set([...getBuiltinAdapterNames(), ...Object.keys(config.adapters ?? {})]);
    for (const entry of [...config.agents, ...(config.judging?.agents ?? [])]) {
      assert.ok(registered.has(entry.agent), `${profile}: ${entry.agent} is not a registered adapter`);
    }
  }
});

test("one shared 10 minute limit applies to every agent and scenario, so no agent gets more time", async () => {
  const { config, scenarios } = await load();
  assert.equal(config.settings.limits.scenario.time_minutes, 10);
  for (const s of scenarios) assert.equal(s.limits, undefined, `${s.key} overrides the shared limit`);
  for (const profile of profileNames) {
    const loaded = await load(profile);
    assert.deepEqual(loaded.config.settings.limits, config.settings.limits, `${profile} changes the limits`);
  }
});

const grokHelpEffortLine = "--reasoning-effort <EFFORT>  Reasoning effort for reasoning models [aliases: --effort]";
const grokHelpEffortFlags = ["reasoning-effort", "effort"];
const grok47EffortLevels = ["low", "medium", "high", "xhigh"];
const codexHelpConfigLine = "-c, --config <key=value>";
const gpt62SolEffortLevels = ["low", "medium", "high", "xhigh", "max", "ultra"];
const codexHelpDisableLine = "--disable <FEATURE>";
const codex0175FeaturesListImageLine = "image_generation                         stable             true";

test("gpt runs gpt-6.2-sol at medium reasoning effort, with image generation off, through flags that codex exec --help documents", async () => {
  for (const profile of [undefined, "config-a", "config-b", "config-c"]) {
    const { config } = await load(profile);
    const gpt = config.agents.find((agent) => agent.agent === "gpt");
    assert.equal(gpt.model, "gpt-6.2-sol", `${profile ?? "default"}: gpt model`);
    assert.deepEqual(Object.keys(gpt.flags), ["config", "disable"], `${profile ?? "default"}: gpt flags`);
    assert.ok(codexHelpConfigLine.endsWith(`--${Object.keys(gpt.flags)[0]} <key=value>`));
    assert.equal(gpt.flags.config, 'model_reasoning_effort="medium"');
    assert.ok(gpt62SolEffortLevels.includes("medium"));
    assert.ok(codexHelpDisableLine.startsWith(`--${Object.keys(gpt.flags)[1]} `));
    assert.equal(gpt.flags.disable, "image_generation");
    assert.equal(codex0175FeaturesListImageLine.split(/\s+/)[0], gpt.flags.disable);
    assert.deepEqual(flagArgs(gpt.flags), ["--config", 'model_reasoning_effort="medium"', "--disable", "image_generation"]);
  }
});

test("grok runs on its own profile, one run at a time, at medium reasoning effort through a flag that grok --help documents", async () => {
  const { config } = await load("grok");
  const [grok] = config.agents;
  assert.deepEqual(config.agents.map((agent) => agent.agent), ["grok"]);
  assert.equal(config.settings.concurrency, 1);
  const effortKeys = Object.keys(grok.flags ?? {}).filter((key) => grokHelpEffortFlags.includes(key));
  assert.deepEqual(effortKeys, ["reasoning-effort"]);
  assert.ok(grokHelpEffortLine.startsWith(`--${effortKeys[0]} <EFFORT>`));
  assert.equal(grok.flags["reasoning-effort"], "medium");
  assert.ok(grok47EffortLevels.includes(grok.flags["reasoning-effort"]));
  assert.deepEqual(flagArgs(grok.flags, ["always-approve", "output-format"]), ["--reasoning-effort", "medium"]);
  assert.equal(cliOf(resolveJudgeAgent({ agentConfig: grok }, config.judging.agents).agent), "claude-code");
});

test("grok is out of configs a, b and c, and only gpt sets flags there", async () => {
  for (const profile of [undefined, "config-a", "config-b", "config-c"]) {
    const { config } = await load(profile);
    assert.ok(!config.agents.some((agent) => agent.agent === "grok"), `${profile ?? "default"}: grok is an agent`);
    assert.ok(!config.judging.agents.some((judge) => judge.agent === "grok"), `${profile ?? "default"}: grok is a judge`);
    for (const agent of config.agents.filter((entry) => entry.agent !== "gpt")) {
      assert.equal(agent.flags, undefined, `${profile ?? "default"}: ${agent.agent} has flags`);
    }
  }
});

test("Claude Code and GPT are judged by Antigravity, Antigravity by claude-code-judge", async () => {
  for (const profile of [undefined, "config-a", "config-b", "config-c"]) {
    const { config } = await load(profile);
    const judgeOf = (name) => resolveJudgeAgent({ agentConfig: config.agents.find((agent) => agent.agent === name) }, config.judging.agents).agent;
    assert.deepEqual(
      agentNames.map((name) => [name, judgeOf(name)]),
      [
        ["claude-code", "antigravity"],
        ["antigravity", "claude-code-judge"],
        ["gpt", "antigravity"],
      ],
      profile ?? "default",
    );
  }
});

test("the pilot-c profile runs two representative cfg-c screens once", async () => {
  const { config, scenarios } = await load("pilot-c");
  assert.deepEqual(scenarios.map((s) => s.key).sort(), ["filterable-table@cfg-c", "settings-page@cfg-c"]);
  assert.equal(config.settings.runs, 1);
  assert.equal(config.settings.concurrency, 2);
});

test("every scenario captures all of src and the measure file, so the judge sees every authored file", async () => {
  const { scenarios } = await load();
  for (const s of scenarios) {
    assert.ok(s.artifacts.includes("src/**"), `${s.key} artifacts miss src/**`);
    assert.ok(s.artifacts.includes("axis-measure.json"), `${s.key} artifacts miss axis-measure.json`);
  }
  for (const task of tasks) {
    const file = JSON.parse(fs.readFileSync(path.join(axisDir, "scenarios", `${task}.json`), "utf8"));
    assert.deepEqual(file.artifacts, ["axis-measure.json", "src/**"], task);
  }
});
