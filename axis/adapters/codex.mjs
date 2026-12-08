// AXIS adapter for the OpenAI Codex CLI (`codex`), headless mode, run as the `gpt` agent.
//
// Behaviour used here, from `codex exec --help` (codex-cli 0.174.0):
//   codex exec --json --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check --model <id>
// with the prompt on stdin. `--json` prints JSONL events with a `type`:
// thread.started, turn.started, turn.completed (usage), turn.failed (error),
// item.started, item.updated, item.completed (item.type agent_message,
// reasoning, command_execution, file_change, mcp_tool_call, web_search,
// todo_list, error) and error.
//
// Auth: the ChatGPT account login that `codex login` saves in ~/.codex/auth.json.
// AXIS gives every run its own HOME, so this adapter points CODEX_HOME at the
// per-run home and copies auth.json into it. CODEX_API_KEY is not in the
// config's env list, so a key in the shell never reaches the run.
//
// Config the run uses, all inside CODEX_HOME (never the real ~/.codex):
//   config.toml        [mcp_servers.<name>] blocks
//   skills/<name>/     skills
// plus ~/.zshenv in the run's HOME, which puts the node and npm running AXIS on PATH.
import * as fs from "node:fs";
import * as path from "node:path";
import { createAgentAdapter } from "@netlify/axis";
import { toolchainDirs, zshenvForToolchain } from "./antigravity.mjs";
import { copyFromRealHome, copySkills, flagArgs, hasRealHomeFile, mcpServersToml, outputText } from "./shared.mjs";

const AUTH_FILE = path.join(".codex", "auth.json");
const FIXED_ARGS = ["exec", "--json", "--dangerously-bypass-approvals-and-sandbox", "--skip-git-repo-check"];

/** Translate AXIS MCP server config into Codex's config.toml `[mcp_servers.<name>]` tables. */
export const toCodexMcpToml = (servers, workspace) => mcpServersToml(servers, workspace, { agent: "Codex", headersKey: "http_headers" });

function toolName(item) {
  switch (item.type) {
    case "mcp_tool_call":
      return `${item.server}.${item.tool}`;
    default:
      return item.type;
  }
}

function toolParameters(item) {
  switch (item.type) {
    case "command_execution":
      return { command: item.command };
    case "file_change":
      return { changes: item.changes ?? [] };
    case "mcp_tool_call":
      return item.arguments ?? {};
    case "web_search":
      return { query: item.query };
    default:
      return {};
  }
}

function toolOutput(item) {
  switch (item.type) {
    case "command_execution":
      return outputText(item.aggregated_output);
    case "file_change":
      return (item.changes ?? []).map((change) => `${change.kind} ${change.path}`).join("\n");
    case "mcp_tool_call":
      return outputText(item.error ?? item.result);
    default:
      return outputText(item.query ?? "");
  }
}

const isFailedItem = (item) =>
  item.status === "failed" || item.status === "declined" || (typeof item.exit_code === "number" && item.exit_code !== 0) || Boolean(item.error);

const TOOL_ITEMS = new Set(["command_execution", "file_change", "mcp_tool_call", "web_search"]);

export function handleEvent(event, ctx) {
  const now = () => new Date().toISOString();
  const { state, transcript } = ctx;
  const pushToolUse = (item) => {
    if (state.started.has(item.id)) return;
    state.started.add(item.id);
    transcript.push({ type: "tool_use", timestamp: now(), content: { tool_name: toolName(item), tool_id: item.id, parameters: toolParameters(item) } });
    if (item.command) ctx.feedAssistantText(item.command);
  };

  switch (event.type) {
    case "thread.started":
      state.threadId = event.thread_id ?? null;
      return;
    case "turn.completed": {
      state.completed = true;
      const usage = event.usage ?? {};
      state.usage.input += usage.input_tokens ?? 0;
      state.usage.cached += usage.cached_input_tokens ?? 0;
      state.usage.output += usage.output_tokens ?? 0;
      state.usage.seen = true;
      return;
    }
    case "turn.failed":
      state.failure = event.error?.message ?? "Codex reported a failed turn";
      transcript.push({ type: "error", timestamp: now(), content: { message: state.failure } });
      return;
    case "error":
      // Also printed for each reconnect attempt, so only turn.failed marks the transcript.
      state.lastError = event.message ?? "Codex reported an error";
      return;
    case "item.started": {
      const item = event.item;
      if (item && TOOL_ITEMS.has(item.type)) pushToolUse(item);
      return;
    }
    case "item.completed": {
      const item = event.item;
      if (!item) return;
      if (item.type === "agent_message") {
        const text = (item.text ?? "").trim();
        if (text) {
          transcript.push({ type: "assistant", timestamp: now(), content: { content: text } });
          state.lastText = text;
          ctx.feedAssistantText(text);
        }
        return;
      }
      if (item.type === "reasoning") {
        if (typeof item.text === "string") ctx.feedAssistantText(item.text);
        return;
      }
      if (!TOOL_ITEMS.has(item.type)) return;
      pushToolUse(item);
      const output = toolOutput(item);
      transcript.push({
        type: "tool_result",
        timestamp: now(),
        content: { tool_id: item.id, tool_name: toolName(item), output: isFailedItem(item) ? `FAILED: ${output}` : output },
      });
      ctx.feedAssistantText(output);
      return;
    }
    default:
      return;
  }
}

export function buildResult(ctx) {
  const { threadId, completed, failure, lastError, lastText, usage } = ctx.state;
  const failed = Boolean(failure) || !completed;
  const error = failure
    ? failure
    : !completed
      ? lastError ?? (ctx.stderr.trim().slice(-500) || `codex exited with code ${ctx.exitCode} before the turn completed`)
      : ctx.exitCode !== 0
        ? ctx.stderr.trim().slice(-500) || `codex exited with code ${ctx.exitCode}`
        : null;
  return {
    result: failed && !lastText ? null : (lastText ?? null),
    metadata: {
      ...(threadId ? { sessionId: threadId } : {}),
      ...(usage.seen
        ? {
            // Codex counts cached tokens inside input_tokens; AXIS adds input and cacheReadInput, so input is the uncached part.
            tokenUsage: { input: Math.max(0, usage.input - usage.cached), output: usage.output, cacheReadInput: usage.cached },
          }
        : {}),
      ...(error ? { error } : {}),
    },
  };
}

export default createAgentAdapter({
  name: "gpt",
  promptVia: "stdin",
  requiredEnv: () => ["CODEX_API_KEY"],
  hasLocalSession: () => hasRealHomeFile(AUTH_FILE),
  resolveCommand: () => ({ command: process.env.CODEX_BIN || "codex", prefixArgs: [] }),
  isolationEnv: ({ home }) => ({ CODEX_HOME: path.join(home, ".codex") }),
  prepare: (ctx) => {
    const codexHome = ctx.env?.CODEX_HOME ?? path.join(ctx.homeDirectory, ".codex");
    fs.mkdirSync(codexHome, { recursive: true });
    if (!ctx.env?.CODEX_API_KEY) copyFromRealHome(AUTH_FILE, codexHome);
    const servers = ctx.input.mcpServers;
    if (servers && Object.keys(servers).length > 0) {
      fs.writeFileSync(path.join(codexHome, "config.toml"), toCodexMcpToml(servers, ctx.workingDirectory));
    }
    copySkills(path.join(codexHome, "skills"), ctx.input.resolvedSkills);
    fs.writeFileSync(path.join(ctx.homeDirectory, ".zshenv"), zshenvForToolchain(toolchainDirs()));
    if (ctx.env) delete ctx.env.ZDOTDIR;
  },
  buildArgs: (input) => {
    const args = [...FIXED_ARGS];
    if (input.config.model) args.push("--model", input.config.model);
    args.push(...flagArgs(input.config.flags, ["json", "model", "dangerously-bypass-approvals-and-sandbox", "skip-git-repo-check"]));
    return args;
  },
  initialState: () => ({
    threadId: null,
    completed: false,
    failure: null,
    lastError: null,
    lastText: null,
    started: new Set(),
    usage: { input: 0, cached: 0, output: 0, seen: false },
  }),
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
