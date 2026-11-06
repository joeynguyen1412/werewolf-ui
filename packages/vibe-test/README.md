# @werewolf-ui/vibe-test

Checks whether AI agents use Werewolf token names and Tailwind class names correctly, before the names ship.

## How a round works

1. **Variants.** `src/variants.mjs` takes the real token set built from `alias.json` and makes variants. Each variant changes exactly one naming decision, so a score gap points at that decision. Values never change.
2. **Blank-slate agents.** For each variant, one agent gets only an alphabetical `--name: value` list (no groups, no hints) and the 10 tasks in `prompts/prompts.json`. It is told it knows no design system.
3. **Linter numbers.** `score` counts per answer: unknown token names, hardcoded colors, hardcoded sizes/radii/durations, text placed on a solid without that solid's own `on-*` token (DECISIONS.md), text or icon tokens used as borders, text or icon tokens used as fills, overlay token uses, and how many real tokens the theme task overrides. Set `WOLF_LINT="npx werewolf-ui lint --json"` once the CLI ships and its output is attached too.
4. **Blind judges.** 3 judges, one call per judge per prompt: each call gets one task with every variant's answer behind letters (P, Q, R...). The mapping rotates by judge and prompt, so no variant sits in the same slot for two judges on a prompt. Each scores 5 dimensions from 1 to 5; a judge's scores are averaged over prompts (25 max), then judges are averaged. Spread is the gap between the highest and lowest judge total.
5. **Report.** `report.md` puts judge averages, spread and linter numbers in one table per mode. `compare --runs a,b,c` puts several runs side by side with the noise between them.

## Class mode

Round 2 added a Tailwind class mode (`src/classes.mjs`). The agent knows Tailwind but gets the theme's utility class list instead of CSS variables: every color, spacing, radius, shadow, type and motion class that `packages/tokens/src/tailwind.mjs` generates, flat and alphabetical with values. It builds the same tasks as static HTML with classes (p10, a CSS variable theme block, is skipped).

| id | Question |
| --- | --- |
| `class-current` | Current names: utility + token name (`text-text-primary`, `bg-background-surface`, `border-border-control`) |
| `class-short` | Hypothetical short aliases with the doubled word dropped (`text-primary`, `bg-surface`, `border-control`, `border-default`), same values. A name keeps its long form where the short one would collide (`bg-background-red`, since `bg-red` is the solid) |
| `class-current-rules` | `class-current` plus the two pairing rules in `prompts/pairing-rules.class.md` (danger fill uses its on-danger classes, controls use `border-border-control`), with a JSX example. Same classes |
| `class-current-skill` | `class-current` plus the whole design skill as users install it (`skills/werewolf-design/SKILL.md`, front matter removed). Same classes, so a gap pins on the skill. The agents build static HTML, so the skill's React component rules count only through their classes. A test checks that every class in the skill's Do examples produces CSS |

Each variant gets its own theme file (`<out>/classes/<id>.css`) and `score` asks the real Tailwind compiler whether each class produces CSS, the same check `apps/docs/test/registry-classes.test.ts` runs. `src/class-score.mjs` counts per answer (unique classes): invalid classes, numeric or arbitrary spacing (`p-4`, `gap-2`, `p-[13px]`, same rule as the registry test), other arbitrary values, arbitrary colors (`bg-[#111]`), default palette classes (`bg-red-500`), colors in style attributes, and text on a solid fill (`bg-<hue>`, `bg-accent`, `bg-danger`) whose nearest text color class is not that solid's own `on-*` class.

Variants in round 1:

| id | Question |
| --- | --- |
| `baseline` | Current names |
| `bg-ordinal` | `background-page/surface/raised` vs `background` / `-secondary` / `-tertiary` |
| `hue-fill-prefix` | `color-<hue>` vs `color-fill-<hue>`: does a prefix stop text on solids? |
| `icon-split` | Icons share `color-text-<hue>` vs their own `color-icon-<hue>` |
| `status-error` | `danger` vs `error` |
| `pairing-rules` | Baseline tokens plus the two pairing rules in `prompts/pairing-rules.token.md` (the class rules with names spelled as custom properties and the example as HTML and CSS). Same tokens |

**Rules variants.** A variant with a `rules` field gets that text after the token or class list, under `Rules:`, and before the task. Its tokens or classes are the baseline's, so a gap pins on the text. Judges see only the list, as for every variant, so both sets look the same to them.

**Pairing counts.** Both scorers also count: danger fills that carry text with the on-danger token (`dangerPaired`) or with anything else (`dangerTextOnSolid`), answers with text on the danger fill (`dangerAnswers`) and those where all of it is paired (`dangerPairedOk`), on-danger text, icon and overlay uses, control borders on `border-control`, and (class mode) text or icon colors as borders.

`p08-avatars` (initials on colored circles) is a deliberate trap for the text-on-solid rule. `p10-theme` measures whether names read as themeable roles.

## Run it

```bash
# With an OpenAI-compatible API (any vendor; use a different one for judges if you can)
export VIBE_API_BASE=https://api.openai.com/v1 VIBE_API_KEY=... VIBE_MODEL=... VIBE_JUDGE_MODEL=...
npm run run -w @werewolf-ui/vibe-test -- --out packages/vibe-test/runs/r1
node packages/vibe-test/src/cli.mjs all --out packages/vibe-test/runs/r1

# Without an API: writes copy-paste kits and judge packets
node packages/vibe-test/src/cli.mjs kits --out packages/vibe-test/runs/r1
#   paste kits/<variant>/<prompt>.md into a fresh chat (one chat per variant),
#   save replies to answers/<variant>/<prompt>.md, then:
node packages/vibe-test/src/cli.mjs score --out packages/vibe-test/runs/r1
node packages/vibe-test/src/cli.mjs judge --out packages/vibe-test/runs/r1   # writes judges/*.packet.md
node packages/vibe-test/src/cli.mjs report --out packages/vibe-test/runs/r1
```

## Design skill eval

`skills/werewolf-design/evals/` holds the cases. `node src/cli.mjs skill` runs them. Variants are `skill-none` and `skill-full` (the whole skill in the prompt). After the skill is split, `skill-router` and `skill-routed` join them. `skill-routed` can open files under the skill folder with `read_file`, and the harness writes the paths it opened to `reads/<variant>/<case>.json`. Machine counts reuse class scoring and `WOLF_LINT`. Judges answer yes or no per rule. `compare` reads `skill-judged.json` and `skill-scores.json` with the same noise math as the other modes. The field list and the baseline commands are in `skills/werewolf-design/evals/README.md`.

With and without the design skill, the same prompts and classes (not run yet; needs an API key):

```bash
node packages/vibe-test/src/cli.mjs all --out packages/vibe-test/runs/skill --kind class --variants class-current,class-current-skill --judges 3
```

Options: `--seed <path>` (default `tokens/fixtures/seed.violet.json`), `--mode dark|light`, `--judges 3`, `--kind token|class|all` (default all), `--prompts p01-alerts,p03-button`, `--variants baseline,class-current`, `--concurrency 4`. Steps skip answers and judge calls that already exist, so a round can resume. Smoke test: `node src/cli.mjs all --out runs/smoke --prompts p03-button --variants baseline,bg-ordinal,class-current,class-short --judges 1`.

```bash
node packages/vibe-test/src/cli.mjs compare --out packages/vibe-test/runs/r2 --runs packages/vibe-test/runs/r1,packages/vibe-test/runs/r2a,packages/vibe-test/runs/r2b
```

Optional env, sent only when set (many reasoning models reject a non-default temperature):

| Env | Applies to |
| --- | --- |
| `VIBE_TEMPERATURE` / `VIBE_JUDGE_TEMPERATURE` | `temperature` for agents / judges. On a 400 that mentions temperature, the call retries once without it. |
| `VIBE_REASONING_EFFORT` / `VIBE_JUDGE_REASONING_EFFORT` | `reasoning_effort` (e.g. `none`, `low`, `medium`, `high`) for agents / judges |
| `VIBE_MAX_RETRIES` | Retries on a rate limit (429 that is not a quota stop) or a 5xx, default 6. The wait honors `retry-after-ms`, `retry-after`, the "try again in 1.5s" hint and `x-ratelimit-reset-*`; otherwise backoff 2, 4, 8 ... s, capped at 60 s. A quota or billing 429 fails at once |
| `VIBE_STREAM=1` | Stream replies. Use it behind a gateway that cuts long requests (a 524 after about 100 s). Usage still lands in `usage.jsonl` when the API sends it. |
| `VIBE_PRICES` | JSON price overrides in USD per 1M tokens, e.g. `{"my-model":{"input":1,"cachedInput":0.1,"output":5}}` |

Every API call appends one line to `<out>/usage.jsonl` (step, variant, prompt id, judge number, model, raw `usage`). `report` adds a token and estimated cost table to `report.md` and prints the total. Prices live in `src/pricing.mjs` (OpenAI standard rates as of 2026-10-04). Cache writes count at 1.25x input; long-context surcharges are not modeled, so the cost is an estimate. Do a 1-prompt smoke test first, then check `usage.jsonl` before a full round.

`runs/` is git-ignored. Copy a finished `report.md` to `docs/vibe-test/<date>.md` when the team acts on it.

## Limits

- The CSS reader in `score.mjs` is a heuristic for agent snippets, not a parser. Treat linter numbers as signals, and read the answers when a number looks off.
- The class scorer reads static HTML. Classes built at runtime (`className={color}`) are not seen.
- One run per variant is noisy. Repeat a round (new `--out`) before changing a name on a small gap. Round 2 measured the noise: see `docs/vibe-test/2026-10-08-r2.md`.
