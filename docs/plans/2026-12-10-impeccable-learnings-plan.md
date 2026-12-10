# Impeccable learnings: plan

Owner: Joey. Status: plan only, not implemented. Joey asked to write the plan as a PR first and implements it later. This PR adds this plan and one entry in [docs/DECISIONS.md](../DECISIONS.md). No code, skill, CLI or workflow changes.

Source of the ideas: [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (Apache 2.0), read at `6b31da1`. Each "Impeccable source" line names files in that repository. Werewolf paths are files in this repository. No impeccable code is copied; each item takes the idea and builds it on Werewolf's own lint, CLI and skill.

## Goal

Five changes, in priority order, that make an agent follow Werewolf rules without being reminded, let CI read lint results, and give marketing real proof:

1. An agent post-edit hook that runs `npx werewolf-ui lint` after the agent edits UI files, installed by `npx werewolf-ui init`.
2. Lint output for CI: SARIF and GitHub annotations; inline ignore comments need a reason; unused ignores are reported.
3. A proof demo: the same model and the same brief, with and without Werewolf, shown side by side.
4. Command verbs in the skill (`bolder`, `quieter`, `polish`) as named refinement actions.
5. A platform switch the agent reads (web, iOS, Android), so it knows the target.

Out of scope, by agreement: telemetry and live mode (impeccable's browser live iteration). Nothing here adds a price, a launch date or a docs site page.

---

## 1. Agent post-edit hook (priority 1)

Impeccable source: `.cursor/hooks.json` (Cursor `postToolUse`, matcher `^Write$`), `plugin/hooks/hooks.json` (Claude Code `PostToolUse`, matcher `Edit|Write`, plus a `Stop` deep pass), `plugin/skills/impeccable/reference/hooks.md` (harness list, `hooks on|off|status`, per-project toggle, never blocks an edit).

### What Werewolf has today

- `skills/werewolf-design/references/review.md` asks the agent to run `npx werewolf-ui lint` on changed files before it hands UI back. Nothing makes it happen; it depends on the agent remembering.
- `npx werewolf-ui init` writes the skill to `.agents/skills/werewolf-design/` (and `.claude/skills/werewolf-design/` for Claude Code), a managed block in `AGENTS.md`, and the selected agents' rule files (`AGENT_TARGETS` in `packages/cli/src/rules.mjs`: claude, copilot, windsurf, gemini, cline, cursor, codex, jules, amp, other). It writes no hook config.
- Lint is static and source-only (`packages/core/src/lint/`, CLI `packages/cli/src/commands/lint.mjs`). It reads `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs` and `.css`, and honours `.gitignore`, `.ignore` and `.werewolfignore` (`packages/core/src/project-files.mjs`). There is no inline ignore comment yet (item 2 adds one).

### Files to touch

- `packages/cli/src/commands/hook.mjs` (new): the hook runner.
- `packages/cli/src/run.mjs`: route `hook` as a command that reads stdin.
- `packages/cli/src/rules.mjs`: per agent, the hook manifest path and entry; `init` write plan entries for hook manifests.
- `packages/cli/src/commands/init.mjs`: a `--hook` flag (opt in) and a hint when the hook is not installed.
- `packages/cli/src/managed-files.mjs`: record the hook entries in `.werewolf/managed.json` so a repeat init can tell its own entry from a user's.
- `docs/cli.md`: the `hook` command, the `--hook` flag, new diagnostic codes.
- Tests: `packages/cli/test/hook.test.mjs` (new), init tests for the manifest merge.

### Approach

- New command `npx werewolf-ui hook`. It reads the harness event from stdin, takes the edited file path, and exits 0 without output when the file is not a lint source, is ignored, or Werewolf is not set up in the project (no `.werewolf/managed.json`).
- It runs the same analysis as `npx werewolf-ui lint <file>` on that one file and never writes to source. It always exits 0: a hook must not fail the agent's tool call.
- When there are findings, it prints one JSON document with the reminder in the harness's own field: `hookSpecificOutput.additionalContext` for Claude Code, `additional_context` for Cursor. The reminder lists each finding as `file:line:column code: message`, the same line the text output of lint prints (`packages/cli/src/output.mjs`), and ends with "Fix these before you hand the work back, or say why one is intentional."
- When the file is clean it prints nothing. No acknowledgement on clean files, so the agent context stays small.
- Install through init, opt in with `npx werewolf-ui init --hook`:
  - Claude Code: a `PostToolUse` entry with matcher `Edit|Write` in the project settings (`.claude/settings.json`, or the local settings file if Joey prefers not to commit it).
  - Cursor: a `postToolUse` entry for the file write tool in `.cursor/hooks.json`.
  - Both manifests are JSON the user may already own. Init adds only its own entry, keeps every other key and hook, and refuses to rewrite a manifest that is not valid JSON (`WW_CONFLICT`). JSON has no comment markers, so ownership is tracked in `.werewolf/managed.json` by the exact entry.
  - The hook command uses `npx werewolf-ui hook`, so the project's installed version runs and no global install is assumed.
- A repeat init with `--hook` refreshes only its own entry. Removing the entry by hand is respected: init does not put it back unless `--hook` is passed again.
- No `Stop` deep pass in this item. Werewolf lint has one rule tier, so a second pass would repeat the same findings.

### Acceptance criteria

- After `init --hook` in a project with Claude Code or Cursor selected, the agent's edit of a `.tsx` file with a hardcoded color makes the agent see a reminder naming `WW_COLOR_LITERAL` and the line.
- Editing a clean file, a `.md` file or an ignored file produces no output.
- A malformed event on stdin, a missing file, or a lint crash exits 0 with no output on stdout.
- Every existing hook and setting in the user's manifest is kept; only the Werewolf entry is added.
- The hook never changes source files.

### Verification

- Unit tests feed recorded event payloads for Claude Code and Cursor and check the output field, the clean case and the skip cases.
- Init tests: fresh project, project with an existing manifest and unrelated hooks, malformed manifest, repeat run.
- Manual: one Claude Code session and one Cursor session in a scratch app, edit a component to add `#ff0000`, confirm the reminder reaches the agent.

---

## 2. Lint output for CI, ignore reasons, unused ignores (priority 2)

Impeccable source: `docs/CLI-CONTRACT.md` (rows `--sarif`, `--github`, `--report-unused-ignores`), `crates/detect/src/sarif.rs`, `crates/detect/src/github_annotations.rs`, `plugin/skills/impeccable/reference/hooks.md` (inline marker `impeccable-disable <rule>`, with an optional reason after `:` or `--`).

### What Werewolf has today

- `npx werewolf-ui lint [paths...] [--fix] [--cwd] [--json]` (`packages/cli/src/run.mjs`). Output is the JSON envelope or text lines on stderr (`packages/cli/src/output.mjs`).
- Diagnostics carry `code`, `severity`, `file`, `range` (line and column), `message`, `suggestions` and `fix` (`packages/core/src/lint/rules.mjs`, `report`).
- Exit codes (`docs/cli.md`): 0 no errors (warnings may remain), 1 errors or truncation, 2 invalid arguments, 130 cancelled.
- Ignore files skip whole files (`.werewolfignore`). There is no line-level ignore and no way for a user to say why a finding is intentional, other than the hand-over note in the skill (`references/review.md`: "say why in the hand-over note").

### Files to touch

- `packages/cli/src/run.mjs`: new lint options `--format <text|json|sarif|github>` and `--report-unused-ignores`.
- `packages/cli/src/output.mjs`: SARIF and GitHub annotation writers.
- `packages/core/src/lint/ignores.mjs` (new): parse inline ignore comments, match them to diagnostics, find unused ones.
- `packages/core/src/lint/rules.mjs` or `index.mjs`: apply ignores after the rules run, so the raw findings stay available for the unused check.
- `docs/cli.md`: the new options, the ignore comment syntax, new codes.
- Tests: `packages/cli/test/lint.test.mjs`, `packages/core/test/lint-rules.test.mjs`, a new `packages/core/test/lint-ignores.test.mjs`.

### Approach

**Output formats**

- `--format sarif`: one SARIF 2.1.0 log on stdout. `tool.driver.name` is `werewolf-ui`, version from the package. `rules` lists each `WW_*` code that produced a result, with its description from the `docs/cli.md` code table. One result per diagnostic: `ruleId` is the code, `level` is `error` or `warning` from the diagnostic severity, `message.text` is the message plus the suggestions, `artifactLocation.uri` is the project-relative path, `region` has start and end line and column from `range`. A clean run still writes a log with `results: []`.
- `--format github`: one GitHub Actions workflow command per diagnostic on stdout: `::error file=...,line=...,col=...,title=WW_...::message` or `::warning` for warnings. Characters that break workflow commands (`%`, CR, LF) are escaped.
- `--json` stays as it is and means `--format json`. Combining `--json` with another `--format` is `WW_ARGUMENT`, exit 2.
- Exit codes do not change with the format.

**Inline ignore comments**

- Proposed syntax, in any comment style (`//`, `/* */`, `{/* */}`, CSS `/* */`):
  - `werewolf-lint-disable-next-line WW_SPACING: third-party chart sets its own gap`
  - `werewolf-lint-disable-line WW_COLOR_LITERAL: brand logo asset`
  - `werewolf-lint-disable-file WW_PLACEHOLDER: demo fixture`
- A reason is required. The comment is split at the first `:`; an empty or missing reason does not waive the finding, and lint reports `WW_IGNORE_NO_REASON` (warning) on that comment.
- An unknown code in the comment is reported as `WW_IGNORE_UNKNOWN_CODE` (warning).
- `--fix` never edits ignore comments.

**Unused ignores**

- With `--report-unused-ignores`, each code in an ignore comment that waived no finding in this run becomes a warning `WW_IGNORE_UNUSED` on the comment's line. The report lists only codes whose rule ran on that file.
- Without the flag, output is unchanged.

### Acceptance criteria

- `npx werewolf-ui lint src --format sarif` validates against the SARIF 2.1.0 schema and, uploaded with `github/codeql-action/upload-sarif`, shows the findings in code scanning (checked on a private test repository only).
- `--format github` lines render as annotations on the PR diff.
- An ignore comment with a reason waives its finding on its scope (next line, line, file). The same comment without a reason does not waive it and reports `WW_IGNORE_NO_REASON`.
- `--report-unused-ignores` reports a stale ignore and stays silent on a used one.
- Existing `--json` and text output and exit codes are unchanged.

### Verification

- Golden fixtures for SARIF and GitHub output from a fixed source file; schema validation of the SARIF fixture in the test.
- Ignore tests: with reason, without reason, unknown code, each scope, unused, and the same file under `--fix`.
- `docs/cli.md` lists every new code (a CLI test fails when a code is missing).

---

## 3. Proof demo: same model, same brief, with and without Werewolf (priority 3)

Impeccable source: impeccable's stated principle "Show, don't tell" in its `PRODUCT.md`, and its `demos/` folder. The side-by-side method itself already exists in this repository: `axis/`.

### What Werewolf has today

- `axis/` is the AXIS benchmark kit. Config A is plain Tailwind with no Werewolf, config B is Werewolf set up without the skill or MCP, config C is B plus the skill, the MCP server and a lint step. Four scenarios: `dashboard-cards`, `filterable-table`, `login-form`, `settings-page`. `axis/scripts/measure.mjs` counts hardcoded colors, palette classes and lint errors.
- `axis/README.md` says nothing has run against the real agents yet.
- `docs/proposals/skill-distribution.md` already proposes "the same prompt to two fresh agents, one with the skill and one without, side by side. Only with the real screenshots and the real judge numbers; no claim before the round exists."

### Files to touch

- `docs/evidence/<topic>-proof-demo/` (new, named like the existing evidence folders): the screenshots, the prompts, the agent and model names, the versions, and the measure output, one folder per run.
- `axis/`: no change unless a scenario needs a fixed brief; if so, a new scenario file only.
- No landing page or docs page change in this item. Publishing the result is a separate decision for Joey and Marketer.

### Approach

- Use AXIS configs A and C with the same agent and model, the same scenario brief, and the same number of runs per side (at least three, so one lucky run does not decide it).
- Record before any run: agent, model id, reasoning effort, Werewolf version installed in C, scenario ids.
- Capture each result as a screenshot at desktop and 390px, dark and light, with `npx werewolf-ui check <url>` or the docs render check.
- Keep the AXIS measure output (`axis-measure.json`) next to each screenshot.
- Write a short evidence note: what differs, what does not, and what the runs do not show. No claim that is not in the screenshots or the measure output.

### Acceptance criteria

- Each pair is the same model, the same brief and the same run count, stated in the evidence note.
- Every screenshot and number in the evidence folder comes from a recorded run.
- No price, date claim or invented metric.

### Verification

- A reviewer can rerun the same AXIS command from the evidence note and get comparable output.
- Chief of Staff checks the screenshots and `axis-measure.json` against the note before anything goes to marketing.

---

## 4. Command verbs in the skill (priority 4)

Impeccable source: `skill/reference/bolder.md`, `skill/reference/quieter.md`, `skill/reference/polish.md`, and the command table in `skill/SKILL.src.md`.

### What Werewolf has today

- `skills/werewolf-design/SKILL.md` routes by task ("Which file to read") and names six failure types (Crowded, Boxed, Flat, Invented, Frozen, Generic).
- `references/review.md` has a review order and "What you see, what you do".
- There are no named refinement actions a user can ask for by verb.

### Files to touch

- `skills/werewolf-design/SKILL.md`: a short "Refinement requests" table that maps each verb to a reference file.
- `skills/werewolf-design/references/refine.md` (new): one section per verb.
- `packages/core/src/skill-files.mjs`: add the new reference to `REFERENCE_FILES`, so init installs it.
- `skills/werewolf-design/evals/cases.json`: one case per verb.
- Tests that check the installed skill file list.

### Approach

- Three verbs first:
  - `bolder`: raise the focus of one named target with what the system already owns (type scale steps, `surface-panel`, accent), never a new color, font or effect. Touch only the named target.
  - `quieter`: remove competing weight around the focus (fewer surfaces, fewer badges, less color), keep the point of view.
  - `polish`: fix drift against the rules and the nearest documented example, without redesign.
- Each verb section says: what it changes, what it never changes, which rules it uses, and how to check (lint on the changed files, screenshots). All three keep every Werewolf hard rule: tokens only, no new primitives.
- The skill maps the verbs to user phrasing ("make it pop", "too loud", "final pass") in the table, so the agent routes plain requests to the right verb.

### Acceptance criteria

- `npx werewolf-ui init` installs `references/refine.md`.
- A request like "make the hero section bolder" routes to the bolder section, and the result changes only that section.
- Each verb has an eval case, and the dry run writes its kit.

### Verification

- Skill file list test and `npm test`.
- Eval dry run: `node packages/vibe-test/src/cli.mjs skill --out packages/vibe-test/runs/verbs-dry --cases <verb ids> --variants skill-routed --judges 1` (no model call without the API variables).

---

## 5. Platform switch the agent reads (priority 5)

Impeccable source: `PRODUCT.md` (`## Platform` with the bare value `web`), `skill/reference/init.md` (platform values `web`, `ios`, `android`, `adaptive`; load the iOS or Android reference when native), `README.md` ("Native apps").

### What Werewolf has today

- This repository has its own `DESIGN.md`; it has no `PRODUCT.md`.
- Consumer projects get `werewolf.json`, which already has a `platforms` field listing `web`, `ios` or `android` (`packages/cli/src/project-config.mjs`, `validatePlatforms`). `init --platform ios|android` writes it.
- The skill mentions native in its intro and in `references/native.md`, but nothing tells the agent which platform this project targets before it starts.

### Files to touch

- `skills/werewolf-design/SKILL.md`: one line near the top telling the agent to read `platforms` in `werewolf.json` and, for a native platform, to read `references/native.md` before writing UI.
- `packages/cli/src/commands/init.mjs`: make sure `platforms` is written for web init too (today it is added for native init), if Joey picks `werewolf.json`.
- `docs/cli.md`: document the field as the agent's platform switch.
- Tests for init output.

### Approach

- Recommended: use the existing `werewolf.json` `platforms` field instead of a new `PRODUCT.md`. It is already written by init, already validated, and needs no new file in the user's project.
- Alternative: a new `PRODUCT.md` in the user's project, as impeccable does. This adds a file and a second place for platform truth next to `werewolf.json`.
- When `platforms` lists more than one platform, the skill tells the agent to ask which target the task is for, or to follow the platform named in the request.
- When `platforms` is missing (older projects), the agent treats the project as web unless native project files exist.

### Acceptance criteria

- A fresh web init writes `platforms: ["web"]`; a native init keeps its native platforms.
- The skill names the field and the native reference.
- Existing configs without `platforms` still pass validation.

### Verification

- Init tests for web, iOS, Android and an existing config.
- A skill eval case where the project is native and the agent must use native tokens and components.

---

## Suggested order

1. Item 1 (hook) and item 2 (CI output) share lint and can be separate PRs. Item 2's ignore comments should land before or with the hook, so the hook reminder can tell the agent how to record an intentional exception.
2. Item 3 (proof demo) needs paid agent runs; Joey decides when.
3. Items 4 and 5 are skill text changes and can go together in one skill PR.

## Open questions for Joey

1. Hook targets: Claude Code and Cursor first, or also Codex and GitHub Copilot?
2. Hook install: opt in with `init --hook`, or on by default for selected agents that support hooks?
3. SARIF scope: CLI lint only, or also the render check (`npx werewolf-ui check`)?
4. Ignore comments: is the proposed `werewolf-lint-disable-next-line WW_CODE: reason` syntax right, and should a missing reason be a warning or an error?
5. Proof demo: AXIS config A against C, and which agent and model?
6. Verbs: only `bolder`, `quieter` and `polish`, or more?
7. Platform switch: `werewolf.json` `platforms` (recommended) or a new `PRODUCT.md`?
