# @werewolf-ui/vibe-test

Checks whether AI agents use Werewolf token names correctly, before the names ship. The method follows the idea of Astryx's public token naming vibe tests (naming method only, no code or text reused).

## How a round works

1. **Variants.** `src/variants.mjs` takes the real token set built from `alias.json` and makes variants. Each variant changes exactly one naming decision, so a score gap points at that decision. Values never change.
2. **Blank-slate agents.** For each variant, one agent gets only an alphabetical `--name: value` list (no groups, no hints) and the 10 tasks in `prompts/prompts.json`. It is told it knows no design system.
3. **Linter numbers.** `score` counts per answer: unknown token names, hardcoded colors, hardcoded sizes/radii/durations, text placed on a `color-<hue>` solid (against the rule in DECISIONS.md), and how many real tokens the theme task overrides. Set `WOLF_LINT="npx werewolf-ui lint --json"` once the CLI ships and its output is attached too.
4. **Blind judges.** 3 judges get every variant behind letters (P, Q, R...), with a rotated mapping so no variant sits in the same slot twice. Each scores 5 dimensions from 1 to 5 (25 max) and names harmful and helpful tokens.
5. **Report.** `report.md` puts judge averages, spread and linter numbers in one table.

Variants in round 1:

| id | Question |
| --- | --- |
| `baseline` | Current names |
| `bg-ordinal` | `background-page/surface/raised` vs `background` / `-secondary` / `-tertiary` |
| `hue-fill-prefix` | `color-<hue>` vs `color-fill-<hue>`: does a prefix stop text on solids? |
| `icon-split` | Icons share `color-text-<hue>` vs their own `color-icon-<hue>` |
| `status-error` | `danger` vs `error` |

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

Options: `--seed <path>` (default `tokens/fixtures/seed.violet.json`), `--mode dark|light`, `--judges 3`. Steps skip answers that already exist, so a round can resume.

Optional env, sent only when set (many reasoning models reject a non-default temperature):

| Env | Applies to |
| --- | --- |
| `VIBE_TEMPERATURE` / `VIBE_JUDGE_TEMPERATURE` | `temperature` for agents / judges. On a 400 that mentions temperature, the call retries once without it. |
| `VIBE_REASONING_EFFORT` / `VIBE_JUDGE_REASONING_EFFORT` | `reasoning_effort` (e.g. `none`, `low`, `medium`, `high`) for agents / judges |
| `VIBE_PRICES` | JSON price overrides in USD per 1M tokens, e.g. `{"my-model":{"input":1,"cachedInput":0.1,"output":5}}` |

Every API call appends one line to `<out>/usage.jsonl` (step, variant, prompt id, judge number, model, raw `usage`). `report` adds a token and estimated cost table to `report.md` and prints the total. Prices live in `src/pricing.mjs` (OpenAI standard rates as of 2026-10-04). Cache writes count at 1.25x input; long-context surcharges are not modeled, so the cost is an estimate. Do a 1-prompt smoke test first, then check `usage.jsonl` before a full round.

`runs/` is git-ignored. Copy a finished `report.md` to `docs/vibe-test/<date>.md` when the team acts on it.

## Limits

- The CSS reader in `score.mjs` is a heuristic for agent snippets, not a parser. Treat linter numbers as signals, and read the answers when a number looks off.
- One run per variant is noisy. Repeat a round (new `--out`) before changing a name on a small gap.
