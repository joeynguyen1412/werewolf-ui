// AXIS adapter for the Grok Build CLI (`grok`), headless mode.
//
// Documented behaviour used here (https://docs.grok.com/build/cli/headless-scripting,
// https://github.com/xai-org/grok-build, docs/user-guide/14-headless-mode.md):
//   grok --no-auto-update -p "<prompt>" --output-format streaming-json --always-approve
// streaming-json prints NDJSON events with a `type`: text, thought, tool_call,
// tool_call_update, usage, plan, available_commands, end, error. `end` is always
// last and carries stopReason, sessionId, usage, total_cost_usd when reported.
//
// Auth (https://github.com/xai-org/grok-build, docs/user-guide/02-authentication.md):
// XAI_API_KEY, or the session saved by `grok login` in ~/.grok/auth.json. AXIS
// gives every run its own HOME, so this adapter points GROK_HOME at the per-run
// home and, when XAI_API_KEY is not set, copies auth.json into it.
//
// Config the run uses, all inside GROK_HOME (never the real ~/.grok):
//   config.toml        [mcp_servers.<name>] blocks
//   skills/<name>/     skills
import * as fs from "node:fs";
import * as path from "node:path";
import { createAgentAdapter } from "@netlify/axis";
import {
  copyFromRealHome,
  copySkills,
  flagArgs,
  hasRealHomeFile,
  mcpServersToml,
  outputText,
} from "./shared.mjs";

/** Translate AXIS MCP server config into Grok's config.toml `[mcp_servers.<name>]` tables. */
export const toGrokMcpToml = (servers, workspace) => mcpServersToml(servers, workspace, { agent: "Grok", headersKey: "headers" });

export function handleEvent(event, ctx) {
  const now = () => new Date().toISOString();
  const { state, transcript } = ctx;
  const flushText = () => {
    const text = state.text.trim();
    state.text = "";
    if (text) {
      transcript.push({ type: "assistant", timestamp: now(), content: { content: text } });
      state.lastText = text;
    }
  };

  switch (event.type) {
    case "text":
      if (typeof event.data === "string") {
        state.text += event.data;
        ctx.feedAssistantText(event.data);
      }
      return;
    case "thought":
      if (typeof event.data === "string") ctx.feedAssistantText(event.data);
      return;
    case "tool_call":
      flushText();
      transcript.push({
        type: "tool_use",
        timestamp: now(),
        content: {
          tool_name: event.toolName ?? event.title ?? "tool",
          tool_id: event.toolCallId,
          parameters: event.rawInput ?? {},
          ...(event.kind ? { kind: event.kind } : {}),
        },
      });
      state.tools.set(event.toolCallId, event.toolName ?? event.title ?? "tool");
      return;
    case "tool_call_update":
      if (event.status === "completed" || event.status === "failed") {
        const output = outputText(event.rawOutput ?? event.content);
        transcript.push({
          type: "tool_result",
          timestamp: now(),
          content: {
            tool_id: event.toolCallId,
            tool_name: state.tools.get(event.toolCallId),
            output: event.status === "failed" ? `FAILED: ${output}` : output,
          },
        });
        ctx.feedAssistantText(output);
      }
      return;
    case "end":
      flushText();
      state.end = event;
      return;
    case "error":
      flushText();
      state.error = event;
      transcript.push({ type: "error", timestamp: now(), content: { message: event.message ?? "Grok reported an error" } });
      return;
    default:
      return;
  }
}

export function buildResult(ctx) {
  const { end, error, lastText } = ctx.state;
  const usage = end?.usage;
  const failed = Boolean(error) || (end && end.stopReason && !["end_turn"].includes(end.stopReason));
  return {
    result: failed && !lastText ? null : (lastText ?? null),
    metadata: {
      ...(end?.sessionId ? { sessionId: end.sessionId } : {}),
      ...(typeof end?.total_cost_usd === "number" ? { totalCostUsd: end.total_cost_usd } : {}),
      ...(usage
        ? {
            // `input_tokens` is uncached only; cache hits are reported separately.
            tokenUsage: {
              input: usage.input_tokens ?? 0,
              output: usage.output_tokens ?? 0,
              cacheReadInput: usage.cache_read_input_tokens,
            },
          }
        : {}),
      ...(error
        ? { error: error.message ?? "Grok reported an error" }
        : end && failed
          ? { error: `Grok stopped with stopReason ${end.stopReason}` }
          : ctx.exitCode !== 0
            ? { error: ctx.stderr.trim().slice(-500) || `grok exited with code ${ctx.exitCode}` }
            : {}),
    },
  };
}

export default createAgentAdapter({
  name: "grok",
  requiredEnv: () => ["XAI_API_KEY"],
  hasLocalSession: () => hasRealHomeFile(path.join(".grok", "auth.json")),
  resolveCommand: () => ({ command: process.env.GROK_BIN || "grok", prefixArgs: [] }),
  isolationEnv: ({ home }) => ({
    GROK_HOME: path.join(home, ".grok"),
    GROK_TELEMETRY_ENABLED: "false",
  }),
  prepare: (ctx) => {
    const grokHome = ctx.env?.GROK_HOME ?? path.join(ctx.homeDirectory, ".grok");
    fs.mkdirSync(grokHome, { recursive: true });
    if (!ctx.env?.XAI_API_KEY) copyFromRealHome(path.join(".grok", "auth.json"), grokHome);
    const servers = ctx.input.mcpServers;
    if (servers && Object.keys(servers).length > 0) {
      fs.writeFileSync(path.join(grokHome, "config.toml"), toGrokMcpToml(servers, ctx.workingDirectory));
    }
    copySkills(path.join(grokHome, "skills"), ctx.input.resolvedSkills);
  },
  buildArgs: (input) => {
    const args = ["--no-auto-update", "-p", input.prompt, "--output-format", "streaming-json", "--always-approve"];
    if (input.config.model) args.push("--model", input.config.model);
    args.push(...flagArgs(input.config.flags, ["always-approve", "output-format"]));
    return args;
  },
  initialState: () => ({ text: "", lastText: null, tools: new Map(), end: null, error: null }),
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
