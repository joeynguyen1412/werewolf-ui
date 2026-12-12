import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

/** The published werewolf-ui the benchmark measures. Bump it when a new beta is published; stage.mjs reinstalls the staged CLI when its version differs. */
export const WEREWOLF_UI_VERSION = "0.1.0-beta.9";

/** The browser library config D installs for operate_page: the repo's pinned Playwright version (a test checks they match). */
export const PLAYWRIGHT_CORE_VERSION = "1.64.0";

/** Resolve the package spec to install: local tarball via WEREWOLF_UI_TARBALL, or the pinned npm version. */
export function werewolfInstallSpec() {
  const raw = process.env.WEREWOLF_UI_TARBALL?.trim();
  if (!raw) return { spec: `werewolf-ui@${WEREWOLF_UI_VERSION}`, isTarball: false };
  const resolved = path.resolve(raw);
  if (!fs.existsSync(resolved)) fail(`WEREWOLF_UI_TARBALL does not exist: ${resolved}`);
  return { spec: resolved, isTarball: true };
}

export const axisDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const stageDir = path.join(axisDir, ".axis", "stage");
export const npmCache = path.join(axisDir, ".axis", "npm-cache");
export const stagedCli = path.join(stageDir, "cli", "node_modules", "werewolf-ui", "dist", "cli.mjs");
export const stagedSkill = path.join(stageDir, "skills", "werewolf-design");

/** Run a command without a shell; never throws. */
export function run(command, args, { cwd, timeoutMs = 150_000, env } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, npm_config_update_notifier: "false", npm_config_fund: "false", npm_config_audit: "false", ...env },
  });
  return {
    ok: result.status === 0,
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    error: result.error ? String(result.error.message ?? result.error) : null,
  };
}

/** `npm` with the shared cache so parallel runs do not download the same packages again. */
export function npm(args, opts) {
  return run("npm", [...args, "--cache", npmCache, "--prefer-offline", "--no-audit", "--no-fund"], opts);
}

/** Append markdown to the AXIS_OUTPUT sink (shown in the CLI log and stored in the report). */
export function note(markdown) {
  const sink = process.env.AXIS_OUTPUT;
  if (sink) fs.appendFileSync(sink, markdown.endsWith("\n") ? markdown : `${markdown}\n`);
  else process.stdout.write(markdown.endsWith("\n") ? markdown : `${markdown}\n`);
}

export function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}
