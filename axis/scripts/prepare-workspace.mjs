// Scenario `setup` hook. Builds the agent's workspace (the current directory) for one config:
//   a  plain Tailwind app, no Werewolf UI
//   b  the same app with Werewolf UI set up (tokens, CSS, CLI installed); no skill, no MCP, no agent rules
//   c  same files as b; the skill and the MCP server reach the agent through AXIS (see axis.config.json)
//   d  c plus playwright-core, the browser library the MCP tool operate_page loads from the app (settings-page only)
// Usage: node prepare-workspace.mjs <a|b|c|d>
import * as fs from "node:fs";
import * as path from "node:path";
import { PLAYWRIGHT_CORE_VERSION, axisDir, fail, note, npm, run, werewolfInstallSpec } from "./lib.mjs";

const config = process.argv[2];
if (!["a", "b", "c", "d"].includes(config)) fail("Usage: prepare-workspace.mjs <a|b|c|d>");
const workspace = process.cwd();

fs.cpSync(path.join(axisDir, "starter"), workspace, { recursive: true, filter: (src) => !src.endsWith("node_modules") });

const install = npm(["ci"], { cwd: workspace });
if (!install.ok) fail(`npm ci failed:\n${install.stderr || install.error}`);

if (config !== "a") {
  const { spec } = werewolfInstallSpec();
  const add = npm(["install", "--save-dev", "--save-exact", spec], { cwd: workspace });
  if (!add.ok) fail(`Installing ${spec} failed:\n${add.stderr || add.error}`);
  const cli = path.join(workspace, "node_modules", "werewolf-ui", "dist", "cli.mjs");
  const init = run(process.execPath, [cli, "init", "--agent", "other", "--package-manager", "npm", "--yes"], { cwd: workspace });
  if (!init.ok) fail(`werewolf-ui init failed:\n${init.stderr || init.stdout}`);
  // init also writes AGENTS.md and the design skill. Configs b and c differ exactly there, so take them
  // out; config c gets the skill back through AXIS, the same way for all three agents.
  fs.rmSync(path.join(workspace, "AGENTS.md"), { force: true });
  fs.rmSync(path.join(workspace, ".agents"), { recursive: true, force: true });
}

if (config === "d") {
  // operate_page finds the library in the app and starts the Chrome installed on the machine (or CHROME_PATH).
  const browser = npm(["install", "--save-dev", "--save-exact", `playwright-core@${PLAYWRIGHT_CORE_VERSION}`], { cwd: workspace });
  if (!browser.ok) fail(`Installing playwright-core failed:\n${browser.stderr || browser.error}`);
}

fs.writeFileSync(path.join(workspace, ".gitignore"), "node_modules\ndist\n");
const git = (...args) => run("git", ["-c", "user.name=axis", "-c", "user.email=axis@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: workspace });
for (const step of [["init", "-q"], ["add", "-A"], ["commit", "-q", "-m", "baseline"]]) {
  const result = git(...step);
  if (!result.ok) fail(`git ${step[0]} failed:\n${result.stderr}`);
}
note(`Workspace ready for config ${config.toUpperCase()}: ${workspace}`);
