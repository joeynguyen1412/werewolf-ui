# Werewolf UI benchmark (AXIS)

Measures how well AI coding agents build real screens with Werewolf UI, using [AXIS](https://axis.run) (`@netlify/axis`, pinned to `1.21.0`). Roadmap milestone M1.1: the benchmark kit. The first real measurement (baseline) is M1.2.

Three agents, three configs, four screens:

| | |
| --- | --- |
| Agents | Claude Code (built-in `claude-code` adapter), Antigravity (`agy` CLI, custom adapter), Grok (Grok Build `grok` CLI, custom adapter). The deprecated Gemini CLI adapter is not used. |
| Config A | Plain Tailwind. No Werewolf UI. |
| Config B | Werewolf UI set up (tokens, CSS, `werewolf-ui` CLI installed), no skill, no MCP, no agent rules. |
| Config C | B plus the `werewolf-design` skill, the Werewolf MCP server and a `npx werewolf-ui lint --fix` step in the prompt. |
| Screens | `login-form`, `filterable-table`, `settings-page`, `dashboard-cards` (`scenarios/`). |
| Runs | `--runs 3` (settings.runs). AXIS needs an odd number. |

A scenario file is one screen. Its three variants (`@cfg-a`, `@cfg-b`, `@cfg-c`) differ only in prompt frame, workspace setup, skill and MCP. The judge rubric is the same in all three, so Goal Achievement is comparable across configs. A profile in `axis.config.json` picks one config.

## What each run does

1. `beforeAll` runs `scripts/stage.mjs`: installs `werewolf-ui@0.1.0-beta.7` into `.axis/stage/cli` and stages the design skill exactly as `npx werewolf-ui init` installs it for that version (`.axis/stage/skills/werewolf-design`, without the repo's `evals/`).
2. `setup` runs `scripts/prepare-workspace.mjs <a|b|c>`: copies `starter/` (Vite 6, React 19.3, Tailwind 4.3, TypeScript 5.9, the versions the repo's consumer gate uses), runs `npm ci`, for B and C installs `werewolf-ui@0.1.0-beta.7` and runs `init` (then removes the `AGENTS.md` and skill files it writes, so B and C differ exactly there), and commits a `baseline` in a fresh git repo.
3. The agent gets the prompt. C also gets the skill and the `werewolf` MCP server (`node ./node_modules/werewolf-ui/dist/cli.mjs mcp`) through AXIS.
4. `teardown` runs `scripts/measure.mjs`: typecheck, build, and counts over the files the agent wrote (hard-coded colors, Tailwind palette classes, arbitrary values, inline styles, Werewolf components used) plus `werewolf-ui lint` errors on those files. It is printed in the report and saved as the artifact `axis-measure.json`. The lint count is a reference in A, which has no Werewolf tokens by design.
5. AXIS scores the transcript. `judging.agents` lists all three agents in order, so an agent is never judged by itself (AXIS picks the first agent in the list whose adapter name differs from the one under test: Claude Code is judged by Antigravity, Antigravity and Grok by Claude Code). AXIS compares adapter names, not CLIs, so `claude-code-judge` counts as a different agent from `claude-code` while running the same Claude Code CLI. See the judge wrapper below.

## Judge wrapper

AXIS starts the Claude Code judge with the environment of the machine that runs the benchmark, and without an isolated `CLAUDE_CONFIG_DIR`. If `~/.claude/settings.json` or the shell sets `ANTHROPIC_MODEL` or an `ANTHROPIC_DEFAULT_*_MODEL` variable to a model that does not exist, every judge reply is a CLI error and the score is withheld.

`claude-code-judge` (`adapters/claude-code-judge.mjs`) fixes that. It removes those model variables from the judge's environment and points `CLAUDE_CONFIG_DIR` at the judge's temporary home, so the judge reads no personal Claude settings. It saves every raw judge reply under `axis/.axis/judge-raw/` (git-ignored): the stream as `.ndjson`, the text as `.reply.txt`, and `.meta.json` with `is_error` and the subtype. An error result from the CLI becomes a failed judge run that names the CLI's reason. The smoke profile is judged by this wrapper.

The main `judging.agents` list still names `claude-code`, so the configs a, b and c judge Antigravity and Grok runs without the wrapper. Naming the wrapper first in that list would make Claude Code judge its own runs. Placing it after Antigravity keeps the rule but makes Antigravity the judge of Grok runs, which is a change of method, so it waits for a decision (see `docs/DECISIONS.md`, 2026-12-07 AXIS judge wrapper).

## Setup

Node 20 or newer. From this folder:

```bash
npm install
npm test                     # adapters and config, against fake CLIs. No keys, no spend.
```

Sign in to each agent once on the machine that runs the benchmark:

| Agent | Sign-in |
| --- | --- |
| Claude Code | `claude login`, or set `ANTHROPIC_API_KEY`. |
| Antigravity | Run `agy` interactively once to confirm it works. AXIS gives every run its own HOME, and `agy` keeps a signed-in session in the OS keyring, which that HOME does not reach. The adapter therefore uses the documented API key mode (`modelProvider: gemini` in the run's `settings.json`) and requires `GEMINI_API_KEY` ([install and auth](https://antigravity.google/docs/cli/install/)). |
| Grok | `grok login` once (the adapter copies `~/.grok/auth.json` into the run's `GROK_HOME`), or set `XAI_API_KEY`. |

Binaries come from `PATH`. Override with `AGY_BIN` or `GROK_BIN`.

## Run

Free check of everything around the agents (profiles, setup, skill, MCP wiring, teardown, artifacts), with a fake agent that never calls a model:

```bash
npx axis run --profile selftest --no-score -s login-form
```

Smoke test, one real run (Claude Code, `login-form@cfg-a`, `--runs 1`). This is the first paid run:

```bash
npx axis run --profile smoke
npx axis reports latest
npx axis reports latest --html
```

One config for all three agents, three runs each (4 screens x 3 agents x 3 runs = 36 agent runs, plus 4 judge calls per run):

```bash
npx axis run --profile config-a
npx axis run --profile config-b
npx axis run --profile config-c
```

Limits live in `axis.config.json`: 25 minutes and 3,000,000 tokens per run, concurrency 4. Raise the tokens limit if reports show runs cut off by it. Even the smallest real profile spends money on three vendors' tokens, so run `smoke` first.

Narrow a run with `-s <screen>` or `-a <agent>`, for example `npx axis run --profile config-c -a grok -s login-form`.

## Reading the result

`npx axis reports <id> <scenario>` shows one scenario with its four scores (Goal Achievement 40, Environment 20, Service 20, Agent 20). With 3 runs the headline is the median run, with the spread and a reliability fraction beside it. The measured numbers from step 4 are under each run's teardown output.

For M1.2: once a report is the baseline you accept, `npx axis baseline set`, then later `npx axis run ... --compare-baseline`.

The models are pinned in `axis.config.json`, so a vendor's default model change does not look like a score change:

- Claude Code: `claude-sonnet-5-5`.
- Antigravity: `gemini-4-hydrogen-medium`. It runs in Gemini key mode (`modelProvider: gemini`, `GEMINI_API_KEY`), not in the signed-in Antigravity session.
- Grok: `grok-4.7`, the Grok CLI default.

Each judge entry in `judging.agents` names the same model as the agent on its CLI. AXIS picks a judge by the `agent` field, so a judge object still never judges its own runs. To change a model, change the agent entry and its judge entry together.

## Not verified yet

Nothing here has been run against the real agents (that costs money and needs the sign-ins above). Verified: the AXIS config and profiles load, the full pipeline passes with the fake agent, and the two adapters parse the output formats the vendors document (tests use fake CLIs that print those formats and check the arguments and per-run config). To confirm on the first real run:

- Antigravity: that `GEMINI_API_KEY` mode behaves like the signed-in account for your plan, and that `agy` starts the MCP server from the run's workspace (the adapter writes absolute paths to the workspace for MCP and skills, in `~/.gemini/config/` of the run's HOME).
- Grok: that `grok -p ... --output-format streaming-json` and `--always-approve` behave as documented in headless mode on your installed version.
- Claude Code: that its MCP server starts in the workspace (the built-in adapter writes the relative path as is).
- Judging: that AXIS drives the custom adapters as judges the same way it drives them as agents (the judge for most runs is Antigravity or Claude Code, so both need working sign-ins for any scored run).

## Keeping it current

- `scripts/lib.mjs` holds `WEREWOLF_UI_VERSION`. Bump it when a new beta is published; a different version changes what all three configs measure.
- Scenario prompts and rubrics are plain JSON in `scenarios/`. Keep the rubric the same across the three variants of a screen (a test checks it).
- `.axis/` (reports, caches, staged CLI) is git-ignored.
