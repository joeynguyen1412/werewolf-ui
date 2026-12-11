#!/usr/bin/env node
// Post-run full-code review scorer for AXIS reports.
//
// AXIS's built-in Goal Achievement judge only sees a condensed transcript capped at
// 50,000 chars (2,000 chars per entry) and never reads authored `src` artifacts, nor does it
// score design-system / token hygiene. This script reads the complete, untruncated
// authored files saved in `<reportDir>/scenarios/.../artifacts/` and produces two
// parallel scores alongside AXIS's score:
//   1. Deterministic Hygiene Score (0-100): typecheck + build + token/style/lint counts
//   2. Full-Code Review Score (0-100): LLM review of the complete authored source files
//
// Usage:
//   node scripts/review-code.mjs <reportId|latest> [--judge antigravity|claude-code|none] [--model <id>] [--concurrency <n>]
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { parseJsonFromText } from "@netlify/axis/dist/scoring/parse-json.js";
import { axisDir, run } from "./lib.mjs";

export const CODE_REVIEW_CRITERIA = [
  { id: "functional", label: "Functional & state completeness", weight: 0.25 },
  { id: "a11y", label: "Accessibility & semantics", weight: 0.25 },
  { id: "layout", label: "Responsive & layout quality", weight: 0.15 },
  { id: "code_quality", label: "React & TypeScript code quality", weight: 0.20 },
  { id: "design_system", label: "Design-system & token fidelity", weight: 0.15 },
];

const DEFAULT_MODELS = {
  antigravity: "gemini-4-hydrogen-medium",
  "claude-code": "claude-sonnet-5-5",
};

/** Deterministic 0-100 code hygiene score from axis-measure.json (0 LLM tokens). */
export function scoreDeterministicHygiene(measure) {
  if (!measure) return null;
  const typecheckPts = measure.checks?.typecheck?.ok ? 25 : 0;
  const buildPts = measure.checks?.build?.ok ? 25 : 0;
  const m = measure.metrics ?? {};
  const lintErrors = measure.lint?.ran && !measure.lint?.parseError ? (measure.lint.errors ?? 0) : 0;
  const penalty =
    (m.hardcodedColors ?? 0) * 3 +
    (m.inlineStyleAttributes ?? 0) * 3 +
    (m.paletteClasses ?? 0) * 1 +
    (m.arbitraryValues ?? 0) * 1 +
    lintErrors * 2;
  const stylePts = Math.max(0, 50 - penalty);
  return {
    total: typecheckPts + buildPts + stylePts,
    breakdown: { typecheck: typecheckPts, build: buildPts, style: stylePts, penalty },
  };
}

/** Resolve <reportId|latest> to an absolute directory under axis/.axis/reports. */
export function resolveReportDir(idOrLatest, reportsRoot = path.join(axisDir, ".axis", "reports")) {
  if (!idOrLatest || idOrLatest === "latest") {
    const entries = fs.existsSync(reportsRoot)
      ? fs.readdirSync(reportsRoot, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()
      : [];
    if (!entries.length) throw new Error(`No AXIS reports found in ${reportsRoot}`);
    return path.join(reportsRoot, entries.at(-1));
  }
  const direct = path.isAbsolute(idOrLatest) ? idOrLatest : path.join(reportsRoot, idOrLatest);
  if (!fs.existsSync(direct)) throw new Error(`AXIS report not found: ${direct}`);
  return direct;
}

function readJsonSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function collectAuthoredFiles(artifactsDir, measure) {
  const candidates = new Set(measure?.metrics?.authoredFiles ?? []);
  if (candidates.size === 0) {
    const screensDir = path.join(artifactsDir, "src", "screens");
    if (fs.existsSync(screensDir)) {
      for (const name of fs.readdirSync(screensDir)) {
        if (/\.(tsx?|jsx?|css)$/.test(name)) candidates.add(path.posix.join("src/screens", name));
      }
    }
    if (fs.existsSync(path.join(artifactsDir, "src", "App.tsx"))) candidates.add("src/App.tsx");
  }
  const files = [];
  for (const rel of [...candidates].sort()) {
    const abs = path.join(artifactsDir, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      files.push({ path: rel, content: fs.readFileSync(abs, "utf8") });
    }
  }
  return files;
}

function indexAxisResults(reportJson) {
  const map = new Map();
  for (const item of reportJson?.results ?? []) {
    const key = `${item.scenarioKey}::${item.agentName}`;
    map.set(key, item);
  }
  return map;
}

/** Discover every run's artifacts, measure data, authored source files, and AXIS scores in a report. */
export function discoverRunArtifacts(reportDir) {
  const reportJson = readJsonSafe(path.join(reportDir, "report.json"));
  const axisByPair = indexAxisResults(reportJson);
  const scenariosDir = path.join(reportDir, "scenarios");
  if (!fs.existsSync(scenariosDir)) return [];

  const runs = [];
  for (const scenarioDir of fs.readdirSync(scenariosDir, { withFileTypes: true }).filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const scenarioKey = scenarioDir.name;
    const scenarioPath = path.join(scenariosDir, scenarioKey);
    for (const agentDir of fs.readdirSync(scenarioPath, { withFileTypes: true }).filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
      const agentName = agentDir.name;
      const agentPath = path.join(scenarioPath, agentName);
      const runJson = readJsonSafe(path.join(scenarioPath, `${agentName}.json`));
      const axisSummary = axisByPair.get(`${scenarioKey}::${agentName}`) ?? null;

      // Single-run layout: <agent>/artifacts
      const singleArtifacts = path.join(agentPath, "artifacts");
      const artifactDirs = [];
      if (fs.existsSync(singleArtifacts)) {
        artifactDirs.push({ runId: "run-1", dir: singleArtifacts });
      } else {
        // Multi-run layout: <agent>/run-1/artifacts, run-2/artifacts, ...
        for (const sub of fs.readdirSync(agentPath, { withFileTypes: true }).filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
          const nested = path.join(agentPath, sub.name, "artifacts");
          if (fs.existsSync(nested)) artifactDirs.push({ runId: sub.name, dir: nested });
        }
      }

      for (const { runId, dir } of artifactDirs) {
        const measure = readJsonSafe(path.join(dir, "axis-measure.json"));
        const files = collectAuthoredFiles(dir, measure);
        runs.push({
          scenarioKey,
          scenarioName: runJson?.scenarioName ?? scenarioKey,
          agentName,
          runId,
          artifactsDir: dir,
          prompt: runJson?.prompt ?? "",
          measure,
          files,
          axis: {
            composite: axisSummary?.scores?.composite ?? null,
            goal: axisSummary?.scores?.goalAchievement ?? axisSummary?.scores?.goal ?? null,
            agent: axisSummary?.scores?.agent ?? null,
          },
        });
      }
    }
  }
  return runs;
}

/** Build the full-code review prompt containing untruncated authored source files. */
export function buildCodeReviewPrompt({ scenarioName, scenarioKey, prompt, files, measure }) {
  const criteriaBlock = CODE_REVIEW_CRITERIA.map(
    (c, i) => `${i + 1}. "${c.id}" (${c.label}, weight ${Math.round(c.weight * 100)}%)`,
  ).join("\n");

  const measureBlock = measure
    ? JSON.stringify(
        {
          config: measure.config,
          typecheckOk: measure.checks?.typecheck?.ok ?? false,
          buildOk: measure.checks?.build?.ok ?? false,
          hardcodedColors: measure.metrics?.hardcodedColors ?? 0,
          paletteClasses: measure.metrics?.paletteClasses ?? 0,
          arbitraryValues: measure.metrics?.arbitraryValues ?? 0,
          inlineStyleAttributes: measure.metrics?.inlineStyleAttributes ?? 0,
          werewolfComponentsUsed: measure.metrics?.werewolfComponentsUsed ?? [],
          lintErrors: measure.lint?.ran && !measure.lint?.parseError ? measure.lint.errors : null,
        },
        null,
        2,
      )
    : "(axis-measure.json missing)";

  const filesBlock = files.length
    ? files.map((f) => `### File: ${f.path}\n\`\`\`tsx\n${f.content}\n\`\`\``).join("\n\n")
    : "(No authored source files found)";

  return [
    `You are a strict, objective senior frontend code reviewer grading a React + TypeScript + Tailwind UI screen.`,
    `Unlike a transcript judge, you have the COMPLETE, UNTRUNCATED source code written by the agent below.`,
    `Verify every detail directly from the code. Do not guess or assume anything that is not in the code.`,
    ``,
    `## Scenario`,
    `Name: ${scenarioName} (${scenarioKey})`,
    `Task prompt:`,
    prompt || "(prompt unavailable)",
    ``,
    `## Deterministic workspace measurements (axis-measure.json)`,
    `\`\`\`json`,
    measureBlock,
    `\`\`\``,
    ``,
    `## Complete authored source files`,
    filesBlock,
    ``,
    `## Grading rubric (score each criterion from 0 to 10, integers only)`,
    criteriaBlock,
    ``,
    `Rules:`,
    `- For "design_system": in config B/C (Werewolf), reward zero hardcoded colors, zero Tailwind palette leaks, zero lint errors, and idiomatic Werewolf components/tokens. In config A (plain Tailwind), grade consistency of spacing/radius/color source and absence of ad-hoc hex/inline hacks.`,
    `- Deduct real points for missing states, broken a11y (missing labels, missing aria-invalid/aria-describedby/role=alert, missing focus trap in dialogs), 390px overflow traps, or sloppy TypeScript/React patterns.`,
    `- Respond with ONLY valid JSON matching this exact shape (no markdown fences, no extra prose):`,
    `{`,
    `  "criteria": [`,
    `    { "id": "functional", "score": 0, "rationale": "..." },`,
    `    { "id": "a11y", "score": 0, "rationale": "..." },`,
    `    { "id": "layout", "score": 0, "rationale": "..." },`,
    `    { "id": "code_quality", "score": 0, "rationale": "..." },`,
    `    { "id": "design_system", "score": 0, "rationale": "..." }`,
    `  ],`,
    `  "summary": "1-2 sentence verdict",`,
    `  "issues": ["concrete file:line or code defect, if any"]`,
    `}`,
  ].join("\n");
}

/** Parse and validate the LLM code review JSON and compute weighted 0-100 score. */
export function parseCodeReviewResponse(text) {
  const parsed = parseJsonFromText(text, (obj) => Array.isArray(obj?.criteria));
  if (!parsed || !Array.isArray(parsed.criteria)) {
    throw new Error("Could not parse code review judge JSON response");
  }
  const byId = new Map(parsed.criteria.map((c) => [c.id, c]));
  const criteria = CODE_REVIEW_CRITERIA.map((spec) => {
    const found = byId.get(spec.id);
    if (!found || typeof found.score !== "number" || !Number.isFinite(found.score)) {
      throw new Error(`Missing or invalid score for criterion "${spec.id}"`);
    }
    const clamped = Math.max(0, Math.min(10, Math.round(found.score)));
    return {
      id: spec.id,
      label: spec.label,
      weight: spec.weight,
      score: clamped,
      rationale: String(found.rationale ?? "").trim(),
    };
  });
  const total = Math.round(criteria.reduce((sum, c) => sum + c.score * c.weight, 0) * 10);
  return {
    total,
    criteria,
    summary: String(parsed.summary ?? "").trim(),
    issues: Array.isArray(parsed.issues) ? parsed.issues.map(String) : [],
  };
}

/** Invoke the chosen judge CLI on a review prompt and return its raw text response. */
export function invokeJudgeCli(prompt, { judge = "antigravity", model } = {}) {
  const chosenModel = model || DEFAULT_MODELS[judge];
  if (judge === "antigravity") {
    const bin = process.env.AGY_BIN || "agy";
    const args = ["-p", prompt, "--output-format", "json", "--dangerously-skip-permissions", "--print-timeout", "180"];
    if (chosenModel) args.push("-m", chosenModel);
    const res = run(bin, args, { cwd: axisDir, timeoutMs: 210_000 });
    if (!res.ok) throw new Error(`agy judge failed (exit ${res.status}): ${res.stderr || res.stdout}`);
    try {
      const env = JSON.parse(res.stdout);
      if (env.status && env.status !== "SUCCESS") throw new Error(env.error || `agy status ${env.status}`);
      return String(env.response ?? res.stdout);
    } catch (err) {
      if (err instanceof SyntaxError) return res.stdout;
      throw err;
    }
  }
  if (judge === "claude-code") {
    const bin = process.env.CLAUDE_BIN || "claude";
    const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "axis-code-review-"));
    try {
      const env = { ...process.env, CLAUDE_CONFIG_DIR: tmpHome };
      for (const key of Object.keys(env)) {
        if (key === "ANTHROPIC_MODEL" || key.startsWith("ANTHROPIC_DEFAULT_")) delete env[key];
      }
      const args = ["-p", prompt, "--output-format", "json", "--model", chosenModel];
      const res = run(bin, args, { cwd: axisDir, timeoutMs: 210_000, env });
      if (!res.ok) throw new Error(`claude judge failed (exit ${res.status}): ${res.stderr || res.stdout}`);
      const envJson = JSON.parse(res.stdout);
      if (envJson.is_error) throw new Error(envJson.result || "claude judge returned is_error");
      return String(envJson.result ?? res.stdout);
    } finally {
      fs.rmSync(tmpHome, { recursive: true, force: true });
    }
  }
  throw new Error(`Unsupported judge "${judge}". Use antigravity, claude-code, or none.`);
}

/** Format a publication-ready Markdown summary placing AXIS, Hygiene, and Full-Code Review side by side. */
export function formatMarkdownSummary(results, { reportId, judge, model }) {
  const fmt = (v) => (v === null || v === undefined ? "-" : String(v));
  const lines = [
    `# Parallel Code Quality Review — AXIS Report \`${reportId}\``,
    ``,
    `Judge: \`${judge}\`${model ? ` (\`${model}\`)` : ""} · Runs reviewed: ${results.length}`,
    ``,
    `| Scenario | Agent | Run | AXIS | AXIS Goal | Hygiene | Code Review | Func | A11y | Layout | Code | DS | Lint err | WW comps |`,
    `| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |`,
  ];
  for (const r of results) {
    const byId = Object.fromEntries((r.review?.criteria ?? []).map((c) => [c.id, c.score]));
    const lintErr = r.measure?.lint?.ran && !r.measure?.lint?.parseError ? r.measure.lint.errors : "-";
    const wwCount = r.measure?.metrics?.werewolfComponentsUsed?.length ?? "-";
    lines.push(
      `| ${r.scenarioKey} | ${r.agentName} | ${r.runId} | ${fmt(r.axis.composite)} | ${fmt(r.axis.goal)} | ${fmt(r.hygiene?.total)} | ${fmt(r.review?.total)} | ${fmt(byId.functional)} | ${fmt(byId.a11y)} | ${fmt(byId.layout)} | ${fmt(byId.code_quality)} | ${fmt(byId.design_system)} | ${fmt(lintErr)} | ${fmt(wwCount)} |`,
    );
  }
  const withIssues = results.filter((r) => (r.review?.issues?.length ?? 0) > 0 || r.reviewError);
  if (withIssues.length) {
    lines.push("", "## Findings & defects");
    for (const r of withIssues) {
      lines.push(`- **${r.scenarioKey} / ${r.agentName} / ${r.runId}**: ${r.reviewError ? `Judge error: ${r.reviewError}` : r.review.summary}`);
      for (const issue of r.review?.issues ?? []) lines.push(`  - ${issue}`);
    }
  }
  return `${lines.join("\n")}\n`;
}

/** Run the parallel code review over a saved AXIS report directory. */
export async function runCodeReview({ reportDir, judge = "antigravity", model, invokeJudge = invokeJudgeCli } = {}) {
  const reportId = path.basename(reportDir);
  const runs = discoverRunArtifacts(reportDir);
  const results = [];
  for (const entry of runs) {
    const hygiene = scoreDeterministicHygiene(entry.measure);
    let review = null;
    let reviewError = null;
    if (judge !== "none") {
      try {
        const prompt = buildCodeReviewPrompt(entry);
        const raw = await invokeJudge(prompt, { judge, model });
        review = parseCodeReviewResponse(raw);
      } catch (err) {
        reviewError = String(err?.message ?? err);
      }
    }
    results.push({
      scenarioKey: entry.scenarioKey,
      agentName: entry.agentName,
      runId: entry.runId,
      authoredFiles: entry.files.map((f) => f.path),
      axis: entry.axis,
      measure: entry.measure,
      hygiene,
      review,
      reviewError,
    });
  }
  const chosenModel = judge === "none" ? null : model || DEFAULT_MODELS[judge] || null;
  const payload = { reportId, judge, model: chosenModel, criteria: CODE_REVIEW_CRITERIA, results };
  const markdown = formatMarkdownSummary(results, { reportId, judge, model: chosenModel });
  return { payload, markdown };
}

function parseCliArgs(argv) {
  const opts = { report: "latest", judge: "antigravity", model: undefined, out: undefined, md: undefined };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--judge") opts.judge = argv[++i];
    else if (arg === "--model") opts.model = argv[++i];
    else if (arg === "--out") opts.out = argv[++i];
    else if (arg === "--md") opts.md = argv[++i];
    else if (!arg.startsWith("-")) opts.report = arg;
  }
  return opts;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const opts = parseCliArgs(process.argv.slice(2));
  const reportDir = resolveReportDir(opts.report);
  const { payload, markdown } = await runCodeReview({ reportDir, judge: opts.judge, model: opts.model });
  const jsonOut = opts.out || path.join(reportDir, "code-review.json");
  const mdOut = opts.md || path.join(reportDir, "code-review.md");
  fs.writeFileSync(jsonOut, JSON.stringify(payload, null, 2) + "\n");
  fs.writeFileSync(mdOut, markdown);
  process.stdout.write(markdown);
  process.stderr.write(`\nSaved:\n  ${jsonOut}\n  ${mdOut}\n`);
}
