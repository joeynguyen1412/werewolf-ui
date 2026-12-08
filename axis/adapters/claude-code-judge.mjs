import * as fs from "node:fs";
import * as path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { getAdapter } from "@netlify/axis";

const defaultLogDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".axis", "judge-raw");

const MODEL_OVERRIDE_VARS = ["ANTHROPIC_MODEL", "ANTHROPIC_DEFAULT_OPUS_MODEL", "ANTHROPIC_DEFAULT_SONNET_MODEL", "ANTHROPIC_DEFAULT_HAIKU_MODEL"];

function judgeEnv(source, homeDirectory) {
  const env = { ...source };
  for (const key of MODEL_OVERRIDE_VARS) delete env[key];
  env.CLAUDE_CONFIG_DIR = path.join(homeDirectory, ".claude");
  return env;
}

function parseLine(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

export function createClaudeCodeJudge({
  base = () => getAdapter("claude-code"),
  logDir = defaultLogDir,
  readEnv = () => process.env,
} = {}) {
  return {
    name: "claude-code-judge",
    async run(input) {
      const output = await base().run({ ...input, env: input.env ?? judgeEnv(readEnv(), input.homeDirectory), captureRawOutput: true });
      const lines = output.rawOutput ?? [];
      const final = lines.map(parseLine).filter((m) => m?.type === "result").at(-1);

      fs.mkdirSync(logDir, { recursive: true });
      const stem = path.join(logDir, `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 8)}`);
      fs.writeFileSync(`${stem}.ndjson`, lines.join("\n") + "\n");
      fs.writeFileSync(`${stem}.reply.txt`, output.result ?? "(null)");
      fs.writeFileSync(
        `${stem}.meta.json`,
        JSON.stringify({ metadata: output.metadata, is_error: final?.is_error ?? null, subtype: final?.subtype ?? null }, null, 2) + "\n",
      );

      if (final?.is_error) {
        const detail = (Array.isArray(final.errors) ? final.errors.join("; ") : "") || final.result || final.subtype || "unknown error";
        return {
          ...output,
          result: null,
          metadata: { ...output.metadata, error: `judge CLI reported ${final.subtype ?? "is_error"}: ${String(detail).slice(0, 300)}` },
        };
      }
      return output;
    },
  };
}

export default createClaudeCodeJudge();
