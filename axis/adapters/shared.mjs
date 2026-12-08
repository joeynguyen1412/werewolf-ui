// Small helpers shared by the custom adapters. AXIS does not export its own
// skill and MCP writers, so these are minimal copies of what the adapters need.
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

export function copySkills(destRoot, skills) {
  for (const skill of skills ?? []) {
    const target = path.join(destRoot, skill.name);
    fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.cpSync(skill.path, target, { recursive: true });
  }
}

/**
 * MCP servers in the config may use a relative path in `args` or `command`
 * ("./node_modules/..."). Resolve those against the agent workspace so the
 * server starts correctly whatever working directory the agent CLI uses.
 */
export function resolveRelativeToWorkspace(value, workspace) {
  if (typeof value !== "string") return value;
  return value.startsWith("./") || value.startsWith("../") ? path.resolve(workspace, value) : value;
}

/** Real (not isolated) HOME of the person running AXIS. */
export function realHome() {
  return os.homedir();
}

export function copyFromRealHome(relPath, destDir) {
  const src = path.join(realHome(), relPath);
  try {
    const stat = fs.statSync(src);
    if (!stat.isFile() || stat.size === 0) return false;
  } catch {
    return false;
  }
  fs.mkdirSync(destDir, { recursive: true });
  const dest = path.join(destDir, path.basename(relPath));
  fs.copyFileSync(src, dest);
  fs.chmodSync(dest, 0o600);
  return true;
}

export function hasRealHomeFile(relPath) {
  try {
    const stat = fs.statSync(path.join(realHome(), relPath));
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}

/** Pass `flags` from the agent config through as CLI flags (true = bare flag, false = omitted). */
export function flagArgs(flags, skip = []) {
  const args = [];
  for (const [key, value] of Object.entries(flags ?? {})) {
    if (skip.includes(key)) continue;
    if (value === true) args.push(`--${key}`);
    else if (value !== false) args.push(`--${key}`, String(value));
  }
  return args;
}

/** Text of a tool output of unknown shape, as a bounded string. */
export function outputText(value, limit = 20000) {
  if (value === undefined || value === null) return "";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > limit ? `${text.slice(0, limit)}\n[truncated ${text.length - limit} characters]` : text;
}

const tomlString = (value) => JSON.stringify(String(value));
const tomlKey = (key) => (/^[A-Za-z0-9_-]+$/.test(key) ? key : tomlString(key));
const tomlTable = (obj) =>
  `{ ${Object.entries(obj)
    .map(([k, v]) => `${tomlKey(k)} = ${tomlString(v)}`)
    .join(", ")} }`;

/** AXIS MCP server config as config.toml `[mcp_servers.<name>]` tables, the layout Grok and Codex share. */
export function mcpServersToml(servers, workspace, { agent, headersKey }) {
  const blocks = [];
  for (const [name, server] of Object.entries(servers ?? {})) {
    if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new Error(`${agent} MCP server names allow letters, numbers, hyphens and underscores: "${name}"`);
    const lines = [`[mcp_servers.${name}]`];
    if (server.type === "http") {
      lines.push(`url = ${tomlString(server.url)}`);
      if (server.headers) lines.push(`${headersKey} = ${tomlTable(server.headers)}`);
    } else {
      lines.push(`command = ${tomlString(resolveRelativeToWorkspace(server.command, workspace))}`);
      if (server.args) {
        lines.push(`args = [${server.args.map((a) => tomlString(resolveRelativeToWorkspace(a, workspace))).join(", ")}]`);
      }
      if (server.env) lines.push(`env = ${tomlTable(server.env)}`);
    }
    blocks.push(lines.join("\n"));
  }
  return blocks.join("\n\n") + (blocks.length ? "\n" : "");
}
