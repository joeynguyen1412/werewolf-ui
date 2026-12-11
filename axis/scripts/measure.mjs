// Scenario `teardown` hook. Measures what the agent left in the workspace (the current directory) with
// plain tools, so the report carries numbers next to the LLM judge's verdict. It never fails the run:
// every error becomes a field in axis-measure.json (kept as an artifact) and a note in the report.
// Usage: node measure.mjs <a|b|c|d>
import * as fs from "node:fs";
import * as path from "node:path";
import { note, run, stagedCli } from "./lib.mjs";

const config = process.argv[2];
const workspace = process.cwd();
const tail = (text, n = 1500) => (text.length > n ? `…${text.slice(-n)}` : text).trim();

const owned = new Set();
try {
  const managed = JSON.parse(fs.readFileSync(path.join(workspace, ".werewolf", "managed.json"), "utf8"));
  for (const file of Object.keys(managed.files ?? {})) owned.add(file);
} catch {
  /* no Werewolf files in this workspace */
}
const changed = run("git", ["ls-files", "--modified", "--others", "--exclude-standard", "-z"], { cwd: workspace });
const files = changed.stdout.split("\0").filter(Boolean);
const sourceFile = /\.(tsx?|jsx?|css|html)$/;
const authored = files.filter((f) => f.startsWith("src/") && sourceFile.test(f) && !owned.has(f));
// A file `werewolf-ui add` wrote after the baseline is Werewolf's, not the agent's.
const authoredFiles = authored.map((f) => ({ file: f, text: fs.readFileSync(path.join(workspace, f), "utf8") }));

const count = (re) => authoredFiles.reduce((sum, { text }) => sum + (text.match(re)?.length ?? 0), 0);
const palette = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const colorUtil = "bg|text|border|ring|fill|stroke|from|to|via|divide|outline|decoration|shadow|accent|caret";
const metrics = {
  authoredFiles: authoredFiles.map((f) => f.file),
  authoredLines: authoredFiles.reduce((sum, { text }) => sum + text.split("\n").length, 0),
  // hex, rgb(), hsl(), oklch(), and CSS color keywords used as a value
  hardcodedColors: count(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/g),
  // Tailwind's own palette and the bare white/black utilities; Werewolf clears both
  paletteClasses: count(new RegExp(`\\b(?:${colorUtil})-(?:(?:${palette})-\\d{2,3}|white|black)\\b`, "g")),
  // [13px], [#fff], [3rem] ... inside class names
  arbitraryValues: count(/\b[a-z-]+-\[[^\]\s]*(?:\d(?:px|rem|em|vh|vw|%)|#)[^\]\s]*\]/g),
  inlineStyleAttributes: count(/\bstyle=\{\{/g),
};
const werewolfNames = [...owned].filter((f) => f.startsWith("src/components/ui/")).map((f) => path.basename(f).replace(/\.tsx?$/, ""));
metrics.werewolfComponentsUsed = werewolfNames.filter((name) =>
  authoredFiles.some(({ text }) => new RegExp(`from\\s+["'][^"']*/ui/${name}["']`).test(text)),
);

// Config D asks the agent to mount AgentBridge so operate_page can read the screen.
metrics.agentBridgeMounted = authoredFiles.some(({ text }) => /<AgentBridge\b/.test(text));

const tsc = run("npx", ["--no-install", "tsc", "--noEmit"], { cwd: workspace, timeoutMs: 90_000 });
const build = run("npm", ["run", "build", "--silent"], { cwd: workspace, timeoutMs: 120_000 });
const checks = {
  typecheck: { ok: tsc.ok, errors: (tsc.stdout.match(/error TS\d+/g) ?? []).length, output: tsc.ok ? "" : tail(tsc.stdout + tsc.stderr) },
  build: { ok: build.ok, output: build.ok ? "" : tail(build.stdout + build.stderr) },
};

let lint = { ran: false };
if (fs.existsSync(stagedCli) && authored.length > 0) {
  const result = run(process.execPath, [stagedCli, "lint", "--json", "--cwd", workspace, "src"], { cwd: workspace, timeoutMs: 120_000 });
  try {
    const json = JSON.parse(result.stdout);
    const mine = new Set(authored);
    const remaining = (json.data?.remaining ?? []).filter((d) => mine.has(d.file));
    const byCode = {};
    for (const d of remaining) byCode[d.code] = (byCode[d.code] ?? 0) + 1;
    lint = {
      ran: true,
      errors: remaining.filter((d) => d.severity === "error").length,
      warnings: remaining.filter((d) => d.severity === "warning").length,
      byCode,
    };
  } catch {
    lint = { ran: true, parseError: true, output: tail(result.stdout + result.stderr) };
  }
} else if (!fs.existsSync(stagedCli)) {
  lint = { ran: false, reason: "staged CLI missing (beforeAll did not run)" };
} else {
  lint = { ran: false, reason: "agent wrote no source files" };
}

const measure = { config, metrics, checks, lint };
fs.writeFileSync(path.join(workspace, "axis-measure.json"), JSON.stringify(measure, null, 2) + "\n");

note(
  [
    `### Measured in the workspace (config ${String(config).toUpperCase()})`,
    "",
    `- typecheck: ${checks.typecheck.ok ? "pass" : `FAIL (${checks.typecheck.errors} errors)`}; build: ${checks.build.ok ? "pass" : "FAIL"}`,
    `- agent-written source files: ${metrics.authoredFiles.length} (${metrics.authoredLines} lines)`,
    `- hard-coded colors: ${metrics.hardcodedColors}; palette classes: ${metrics.paletteClasses}; arbitrary values: ${metrics.arbitraryValues}; inline style attributes: ${metrics.inlineStyleAttributes}`,
    `- Werewolf components used: ${metrics.werewolfComponentsUsed.length ? metrics.werewolfComponentsUsed.join(", ") : "none"}`,
    `- Werewolf lint on those files: ${lint.ran && !lint.parseError ? `${lint.errors} errors, ${lint.warnings} warnings` : `not available (${lint.reason ?? "unreadable output"})`}`,
  ].join("\n"),
);
