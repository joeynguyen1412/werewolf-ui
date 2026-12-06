// Self-test agent: not a real agent and never calls a model. `axis run --profile selftest --no-score`
// uses it to exercise everything around the agents (config, profiles, setup, skills, teardown,
// artifacts) without keys or spend. It writes a small screen; in configs b and c it adds a
// Werewolf component with the real CLI first.
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

const screen = (withButton) => `${withButton ? 'import { Button } from "@/components/ui/button";\n' : ""}
export default function Selftest() {
  return (
    <main>
      <h1>Self-test screen</h1>
      ${withButton ? "<Button>Save</Button>" : "<button>Save</button>"}
    </main>
  );
}
`;

export default {
  name: "fake",
  async run(input) {
    const workspace = input.workingDirectory;
    const start = new Date();
    const log = [];
    const werewolf = fs.existsSync(path.join(workspace, "werewolf.json"));
    if (werewolf) {
      const cli = path.join(workspace, "node_modules", "werewolf-ui", "dist", "cli.mjs");
      const add = spawnSync(process.execPath, [cli, "add", "button", "--yes", "--package-manager", "npm"], { cwd: workspace, encoding: "utf8" });
      log.push(`add button -> exit ${add.status}`);
    }
    fs.mkdirSync(path.join(workspace, "src", "screens"), { recursive: true });
    fs.writeFileSync(path.join(workspace, "src", "screens", "Selftest.tsx"), screen(werewolf));
    fs.writeFileSync(
      path.join(workspace, "src", "App.tsx"),
      'import Selftest from "./screens/Selftest";\nexport default function App() {\n  return <Selftest />;\n}\n',
    );
    const skills = (input.resolvedSkills ?? []).map((s) => s.name);
    const servers = Object.keys(input.mcpServers ?? {});
    const text = `Self-test agent done. skills=[${skills}] mcp=[${servers}] ${log.join("; ")}`;
    const end = new Date();
    return {
      transcript: [{ type: "assistant", timestamp: end.toISOString(), content: { content: text } }],
      result: text,
      metadata: {
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        durationMs: end.getTime() - start.getTime(),
        exitCode: 0,
      },
    };
  },
};
