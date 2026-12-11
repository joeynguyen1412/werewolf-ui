import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import {
  buildCodeReviewPrompt,
  CODE_REVIEW_CRITERIA,
  discoverRunArtifacts,
  formatMarkdownSummary,
  parseCodeReviewResponse,
  runCodeReview,
  scoreDeterministicHygiene,
} from "../scripts/review-code.mjs";

test("CODE_REVIEW_CRITERIA weights sum to 1", () => {
  const sum = CODE_REVIEW_CRITERIA.reduce((acc, c) => acc + c.weight, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9, `weights sum to ${sum}`);
});

test("scoreDeterministicHygiene rewards clean builds and penalizes style and lint defects", () => {
  const clean = scoreDeterministicHygiene({
    checks: { typecheck: { ok: true }, build: { ok: true } },
    metrics: { hardcodedColors: 0, paletteClasses: 0, arbitraryValues: 0, inlineStyleAttributes: 0 },
    lint: { ran: true, errors: 0, warnings: 0 },
  });
  assert.equal(clean.total, 100);

  const messy = scoreDeterministicHygiene({
    checks: { typecheck: { ok: true }, build: { ok: false } },
    metrics: { hardcodedColors: 2, paletteClasses: 10, arbitraryValues: 4, inlineStyleAttributes: 1 },
    lint: { ran: true, errors: 5, warnings: 0 },
  });
  // 25 (tsc) + 0 (build) + max(0, 50 - (6 + 3 + 10 + 4 + 10)) = 25 + 17 = 42
  assert.equal(messy.total, 42);
});

test("parseCodeReviewResponse validates all five criteria and computes weighted 0-100 score", () => {
  const raw = JSON.stringify({
    criteria: [
      { id: "functional", score: 10, rationale: "All states present" },
      { id: "a11y", score: 9, rationale: "Good labels and aria-live" },
      { id: "layout", score: 8, rationale: "Works at 390px" },
      { id: "code_quality", score: 9, rationale: "Clean React hooks" },
      { id: "design_system", score: 10, rationale: "Zero lint errors" },
    ],
    summary: "Solid implementation.",
    issues: [],
  });
  const parsed = parseCodeReviewResponse(raw);
  // (10*0.25 + 9*0.25 + 8*0.15 + 9*0.20 + 10*0.15) * 10 = (2.5 + 2.25 + 1.2 + 1.8 + 1.5)*10 = 92.5 -> 93
  assert.equal(parsed.total, 93);
  assert.equal(parsed.criteria.length, 5);
  assert.equal(parsed.summary, "Solid implementation.");
});

test("runCodeReview reads complete untruncated authored files and formats parallel Markdown report", async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "axis-review-test-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const artDir = path.join(tmp, "scenarios", "login-form@cfg-c", "antigravity", "artifacts");
  fs.mkdirSync(path.join(artDir, "src", "screens"), { recursive: true });
  const longCode = `export default function LoginScreen() {\n  // ${"x".repeat(3500)}\n  return <form aria-label="Sign in" />;\n}\n`;
  fs.writeFileSync(path.join(artDir, "src", "screens", "LoginScreen.tsx"), longCode);
  fs.writeFileSync(
    path.join(artDir, "axis-measure.json"),
    JSON.stringify({
      config: "c",
      checks: { typecheck: { ok: true }, build: { ok: true } },
      metrics: {
        authoredFiles: ["src/screens/LoginScreen.tsx"],
        hardcodedColors: 0,
        paletteClasses: 0,
        arbitraryValues: 0,
        inlineStyleAttributes: 0,
        werewolfComponentsUsed: ["button", "input", "field"],
      },
      lint: { ran: true, errors: 0, warnings: 0 },
    }),
  );
  fs.writeFileSync(
    path.join(tmp, "scenarios", "login-form@cfg-c", "antigravity.json"),
    JSON.stringify({ scenarioName: "Sign-in screen", prompt: "Build a sign-in screen." }),
  );
  fs.writeFileSync(
    path.join(tmp, "report.json"),
    JSON.stringify({
      results: [{ scenarioKey: "login-form@cfg-c", agentName: "antigravity", scores: { composite: 94, goalAchievement: 91, agent: 93 } }],
    }),
  );

  const discovered = discoverRunArtifacts(tmp);
  assert.equal(discovered.length, 1);
  assert.equal(discovered[0].files[0].content.length, longCode.length);

  const builtPrompt = buildCodeReviewPrompt(discovered[0]);
  assert.ok(builtPrompt.includes("x".repeat(3500)), "full code must not be truncated at 2000 chars");

  const { payload, markdown } = await runCodeReview({
    reportDir: tmp,
    judge: "antigravity",
    invokeJudge: async (prompt) => {
      assert.ok(prompt.includes('aria-label="Sign in"'));
      return JSON.stringify({
        criteria: [
          { id: "functional", score: 10, rationale: "Complete" },
          { id: "a11y", score: 10, rationale: "Accessible" },
          { id: "layout", score: 9, rationale: "Clean" },
          { id: "code_quality", score: 9, rationale: "Typed" },
          { id: "design_system", score: 10, rationale: "Zero leaks" },
        ],
        summary: "Clean Werewolf screen.",
        issues: [],
      });
    },
  });

  assert.equal(payload.results.length, 1);
  assert.equal(payload.results[0].hygiene.total, 100);
  assert.equal(payload.results[0].review.total, 97);
  assert.match(markdown, /\| login-form@cfg-c \| antigravity \| run-1 \| 94 \| 91 \| 100 \| 97 \|/);
  assert.equal(formatMarkdownSummary(payload.results, { reportId: "test", judge: "antigravity", model: "m" }).includes("Clean"), false);
});
