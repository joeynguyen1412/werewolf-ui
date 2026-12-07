import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { createClaudeCodeJudge } from "../adapters/claude-code-judge.mjs";

function fakeBase(lines, extra = {}) {
  const seen = [];
  return {
    seen,
    base: () => ({
      async run(input) {
        seen.push(input);
        return { transcript: [], result: lines.result ?? null, rawOutput: lines.raw, metadata: { exitCode: 0, ...extra } };
      },
    }),
  };
}

test("the judge wrapper keeps the reply, logs the raw stream and asks the base adapter for it", async () => {
  const logDir = fs.mkdtempSync(path.join(os.tmpdir(), "judge-raw-"));
  const raw = [JSON.stringify({ type: "assistant" }), JSON.stringify({ type: "result", subtype: "success", is_error: false, result: '{"grades":[]}' })];
  const { base, seen } = fakeBase({ result: '{"grades":[]}', raw });
  const judge = createClaudeCodeJudge({ base, logDir });
  const out = await judge.run({ prompt: "p", homeDirectory: "/tmp/judge-home-fixture" });
  assert.equal(out.result, '{"grades":[]}');
  assert.equal(out.metadata.error, undefined);
  assert.equal(seen[0].captureRawOutput, true);
  const files = fs.readdirSync(logDir).sort();
  assert.deepEqual(files.map((f) => f.split(".").slice(1).join(".")), ["meta.json", "ndjson", "reply.txt"]);
  assert.equal(fs.readFileSync(path.join(logDir, files.find((f) => f.endsWith(".reply.txt"))), "utf8"), '{"grades":[]}');
});

test("the judge spawns without the agent model overrides, and the shell env is left as it was", async () => {
  const logDir = fs.mkdtempSync(path.join(os.tmpdir(), "judge-raw-"));
  const raw = [JSON.stringify({ type: "result", subtype: "success", is_error: false, result: "ok" })];
  const { base, seen } = fakeBase({ result: "ok", raw });
  const shellEnv = {
    PATH: "/usr/bin",
    ANTHROPIC_API_KEY: "placeholder",
    ANTHROPIC_MODEL: "x-model",
    ANTHROPIC_DEFAULT_OPUS_MODEL: "x-opus",
    ANTHROPIC_DEFAULT_SONNET_MODEL: "x-sonnet",
    ANTHROPIC_DEFAULT_HAIKU_MODEL: "x-haiku",
  };
  const before = { ...shellEnv };
  const homeDirectory = "/tmp/judge-home-fixture";
  await createClaudeCodeJudge({ base, logDir, readEnv: () => shellEnv }).run({ prompt: "p", homeDirectory });
  const env = seen[0].env;
  for (const key of ["ANTHROPIC_MODEL", "ANTHROPIC_DEFAULT_OPUS_MODEL", "ANTHROPIC_DEFAULT_SONNET_MODEL", "ANTHROPIC_DEFAULT_HAIKU_MODEL"]) {
    assert.equal(Object.hasOwn(env, key), false, `${key} must not reach the judge`);
  }
  assert.equal(env.PATH, "/usr/bin");
  assert.equal(env.ANTHROPIC_API_KEY, "placeholder");
  assert.equal(env.CLAUDE_CONFIG_DIR, path.join(homeDirectory, ".claude"), "the judge must not read the user's Claude settings");
  assert.deepEqual(shellEnv, before);
});

test("an error result from the judge CLI becomes a failed run with the CLI's reason", async () => {
  const logDir = fs.mkdtempSync(path.join(os.tmpdir(), "judge-raw-"));
  const raw = [JSON.stringify({ type: "result", subtype: "error_max_turns", is_error: true, errors: ["Reached maximum number of turns (5)"] })];
  const { base } = fakeBase({ result: "Reached maximum number of turns (5)", raw });
  const out = await createClaudeCodeJudge({ base, logDir }).run({ prompt: "p", homeDirectory: "/tmp/judge-home-fixture" });
  assert.equal(out.result, null);
  assert.match(out.metadata.error, /error_max_turns: Reached maximum number of turns/);
});
