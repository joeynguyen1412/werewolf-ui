// beforeAll hook. Stages, once per `axis run`, everything the per-run scripts share:
//   .axis/stage/cli     the pinned werewolf-ui CLI (used by the lint measurement in every config)
//   .axis/stage/skills  the design skill exactly as `werewolf-ui init` installs it for that version (config C)
// Staging the skill from the published package keeps config C aligned with the CLI and MCP
// versions it runs with, and leaves the repo's evals/ folder out of the agents' reach.
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { axisDir, fail, note, npm, run, stageDir, stagedCli, stagedSkill, WEREWOLF_UI_VERSION, werewolfInstallSpec } from "./lib.mjs";

const { spec, isTarball } = werewolfInstallSpec();
const cliDir = path.join(stageDir, "cli");
fs.mkdirSync(cliDir, { recursive: true });
fs.writeFileSync(path.join(cliDir, "package.json"), JSON.stringify({ name: "axis-stage-cli", private: true }) + "\n");

const needsInstall = isTarball || !fs.existsSync(stagedCli) || !fs.readFileSync(path.join(cliDir, "node_modules", "werewolf-ui", "package.json"), "utf8").includes(`"${WEREWOLF_UI_VERSION}"`);
if (needsInstall) {
  const install = npm(["install", "--save-exact", spec], { cwd: cliDir });
  if (!install.ok) fail(`Could not install ${spec}:\n${install.stderr || install.error}`);
}

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "axis-skill-"));
try {
  fs.cpSync(path.join(axisDir, "starter"), scratch, { recursive: true, filter: (src) => !src.endsWith("node_modules") });
  const init = run(process.execPath, [stagedCli, "init", "--cwd", scratch, "--agent", "other", "--yes"], { cwd: scratch });
  if (!init.ok) fail(`werewolf-ui init failed while staging the skill:\n${init.stderr || init.stdout}`);
  const skill = path.join(scratch, ".agents", "skills", "werewolf-design");
  if (!fs.existsSync(path.join(skill, "SKILL.md"))) fail("init did not install .agents/skills/werewolf-design/SKILL.md");
  fs.rmSync(stagedSkill, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(stagedSkill), { recursive: true });
  fs.cpSync(skill, stagedSkill, { recursive: true });
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
note(`AXIS stage: ${spec} CLI and design skill staged in ${stageDir}`);
