# Design skill structure: router, references and evals

Date: 2026-11-06. Status: Joey answered the open questions on 2026-11-06 (see Decisions). Steps 1 to 4 built on branch `docs/design-skill-structure`; Joey kept the split after step 3 on 2026-11-07 ([results](../vibe-test/2026-11-07-skill-routed.md)); pending review. Checked against `origin/main` at `1d44dde`.

## Goal

The design skill (`skills/werewolf-design/SKILL.md`) is one file of 655 lines: 31 rules in 11 groups, two lead sections and four closing sections. An agent loads all of it for every UI task, including a one-line Button change or a review of one dialog. As rules grow (rules 27 to 31 came on 2026-11-04), the file costs more context and the rules an agent needs sit further from each other.

This spec proposes three changes, in this order:

1. **Evals.** A set of cases that measures whether an agent with the skill follows the rules, run before any change to the structure, so the next step can be judged against a baseline.
2. **Router and references.** `SKILL.md` keeps what every task needs and routes to one reference file per rule group.
3. **Rules and taste.** Every rule says how it is checked: by `lint`, by the render check, or by judgment. No separate `TASTES.md`.

Platform folders are out of scope (see "Not in this spec").

## What is true on `main` today

- `packages/core/scripts/build-data.mjs` reads `SKILL.md` into the catalog as one string, `manifest.rules`. `validate-assets.mjs` requires it to be a non-empty string.
- `npx werewolf-ui init` (`packages/cli/src/commands/init.mjs`) writes that string to `.agents/skills/werewolf-design/SKILL.md`, and for Claude Code also to `.claude/skills/werewolf-design/SKILL.md` (`AGENT_TARGETS.claude.generated` in `packages/cli/src/rules.mjs`). Both are `generated` files in the managed ledger. The ledger adds hashes; it never removes a file a later version no longer ships.
- The `AGENTS.md` block, the Cursor rule and the pointer files for Copilot, Windsurf and Cline all name `.agents/skills/werewolf-design/SKILL.md`. None of them names a reference file.
- `get_component` in MCP returns `rules` (the whole skill) with every component. `catalog.mjs` also turns it into rule documents for `search`.
- The docs page Design skill (`apps/docs/lib/docs/skill.ts`) parses `SKILL.md` into `lead`, `groups` and `closing`: a `## ` section with `### ` rules is a group, sections before the first group are lead, sections after the last group are closing. Vietnamese renders from `apps/docs/lib/dictionaries/vi-copy/skill.md`, one file.
- Tests that read the file directly: `apps/docs/test/docs-pages.test.tsx` (titles and order, examples exist in specs), `apps/docs/test/element-sizes.test.ts` (the size table), `packages/core/test/catalog.test.mjs` and `build-data.test.mjs`, `packages/cli/test/init.test.mjs` and `rules.test.mjs`.
- `packages/vibe-test` has the variant `class-current-skill`: blank-slate agents get the whole skill, front matter removed, in the prompt. Agents cannot read files, so the harness can't test whether an agent follows a link.
- What machines check today: `lint` has 11 rule codes (`WW_COLOR_LITERAL`, `WW_TOKEN_UNKNOWN`, `WW_TOKEN_PROPERTY`, `WW_CLASS_REMOVED`, `WW_SPACING`, `WW_OPACITY`, `WW_DARK_VARIANT`, `WW_SIZE`, `WW_SOLID_PAIR`, `WW_VIEWPORT_HEIGHT`, `WW_PLACEHOLDER`). The render check names `overflow`, `small-target`, `heading-in-picture`, `hidden-text`, `near-tangent` and `page-error`. Registry tests cover more, but only inside this repository.

Lines per section today:

| Section | Lines | Section | Lines |
| --- | --- | --- | --- |
| Front matter and intro | 13 | Opacity (20) | 17 |
| The one idea | 14 | Glass (21) | 20 |
| Start from the closest example | 25 | Layout (22) | 28 |
| Type (1 to 5) | 66 | Identity and detail (23 to 26) | 56 |
| Spacing and alignment (6 to 8) | 59 | Screens (27 to 31) | 74 |
| Surfaces (9 to 12) | 80 | Before you hand UI back | 19 |
| Motion and state (13 to 16) | 83 | What you see, what you do | 19 |
| Size (17) | 32 | Review with fresh eyes | 10 |
| Loading (18 and 19) | 27 | Hand the work over | 13 |

## Design

### 1. Evals first

Add `skills/werewolf-design/evals/` with `cases.json` and a README. Each case:

| Field | Meaning |
| --- | --- |
| `id` | Kebab-case name, for example `settings-form`, `invoice-table-phone`, `delete-dialog` |
| `prompt` | The task as a user would type it to their agent |
| `rules` | Rule numbers the case exercises |
| `references` | Reference files a routed agent should open for it (used in step 2) |
| `machine` | Lint codes and render check findings that must be absent |
| `judge` | One line per judged rule, the question a blind judge answers yes or no |

About 12 cases, chosen so every rule appears in at least one and every one of the five failures in The one idea (Crowded, Boxed, Flat, Invented, Frozen) is the trap of at least one. Narrow cases are part of the set on purpose ("make this Button show a loading state", "review this dialog"), because they are where routing saves the most and where a missed reference shows.

The runner lives in `packages/vibe-test` and reuses its parts: `class-score.mjs` and `WOLF_LINT` for machine checks, `judge.mjs` for blind judges, `compare.mjs` for noise between runs. Two new pieces:

- **Skill variants.** `skill-none` (no skill), `skill-full` (today's single file, which is `class-current-skill`) and, after step 2, `skill-router` (only `SKILL.md`) and `skill-routed` (see the next item).
- **A file-reading agent.** `skill-routed` gives the agent `SKILL.md` and a `read_file` tool limited to the skill folder. The harness logs which references it opened. This is the only variant that tests what users get: an agent that has to decide to open a file.

The baseline is `skill-none` and `skill-full`, three runs each, on `main` before step 2 lands.

### 2. Router and references

```
skills/werewolf-design/
  SKILL.md                  router, about 110 lines
  references/
    type.md                 Type: rules 1 to 5
    spacing.md              Spacing and alignment: 6 to 8
    surfaces.md             Surfaces: 9 to 12
    motion.md               Motion and state: 13 to 16
    size-loading.md         Size, Loading, Opacity: 17 to 20
    glass.md                Glass: 21
    layout.md               Layout, Screens: 22, 27 to 31
    identity.md             Identity and detail: 23 to 26
    review.md               What you see, what you do; Review with fresh eyes
  evals/
    cases.json
    README.md
```

`SKILL.md` keeps: front matter, intro, The one idea, Start from the closest example, a route table (new), Before you hand UI back and Hand the work over. That is about 110 lines against 655 today.

Rules keep their numbers and titles. A reference file holds whole `## ` groups with their `### N.` rules, written exactly as today, so a rule moves without a single word changing. Links between rules ("rule 10") stay as numbers; the route table says which file each number lives in.

The route table:

| You are | Read |
| --- | --- |
| Building a screen or a page | `layout.md`, `spacing.md`, `surfaces.md`, `type.md`, `size-loading.md`, `motion.md` |
| Adding or changing one component | `size-loading.md`, `motion.md`, and the group of any rule its checklist line names |
| Making something float (menu, sheet, dialog, popover, toast) | `surfaces.md`, `motion.md`, `glass.md` |
| Adding icons, logos, AI features or a featured item | `identity.md` |
| Reviewing UI | `review.md`, then the group of each rule a finding names |

Two safeguards against an agent that never opens a reference:

- **Before you hand UI back stays in `SKILL.md`** and every line names its rule number (most do today; the ones that don't get one). An agent that skipped a reference still meets each rule once, at the end, with a pointer to it.
- **The router says plainly** that the route table is the minimum and that building a whole screen means reading every reference it lists before writing code.

Screen work still reads six of nine files, so it saves little. The saving is for narrow tasks and reviews, which are most of an agent's UI turns after the first screen.

**Install.** The catalog changes from `rules: string` to `skill: { files: { [path]: string } }` with paths relative to the skill folder (`SKILL.md`, `references/type.md`, ...). `build-data.mjs` reads the folder except `evals/`, which stays in this repository. `init` writes every file under `.agents/skills/werewolf-design/` and, for Claude Code, under `.claude/skills/werewolf-design/`, each one a `generated` ledger entry. The pointer and Cursor files don't change: they already name `SKILL.md`, which is now the entry point.

**One job per MCP tool.** `get_component` returns the component only (spec, usage, files, dependencies) and no longer carries the skill, not even a pointer list. The skill has its own read-only tool, `get_skill_file`: with no path it returns `SKILL.md` and the list of references, with a path it returns that one file. This lands in step 2, not after step 3 (Joey, 2026-11-06). `search` indexes each reference as its own rule document, so a search for "nested radius" returns `surfaces.md` instead of the whole skill.

**Reference paths are stable.** The ledger only adds files and never removes one a later version stops shipping (Joey, 2026-11-06: no removal). So a reference file, once released, keeps its path: a rule may move between files, but renaming or dropping a file needs its own decision, because the old copy stays in users' projects.

**Docs page.** `parseSkill` reads `SKILL.md`, then each reference in route-table order, and joins them into the same `Skill` shape: lead from `SKILL.md`, groups from the references in rule order, closing from `review.md` and the two closing sections of `SKILL.md`. The page looks the same. The Vietnamese copy stays one file, since nobody installs it; the existing test that compares titles and order of both languages keeps them aligned.

### 3. Rules and taste, without TASTES.md

A rule is either checked by a machine or judged by a person or a model. Today the skill doesn't say which, so an agent can't tell "lint will catch this" from "only your eyes will", and the eval can't tell which scorer to use.

Each rule gets one line under its title:

```md
### 9. A layer with a shadow gets a ring, not a border

Checked by: judgment (lint does not see it yet)
```

Values are `lint WW_<CODE>`, `render check <finding>`, `judgment`, or a combination. Mapping from today's checks, as a first pass; step 4 confirms each line with a failing fixture before it lands:

| Rule | Checked by |
| --- | --- |
| 3 letter spacing, 20 opacity | lint (`WW_CLASS_REMOVED`, `WW_OPACITY`) |
| 17 element sizes | lint `WW_SIZE` |
| 18 never blank content | render check `hidden-text`, and judgment |
| 26 edges line up | render check `near-tangent`, and judgment |
| 28, 29 phone layouts | render check `overflow`, `small-target`, and judgment |
| Every other rule | judgment |

The eval uses the same line: machine rules score from `machine`, judged rules from `judge`. When a lint or render check rule starts covering a judged rule, the line changes in the same PR, and the case moves from `judge` to `machine`.

Taste, the part only judgment can check, already has a home: The one idea (always loaded, in `SKILL.md`) and `review.md` (the symptom table and fresh-eye review). A top-level `TASTES.md` would be a fourth source beside DESIGN.md, the skill and DECISIONS.md, read by nobody `init` points at. Not proposed.

## Acceptance

- Step 1: `cases.json` covers every rule number and each of the five failures. Baseline results for `skill-none` and `skill-full` (three runs each) are in `docs/vibe-test/` with the run-to-run noise.
- Step 2 ships only if `skill-routed` scores no worse than `skill-full` beyond that noise, on both machine counts and judge totals, and the reference log shows the agent opened the files the case lists in at least most runs. If it scores worse, the split stays in this repository as a reading aid and `init` keeps installing one concatenated file (the build joins the references back).
- `npm test` passes, with the test changes listed below. `init` on an app that has the old single file replaces it and adds the references without a conflict. A second `init` writes nothing.
- The docs page Design skill renders the same groups, rules and closing sections, in the same order, in both languages.

## Changes by file

| Area | Files |
| --- | --- |
| Skill | `skills/werewolf-design/SKILL.md`, `references/*.md`, `evals/*` |
| Catalog | `packages/core/scripts/build-data.mjs`, `src/validate-assets.mjs`, `src/catalog.mjs`, `src/index.mjs` (`getInitAssets`) |
| CLI | `packages/cli/src/commands/init.mjs`, `src/rules.mjs` (Claude target writes the folder) |
| MCP | `packages/mcp`: `get_component` result, new `get_skill_file`, search documents |
| Docs | `apps/docs/lib/docs/skill.ts`; pages that name the file path (`skill.ts`, `agents.ts`, `migration.ts`, EN and VI) mention the folder |
| Eval | `packages/vibe-test/src/variants.mjs`, a file-reading agent in `src/llm.mjs`, `cases.json` loader |
| Tests | `docs-pages.test.tsx`, `element-sizes.test.ts` (size table moves to `size-loading.md`), `catalog.test.mjs`, `build-data.test.mjs`, `init.test.mjs`, `rules.test.mjs`, the packed tarball check |
| Records | `docs/DECISIONS.md`, AGENTS.md repo map row and MCP status row (six tools become seven), DESIGN.md 15 (which points at the skill), the docs page AI agents and MCP (tool list) |

## Order of work

1. Evals and the baseline. No change to the skill. One PR.
2. The split, the catalog shape, `init`, MCP and the docs page, behind a build flag that can still emit one joined file. One PR, with Consumers run by hand since it changes CLI runtime.
3. Run `skill-routed` and decide, using the acceptance numbers. Record the decision.
4. The "Checked by" lines. Can land any time after step 1, independent of the split.

## Not in this spec

- **`platforms/`.** v1 ships React components only; SwiftUI and Compose get tokens and theme. A platform folder now would hold one file. Revisit with v2 native components, when rules like "Element sizes come from twelve classes" need a SwiftUI and a Compose form.
- **New rules or rewording.** Every rule moves word for word.
- **The Pro skill.** Pro screens may ship their own references later; nothing here names them.

## Decisions (Joey, 2026-11-06)

1. The bar for step 2 is enough as written: `skill-routed` no worse than `skill-full` beyond run-to-run noise. The split does not also have to win on narrow cases.
2. `get_component` does not send the skill. One job per tool: components from `get_component`, the skill from `get_skill_file`.
3. No removal of managed files a version no longer ships. Reference paths stay stable instead (see Install).
