# Design skill eval: router and routed (2026-11-07)

Step 3 of [docs/specs/2026-11-06-design-skill-structure-design.md](../specs/2026-11-06-design-skill-structure-design.md). Same cases, gateway, agent (`glm/glm-5.2`), judge (the same different-vendor model, 3 judges) and lint as the [baseline](2026-11-06-skill-baseline.md). Variants `skill-router` (only `SKILL.md` in the prompt) and `skill-routed` (`SKILL.md` plus a `read_file` tool limited to the skill folder), three runs each.

Before these runs the harness dropped tool calls from streamed replies, so `skill-routed` could never open a file. Fixed with a test in `packages/vibe-test` (`foldStream` joins streamed tool call deltas by index). Every number below is from after the fix.

## Results

| Variant | Run 1 | Run 2 | Run 3 | Mean |
| --- | --- | --- | --- | --- |
| skill-none (baseline) | 47.62 | 46.83 | 41.27 | 45.24 |
| skill-full (baseline) | 87.3 | 88.89 | 82.54 | 86.24 |
| skill-router | 50.79 | 60.32 | 53.97 | 55.03 |
| skill-routed | 91.27 | 88.89 | 88.89 | 89.68 |

Judge yes %. Judge spread was 2.38 in every step 3 run. Invalid classes per run: `skill-router` 5, 5, 5; `skill-routed` 4, 2, 1 (baseline `skill-full` 1, 2, 2). Lint hits stayed 0 for every variant.

Judge yes % per case, mean of three runs:

| Case | none | full | router | routed |
| --- | --- | --- | --- | --- |
| `review-delete-dialog` | 11 | 100 | 59 | 100 |
| `button-loading` | 67 | 100 | 44 | 78 |
| `billing-overview` | 44 | 78 | 56 | 89 |
| `sign-in-ai` | 67 | 100 | 74 | 93 |
| `share-menu` | 31 | 82 | 36 | 93 |
| `featured-plan` | 85 | 100 | 100 | 100 |
| `settings-form` | 61 | 93 | 67 | 89 |
| `phone-filters` | 47 | 94 | 53 | 100 |
| `article-cover` | 59 | 59 | 74 | 74 |
| `invoice-table-phone` | 29 | 71 | 49 | 80 |
| `tabs-pending` | 22 | 100 | 33 | 100 |
| `preview-dialog` | 7 | 70 | 7 | 89 |

## References opened

In 27 of 36 `skill-routed` answers the agent opened every reference its case lists. The misses, over three runs:

| Case | Reference not opened | Runs |
| --- | --- | --- |
| `phone-filters` | `references/glass.md` | 3 |
| `article-cover` | `references/size-loading.md` | 3 |
| `featured-plan` | `references/identity.md` | 2 |
| `review-delete-dialog` | `references/surfaces.md` | 1 |

`phone-filters` and `article-cover` miss every time, so the route table does not lead there: a filter sheet on a phone is a floating layer (glass), and an image cover is loading (size-loading), but neither row of the table says so.

## Against the acceptance bar

- The bar: `skill-routed` no worse than `skill-full` beyond the baseline noise (about 6 points). `skill-routed` is 89.68 against 86.24, 3.4 points higher, inside the noise. It passes; it is not shown to be better.
- The reference log: most runs open the listed files (27 of 36). Passes.
- `skill-router` alone (55) is far below `skill-full`: the router without the references is not enough. An agent that can't read files needs the joined file.

## Limits

- `skill-none`/`skill-full` and `skill-router`/`skill-routed` were judged in separate calls, each judge seeing one pair. Yes % is per question, so the pairs compare, but a judge's calibration can differ between calls.
- `button-loading` is the one case where `skill-routed` is clearly below `skill-full` (78 against 100). One narrow case, three runs: worth a look, not a conclusion.
- One agent model. An agent that reads files less eagerly than this one would score closer to `skill-router`.
- Lint never fired, so the machine column says nothing yet. Render findings were not run.
