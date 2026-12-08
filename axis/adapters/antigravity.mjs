// AXIS adapter for the Antigravity CLI (`agy`), headless mode.
//
// Documented behaviour used here (https://antigravity.google/docs/cli/headless.md):
//   agy -p "<prompt>" --output-format stream-json --dangerously-skip-permissions --print-timeout <t>
// stream-json prints NDJSON: one `init` event, `step_update` events (tool calls
// carry `tool_info`, answers carry `text_delta`) and a final `result` event that
// has the same shape as the `json` envelope (status, response, error,
// duration_seconds, num_turns, usage). It is used instead of `--output-format
// json` so AXIS gets the tool calls it needs for the Environment and Agent scores.
//
// Auth, two modes chosen by AGY_AUTH in the environment that runs `npx axis`:
//   key (default): settings.json {"modelProvider":"gemini"} plus GEMINI_API_KEY
//     (https://antigravity.google/docs/cli/install/).
//   account (AGY_AUTH=account): the signed-in agy session, a macOS login keychain
//     item. Security.framework resolves the login keychain under $HOME, so the
//     per-run HOME gets a Library/Keychains link to the real folder. No provider
//     setting, and GEMINI_API_KEY is neither required nor passed to agy.
//
// Config the run uses, all inside the per-run HOME (never the real one):
//   ~/.gemini/antigravity-cli/settings.json   provider setting (key mode)
//   ~/Library/Keychains                       link to the real folder (account mode)
//   ~/.zshenv                                 puts the node and npm running AXIS on PATH
//   ~/.gemini/config/mcp_config.json          MCP servers (global scope)
//   ~/.gemini/config/skills/<name>/SKILL.md   skills (global scope)
import * as fs from "node:fs";
import * as path from "node:path";
import { createAgentAdapter } from "@netlify/axis";
import { copySkills, flagArgs, outputText, realHome, resolveRelativeToWorkspace } from "./shared.mjs";

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;
const SAFETY_MARGIN_MS = 30 * 1000;
const LOGIN_KEYCHAIN = path.join("Library", "Keychains");
const accountAuth = () => process.env.AGY_AUTH === "account";

export function linkLoginKeychain(home, sourceHome = realHome()) {
  const target = path.join(sourceHome, LOGIN_KEYCHAIN);
  if (!fs.existsSync(target)) {
    throw new Error(
      `AGY_AUTH=account needs the macOS login keychain folder ${target}, which does not exist. Sign in once with \`agy\` on this Mac, or unset AGY_AUTH to use GEMINI_API_KEY.`,
    );
  }
  const dest = path.join(home, LOGIN_KEYCHAIN);
  let existing = null;
  try {
    existing = fs.lstatSync(dest);
  } catch {}
  if (existing?.isSymbolicLink() && fs.readlinkSync(dest) === target) return;
  if (existing) throw new Error(`${dest} already exists and is not a link to ${target}.`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.symlinkSync(target, dest);
}

function isRunnable(file) {
  try {
    if (!fs.statSync(file).isFile()) return false;
    fs.accessSync(file, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export function toolchainDirs(execPath = process.execPath, searchPath = process.env.PATH ?? "") {
  const npmDir = searchPath.split(path.delimiter).find((dir) => path.isAbsolute(dir) && isRunnable(path.join(dir, "npm")));
  return [...new Set([path.dirname(execPath), ...(npmDir ? [npmDir] : [])])];
}

const shellQuote = (value) => `'${value.replaceAll("'", `'\\''`)}'`;

export function zshenvForToolchain(dirs) {
  return `export PATH=${[...dirs.map(shellQuote), '"$PATH"'].join(":")}\n`;
}

/** `--print-timeout` value that ends the run slightly before AXIS would kill it. */
export function printTimeout(timeoutMs) {
  const ms = Math.max(60 * 1000, (timeoutMs ?? DEFAULT_TIMEOUT_MS) - SAFETY_MARGIN_MS);
  return `${Math.floor(ms / 1000)}s`;
}

/** Translate AXIS MCP server config into agy's mcp_config.json format. */
export function toAgyMcpConfig(servers, workspace) {
  const mcpServers = {};
  for (const [name, server] of Object.entries(servers ?? {})) {
    if (server.type === "http") {
      mcpServers[name] = { serverUrl: server.url, ...(server.headers ? { headers: server.headers } : {}) };
    } else {
      mcpServers[name] = {
        command: resolveRelativeToWorkspace(server.command, workspace),
        ...(server.args ? { args: server.args.map((a) => resolveRelativeToWorkspace(a, workspace)) } : {}),
        ...(server.env ? { env: server.env } : {}),
      };
    }
  }
  return { mcpServers };
}

export function handleEvent(event, ctx) {
  const now = () => new Date().toISOString();
  const { state, transcript } = ctx;
  if (event.event === "init") {
    transcript.push({ type: "system", timestamp: now(), content: { event: "init", ...event.init } });
    return;
  }
  if (event.event === "result") {
    state.result = event.result;
    return;
  }
  if (event.event !== "step_update" || !event.step_update) return;
  const step = event.step_update;
  const key = step.step_index;

  if (step.step_type === "agent_response") {
    if (typeof step.text_delta === "string") {
      state.text.set(key, (state.text.get(key) ?? "") + step.text_delta);
      ctx.feedAssistantText(step.text_delta);
    }
    if (step.state === "DONE") {
      const text = (state.text.get(key) ?? "").trim();
      state.text.delete(key);
      if (text) {
        transcript.push({ type: "assistant", timestamp: now(), content: { content: text } });
        state.lastText = text;
      }
    }
    return;
  }

  if (step.step_type === "tool" && step.state === "DONE" && step.tool_info) {
    const info = step.tool_info;
    const toolId = `${step.conversation_id ?? "agy"}:${key}`;
    transcript.push({
      type: "tool_use",
      timestamp: now(),
      content: { tool_name: info.name ?? step.tool_name, tool_id: toolId, parameters: info.parameters ?? {} },
    });
    const failed = info.error && typeof info.error === "object";
    transcript.push({
      type: "tool_result",
      timestamp: now(),
      content: {
        tool_id: toolId,
        tool_name: info.name ?? step.tool_name,
        output: failed ? `ERROR ${info.error.type ?? ""}: ${info.error.message ?? ""}`.trim() : outputText(info.output),
      },
    });
    if (typeof info.output === "string") ctx.feedAssistantText(info.output);
  }
}

export function buildResult(ctx) {
  const r = ctx.state.result;
  if (!r) {
    return {
      result: ctx.state.lastText ?? null,
      metadata: ctx.exitCode === 0 ? {} : { error: ctx.stderr.trim().slice(-500) || `agy exited with code ${ctx.exitCode}` },
    };
  }
  const usage = r.usage;
  const cacheRead = usage?.cache_read_tokens ?? 0;
  const ok = r.status === "SUCCESS";
  return {
    result: ok ? (r.response ?? "").trim() || null : null,
    metadata: {
      ...(typeof r.duration_seconds === "number" ? { durationMs: Math.round(r.duration_seconds * 1000) } : {}),
      ...(r.conversation_id ? { sessionId: r.conversation_id } : {}),
      ...(usage
        ? {
            // agy counts cached tokens inside input_tokens (total = input + output).
            tokenUsage: {
              input: Math.max(0, (usage.input_tokens ?? 0) - cacheRead),
              output: usage.output_tokens ?? 0,
              cacheReadInput: cacheRead,
            },
          }
        : {}),
      ...(ok ? {} : { error: r.error || `agy finished with status ${r.status}` }),
    },
  };
}

export default createAgentAdapter({
  name: "antigravity",
  requiredEnv: () => (accountAuth() ? [] : ["GEMINI_API_KEY"]),
  resolveCommand: () => ({ command: process.env.AGY_BIN || "agy", prefixArgs: [] }),
  prepare: (ctx) => {
    const home = ctx.homeDirectory;
    const cliDir = path.join(home, ".gemini", "antigravity-cli");
    const configDir = path.join(home, ".gemini", "config");
    fs.mkdirSync(cliDir, { recursive: true });
    fs.mkdirSync(configDir, { recursive: true });
    if (accountAuth()) {
      linkLoginKeychain(home);
      if (ctx.env) delete ctx.env.GEMINI_API_KEY;
    } else {
      fs.writeFileSync(path.join(cliDir, "settings.json"), JSON.stringify({ modelProvider: "gemini" }, null, 2) + "\n");
    }
    const servers = ctx.input.mcpServers;
    if (servers && Object.keys(servers).length > 0) {
      const mcp = toAgyMcpConfig(servers, ctx.workingDirectory);
      fs.writeFileSync(path.join(configDir, "mcp_config.json"), JSON.stringify(mcp, null, 2) + "\n");
    }
    copySkills(path.join(configDir, "skills"), ctx.input.resolvedSkills);
    fs.writeFileSync(path.join(home, ".zshenv"), zshenvForToolchain(toolchainDirs()));
    if (ctx.env) delete ctx.env.ZDOTDIR;
  },
  buildArgs: (input) => {
    const args = [
      "-p",
      input.prompt,
      "--output-format",
      "stream-json",
      "--dangerously-skip-permissions",
      "--print-timeout",
      printTimeout(input.timeoutMs),
    ];
    if (input.config.model) args.push("--model", input.config.model);
    args.push(...flagArgs(input.config.flags));
    return args;
  },
  initialState: () => ({ result: null, text: new Map(), lastText: null }),
  streamConfig: {
    mode: "lines",
    onLine: (line, ctx) => {
      let event;
      try {
        event = JSON.parse(line);
      } catch {
        return;
      }
      handleEvent(event, ctx);
    },
  },
  getResult: buildResult,
});
