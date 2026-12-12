# AXIS M1.2 baseline on werewolf-ui 0.1.0-beta.9 (2026-12-12)

First complete M1.2 baseline measurement of `werewolf-ui@0.1.0-beta.9` across `config-a`, `config-b`, and `config-c` using the AXIS kit (`axis/`, `@netlify/axis` `1.21.0`).

## Setup

- Repository revision: `07b96b2a` (`main`, PR #592).
- Package under test: `werewolf-ui@0.1.0-beta.9` (staged from npm into `axis/.axis/stage/`).
- Scenarios (`axis/scenarios/`): `dashboard-cards`, `filterable-table`, `login-form`, `settings-page`, 3 runs per pair (`--runs 3`, concurrency 4, limits 10 minutes and 3,000,000 tokens per run).
- Configs:
  - `config-a` (`*@cfg-a`): plain Tailwind, no Werewolf UI.
  - `config-b` (`*@cfg-b`): Werewolf UI installed (`tokens`, CSS, CLI), no `werewolf-design` skill, no MCP server, no `AGENTS.md`.
  - `config-c` (`*@cfg-c`): `config-b` plus the `werewolf-design` skill, the Werewolf MCP server, and `npx werewolf-ui lint --fix` in the prompt.
- Agents and models (pinned in `axis/axis.config.json`):
  - `claude-code`: `claude-sonnet-5-5` (Claude Code 2.1.341, `claude.ai` OAuth session).
  - `antigravity`: `gemini-4-hydrogen-medium` (`AGY_AUTH=account`, macOS Keychain link).
  - `gpt`: `gpt-6.2-sol` (`codex exec`, `model_reasoning_effort="medium"`, `image_generation` disabled, ChatGPT account).
- Cross-judging (`judging.agents`): `antigravity` judges `claude-code` and `gpt`; `claude-code-judge` (`claude-sonnet-5-5`) judges `antigravity`.
- Pre-checks: `npm test` in `axis/` passed 46/46; `npx axis run --profile selftest --no-score -s login-form` passed 3/3 on macOS (report `2026-12-12-053547`), closing the macOS selftest item from PR #592.
- Local report IDs (git-ignored under `axis/.axis/reports/`):
  - `config-a`: `2026-12-12-060437` (`1379.2s`)
  - `config-b`: `2026-12-12-062837` (`1806.6s`)
  - `config-c`: `2026-12-12-112437` (`1971.0s`)

## Results by config and agent

Mean AXIS score (0-100) and sub-scores across the 4 scenarios per agent, plus run pass rate, mean duration across passed runs, and reported USD cost (account-mode agents report no per-call USD cost):

| Config | Agent | AXIS | Goal | Env | Svc | Agent | Passed | Mean dur | Cost |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `config-a` | `claude-code` | 97.8 | 99.3 | 95.3 | 100.0 | 96.0 | 12/12 | 35.9s | $1.62 |
| `config-a` | `antigravity` | 94.3 | 88.3 | 100.0 | 100.0 | 94.5 | 12/12 | 54.3s | (account) |
| `config-a` | `gpt` | 94.8 | 96.0 | 90.8 | 98.8 | 92.8 | 12/12 | 259.4s | (account) |
| `config-b` | `claude-code` | 97.5 | 99.3 | 93.5 | 100.0 | 94.5 | 12/12 | 66.9s | $2.81 |
| `config-b` | `antigravity` | 93.5 | 89.0 | 100.0 | 96.3 | 92.8 | 12/12 | 91.7s | (account) |
| `config-b` | `gpt` | 97.0 | 100.0 | 92.5 | 100.0 | 93.0 | 12/12 | 289.1s | (account) |
| `config-c` | `claude-code` | 96.8 | 99.5 | 93.5 | 95.5 | 95.0 | 12/12 | 56.8s | $3.45 |
| `config-c` | `antigravity` | 94.3 | 91.5 | 100.0 | 97.0 | 91.3 | 12/12 | 90.7s | (account) |
| `config-c` | `gpt` | 96.0 | 100.0 | 91.8 | 95.8 | 93.0 | 11/12 | 307.9s | (account) |

Config averages reported by AXIS: `96 / 100` for `config-a`, `96 / 100` for `config-b`, and `96 / 100` for `config-c`. In `config-c`, `gpt` on `dashboard-cards` run 3 hit `Scenario time limit reached (10m)`; runs 1 and 2 both scored `96`, giving a 2/3-scored median of `96`.

## Per-scenario AXIS medians

Each cell shows `median (min-max)` across the 3 runs:

| Scenario | Agent | `config-a` | `config-b` | `config-c` |
| --- | --- | --- | --- | --- |
| `dashboard-cards` | `claude-code` | 98 (97-98) | 98 (97-98) | 96 (96-97) |
| `dashboard-cards` | `antigravity` | 94 (94-96) | 94 (92-95) | 94 (93-95) |
| `dashboard-cards` | `gpt` | 96 (96-97) | 97 (94-97) | 96 (96-96, 2/3) |
| `filterable-table` | `claude-code` | 98 (98-98) | 98 (97-98) | 97 (96-97) |
| `filterable-table` | `antigravity` | 95 (95-96) | 94 (93-95) | 94 (94-96) |
| `filterable-table` | `gpt` | 95 (76-96) | 97 (97-97) | 96 (95-96) |
| `login-form` | `claude-code` | 98 (98-98) | 96 (96-97) | 97 (96-98) |
| `login-form` | `antigravity` | 96 (95-96) | 93 (92-96) | 96 (94-96) |
| `login-form` | `gpt` | 94 (93-95) | 97 (97-97) | 96 (96-97) |
| `settings-page` | `claude-code` | 97 (97-97) | 98 (98-98) | 97 (97-98) |
| `settings-page` | `antigravity` | 92 (91-95) | 93 (93-94) | 93 (93-93) |
| `settings-page` | `gpt` | 94 (92-95) | 97 (97-97) | 96 (96-97) |

## Deterministic hygiene and static measurements

Measured on all authored files under `src/` via `axis/scripts/measure.mjs` and scored with `node scripts/review-code.mjs <reportId> --judge none` (0 LLM tokens). Every run with authored files passed `tsc --noEmit` and `vite build` (`36/36` in `config-a`, `36/36` in `config-b`, `35/35` completed runs in `config-c`).

| Config | Agent | Authored | Hygiene (mean) | Lint err (total / avg) | Hardcoded colors | Palette classes | Arbitrary values | Inline styles | Avg WW comps | Avg lines |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `config-a` | `claude-code` | 12/12 | 50.0 | 1,156 / 96.3 | 12 | 650 | 3 | 3 | 0.0 | 312.0 |
| `config-a` | `antigravity` | 12/12 | 50.0 | 2,831 / 235.9 | 30 | 1,640 | 9 | 0 | 0.0 | 839.7 |
| `config-a` | `gpt` | 12/12 | 50.0 | 1,703 / 141.9 | 676 | 212 | 912 | 10 | 0.0 | 374.1 |
| `config-b` | `claude-code` | 12/12 | 99.6 | 0 / 0.0 | 0 | 0 | 2 | 1 | 6.8 | 251.9 |
| `config-b` | `antigravity` | 12/12 | 96.9 | 0 / 0.0 | 12 | 0 | 1 | 0 | 8.8 | 576.7 |
| `config-b` | `gpt` | 12/12 | 80.7 | 199 / 16.6 | 17 | 0 | 35 | 6 | 6.6 | 440.1 |
| `config-c` | `claude-code` | 12/12 | 100.0 | 0 / 0.0 | 0 | 0 | 0 | 0 | 8.2 | 211.3 |
| `config-c` | `antigravity` | 12/12 | 100.0 | 0 / 0.0 | 0 | 0 | 0 | 0 | 8.8 | 478.7 |
| `config-c` | `gpt` | 11/12 | 99.5 | 0 / 0.0 | 0 | 0 | 0 | 2 | 8.9 | 314.2 |

Totals across configs:

- `config-a` (36 runs): `5,690` lint errors, `718` hardcoded colors, `2,502` palette classes, `924` arbitrary values, `13` inline styles, mean hygiene `50.0`.
- `config-b` (36 runs): `199` lint errors, `29` hardcoded colors, `0` palette classes, `38` arbitrary values, `7` inline styles, mean hygiene `92.4`, mean `7.4` Werewolf components per run.
- `config-c` (35 completed runs): `0` lint errors, `0` hardcoded colors, `0` palette classes, `0` arbitrary values, `2` inline styles (`gpt` `dashboard-cards` run 1, hygiene `94`; the other 34 completed runs scored `100`), mean hygiene `99.8`, mean `8.6` Werewolf components per run.

## Reading

- AXIS composite score stays at `96 / 100` across `config-a`, `config-b`, and `config-c` because the AXIS Goal Achievement rubric intentionally measures screen functionality, accessibility, and layout parity without grading Werewolf token compliance.
- `Goal Achievement` rises for both `antigravity` (`88.3` in A, `89.0` in B, `91.5` in C) and `gpt` (`96.0` in A, `100.0` in B and C), while `claude-code` stays near ceiling (`99.3` to `99.5`).
- The main differentiation appears in deterministic design-system hygiene (`review-code.mjs`):
  - Moving from plain Tailwind (`config-a`) to Werewolf UI without skill or MCP (`config-b`) cuts lint errors from `5,690` to `199` (all `199` from `gpt`), though all three agents still emit occasional hardcoded colors, arbitrary values, or inline styles.
  - Adding the `werewolf-design` skill, MCP server, and `npx werewolf-ui lint --fix` (`config-c`) brings `werewolf-ui lint` errors, hardcoded colors, palette classes, and arbitrary values to `0` across all 35 completed runs (with `34/35` scoring `100` hygiene), raises component adoption from `7.4` to `8.6` components per run, and reduces authored code size for every agent (`claude-code` `312.0` to `211.3` lines, `antigravity` `839.7` to `478.7`, `gpt` `374.1` to `314.2`).

## Operational findings during the run

- **Stale `.axis/npm-cache`**: After `WEREWOLF_UI_VERSION` bumped to `0.1.0-beta.9`, `stage.mjs` runs `npm install` with `--cache .axis/npm-cache --prefer-offline`. A cache populated before `0.1.0-beta.9` published caused `ETARGET` until `axis/.axis/npm-cache` was cleared.
- **Claude Code Keychain OAuth rotation**: When the `claudeAiOauth` token in macOS Keychain (`Claude Code-credentials`) is already expired before a run starts, the first isolated `CLAUDE_CONFIG_DIR` process consumes the single-use refresh token inside its temporary home, causing subsequent `claude-code` and `claude-code-judge` runs to fail authentication. Starting the suite with a fresh `claude` login (or setting `ANTHROPIC_API_KEY`) prevents this.
- **5-hour plan limits**: Running all three configs back to back in one 5-hour window exhausted both the Claude Pro and ChatGPT 5-hour limits during an initial `config-c` attempt (`2026-12-12-065945`). Running `config-c` cleanly after the 18:00 `+07` reset (`2026-12-12-112437`) completed without rate-limit errors.

## Not done

- Full-code LLM review (`node scripts/review-code.mjs <id> --judge antigravity`) was not run; only deterministic hygiene (`--judge none`) ran across all three configs.
- `operate-page` profile (`settings-page@cfg-c` vs `settings-page@cfg-d`) was not run in this batch.
- `gpt` `dashboard-cards@cfg-c` run 3 timed out at the 10-minute limit (`2/3` scored at `96`).
