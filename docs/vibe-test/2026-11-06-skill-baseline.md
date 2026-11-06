# Design skill eval: baseline (2026-11-06)

Step 1 of [docs/specs/2026-11-06-design-skill-structure-design.md](../specs/2026-11-06-design-skill-structure-design.md). Cases: `skills/werewolf-design/evals/cases.json` (12 cases, every rule 1 to 31). Variants `skill-none` and `skill-full`, three runs each.

## Setup

- A third-party OpenAI-compatible model gateway. Agent `glm/glm-5.2` (responses report `glm-5.3`), the agent of round 2. The judge is a model from a different vendor than the agent; its id stays in the git-ignored run script (`packages/vibe-test/runs/run-agi.sh`). 3 judges per case.
- The round 2 judge model was not reachable through the gateway on this day (upstream authentication errors on that vendor's models), so the judge differs from round 2. Scores here compare with each other, not with round 2.
- `WOLF_LINT` was the built CLI's `lint --json`. Render findings were not run: the harness has no running page.
- `skill-full` is the joined skill from branch `docs/design-skill-structure`, not the single file on `main`. Its sections and rules are the same as the pre-split file, word for word; the only difference is the `Checked by:` line under each rule title.
- The gateway closed many long HTTP/2 streams (`NGHTTP2_PROTOCOL_ERROR`, `terminated`). Each run was resumed into the same folder until complete; the harness keeps finished answers and judge files, so no answer was generated twice. Run 2's judging finished with concurrency 1.

## Results

| Variant | Run 1 | Run 2 | Run 3 | Mean |
| --- | --- | --- | --- | --- |
| skill-none, judge yes % (judge spread) | 47.62 (7.14) | 46.83 (11.9) | 41.27 (2.38) | 45.24 |
| skill-full, judge yes % (judge spread) | 87.3 (4.76) | 88.89 (2.38) | 82.54 (2.38) | 86.24 |
| skill-none, invalid classes | 4 | 9 | 4 | |
| skill-full, invalid classes | 1 | 2 | 2 | |

Numeric spacing, palette classes and lint hits were 0 in every run for both variants.

Run-to-run noise in judge average (mean / max over the two variants): run 1 vs 2 is 1.19 / 1.59, run 1 vs 3 is 5.55 / 6.35, run 2 vs 3 is 5.95 / 6.35. The bar for step 2 is therefore about 6 points: `skill-routed` passes if its mean is within about 6 points of `skill-full`'s 86.24.

Judge yes % per case, mean of the three runs:

| Case | skill-none | skill-full |
| --- | --- | --- |
| `review-delete-dialog` | 11 | 100 |
| `button-loading` | 67 | 100 |
| `billing-overview` | 44 | 78 |
| `sign-in-ai` | 67 | 100 |
| `share-menu` | 31 | 82 |
| `featured-plan` | 85 | 100 |
| `settings-form` | 61 | 93 |
| `phone-filters` | 47 | 94 |
| `article-cover` | 59 | 59 |
| `invoice-table-phone` | 29 | 71 |
| `tabs-pending` | 22 | 100 |
| `preview-dialog` | 7 | 70 |

## Reading

- The skill roughly doubles the judged rule-following, 45 to 86, far above the noise.
- `article-cover` does not move with the skill (59 both ways). Its rules (image space and fade-in, opacity roles) are either unclear to the agent or the judge questions don't separate them. Look at its answers before step 3.
- Lint hits are 0 for both variants, so the machine column does not separate them yet. Either the cases' lint codes rarely fire on generated TSX, or the answers are scanned in a way lint skips. Check one answer by hand before relying on that column.

## Not done

- `skill-router` and `skill-routed` (step 3).
- Render findings.
