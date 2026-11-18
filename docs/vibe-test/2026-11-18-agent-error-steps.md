# Agent error steps (2026-11-18)

Prompt 1 of [docs/plans/2026-11-18-agent-prompts.md](../plans/2026-11-18-agent-prompts.md). For each time an agent got UI wrong, this names the one step where the fix belongs. Read only: no skill, MCP or component changed, no UI scored, no model called.

## Sources

- [2026-11-06-skill-baseline.md](2026-11-06-skill-baseline.md) and [2026-11-07-skill-routed.md](2026-11-07-skill-routed.md).
- `skills/werewolf-design/evals/cases.json` (12 cases).
- `packages/vibe-test/runs/` was not on this machine, so no judge files were read. Per question judge answers and the invalid class names live only there.
- The 12 fixed intents, run through the MCP `search` handler locally (`toolHandlers` from `packages/mcp/src/server.mjs` over the built `packages/core/data/manifest.json`, web platform, no remote registry index loaded, so screens, effects and motion pieces from other registries are not in these results).

## Steps

| Step | Count | Example case ids | Source |
| --- | --- | --- | --- |
| search | 9 | `billing page`, `delete confirm`, `chat thread` | intent run below, current `main` |
| get_component | 0 | none | all 25 examples the SKILL.md table names exist in `get_component` |
| skill file not read | 9 | `phone-filters` (3), `article-cover` (3), `featured-plan` (2), `review-delete-dialog` (1) | 2026-11-07 report, `skill-routed`, 3 runs |
| missing token, value invented | 0 | none | see Not assigned |
| lint or check_page not run | 0 | none | see Not assigned |
| wrong component or size | 0 | none | see Not assigned |

Total assigned: 18.

## Which step leads

Search and skill file are tied at 9, and they count different things. The 9 skill misses are references the agent did not open in 36 `skill-routed` answers on 2026-11-07. They were measured before the route rows that now name a phone filter sheet, covers and a featured item were added to SKILL.md (same PR, #317), and there has been no run since. The 9 search misses are measured on current `main`. Read that way, search leads on current evidence, and the next step is the `search` tool description and the index. If a fresh `skill-routed` run still misses `glass.md` and `size-loading.md`, skill leads instead, and the next step is the router.

Why search misses: every query word has to appear in an item's text, and ties sort by kind and then name. Words people use for a screen ("page", "confirm", "thread", "list", "card", "upload", "onboarding") are not in the matching component's text, so the only hit is often `SKILL.md`, which contains every word of its own route table. In `data table` the right component, Table, is fourth, after Chart, List and SortableList, because all four score 1.

## Per intent

"Correct group" is yes when any result is a component from the row the SKILL.md table points to. "Read" is the SKILL.md "Which file to read" row that matches; the screen row is `layout.md`, `spacing.md`, `surfaces.md`, `type.md`, `size-loading.md`, `motion.md`. Size is the `size` prop set in that example's code in `get_component`; "default" means the example sets none.

| Intent | First search result | Correct group in results | Read | Start from (component, size) |
| --- | --- | --- | --- | --- |
| billing page | `SKILL.md` (only result) | no | screen row | Sidebar "Inset layout", DataTrend "Inside a card", then the closest Chart form; default |
| settings form | component `sheet` | no (Field, Switch, RadioGroup absent) | screen row | Field "Default" and "With an error", Switch "With a description", RadioGroup "Cards"; default |
| empty chart | `SKILL.md` (only result) | no | one component row (`size-loading.md`, `motion.md`) | EmptyState "First use" and "Filtered results"; default |
| sign in | component `logo` | yes | screen row, plus `identity.md` (logos) | Logo "Sign-in options"; `lg` |
| delete confirm | no results | no | float row (`surfaces.md`, `motion.md`, `glass.md`) | AlertDialog "Delete project"; default |
| data table | component `chart` | yes, Table is 4th | screen row | Table "Invoices", Input "Clearable search", Select "Default", Table "No results" and "Next page loading"; default |
| chat thread | no results | no | screen row | MessageList "Conversation" and "Assistant thinking", Composer "Message"; Composer `sm`, others default |
| onboarding checklist | `SKILL.md` (only result) | no | screen row | Checklist "Getting started", Stepper "Checkout"; default |
| file upload in a side panel | `SKILL.md` (only result) | no | float row (a sheet) | Sheet "Edit details", FileUpload "In a side panel"; FileUpload `sm`, Sheet default |
| first load of a card | `SKILL.md` (only result) | no | loading row (`size-loading.md`) | Skeleton "A card loading"; default |
| command palette | component `command` | yes | float row (a dialog) | Command "In a dialog"; default |
| invoice list | `SKILL.md` (only result) | no | screen row | Table "Invoices", Input "Clearable search", Select "Default", Table "No results" and "Next page loading"; default |

Search does not find the right group for: billing page, settings form, empty chart, delete confirm, chat thread, onboarding checklist, file upload in a side panel, first load of a card, invoice list.

## Not assigned

These are in the sources but cannot be given one step without the run files:

- Invalid classes: `skill-routed` 4, 2, 1; `skill-full` 1, 2, 2; `skill-router` 5, 5, 5; `skill-none` 4, 9, 4. The reports do not name the classes, so a missing token cannot be told apart from a misspelled existing class.
- Judge "no" answers per case (for example `button-loading` at 78 in `skill-routed` against 100 in `skill-full`). The reports give a percentage per case, not the failed question, so a step cannot be named.
- Lint and render: the agent in the harness had no lint or `check_page` tool, lint hits were 0 for every variant, and render findings were not run. Not running lint is a harness gap here, not an agent error.
- `skill-router` scoring 55: that variant cannot open files by design, so it is not counted as the agent skipping a file.

## Later the same day

After this report was written, [#434](https://github.com/joeynguyen1412/werewolf-ui/pull/434) landed on `main` (`7b9d4c8`). That change made the same 12 intents find the right component group in 12 of 12, up from 3 of 12 in the table above. The counts and per-intent rows in this report stay the measurements from before that merge. They are not rewritten.
