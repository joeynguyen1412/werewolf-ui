# Werewolf UI benchmark (AXIS)

Measures how well AI coding agents build real screens with Werewolf UI, using [AXIS](https://axis.run) (`@netlify/axis`, pinned to `1.21.0`). Roadmap milestone M1.1: the benchmark kit. The first real measurement (baseline) is M1.2.

Three agents, three configs, four screens:

| | |
| --- | --- |
| Agents | Claude Code (built-in `claude-code` adapter), Antigravity (`agy` CLI, custom adapter), GPT (OpenAI Codex `codex` CLI, custom adapter `gpt`). Grok (Grok Build `grok` CLI, custom adapter) is kept for its own `grok` profile, outside configs a, b and c. The deprecated Gemini CLI adapter is not used. |
| Config A | Plain Tailwind. No Werewolf UI. |
| Config B | Werewolf UI set up (tokens, CSS, `werewolf-ui` CLI installed), no skill, no MCP, no agent rules. |
| Config C | B plus the `werewolf-design` skill, the Werewolf MCP server and a `npx werewolf-ui lint --fix` step in the prompt. |
| Config D | `settings-page` only. C plus the MCP tool `operate_page`: the prompt asks the agent to mount `AgentBridge`, start the dev server and check the screen through it. See Measuring operate_page below. |
| Screens | `login-form`, `filterable-table`, `settings-page`, `dashboard-cards` (`scenarios/`). |
| Runs | `--runs 3` (settings.runs). AXIS needs an odd number. |

A scenario file is one screen. Its three variants (`@cfg-a`, `@cfg-b`, `@cfg-c`) differ only in prompt frame, workspace setup, skill and MCP. The judge rubric is the same in all three, so Goal Achievement is comparable across configs. A profile in `axis.config.json` picks one config.

## What each run does

1. `beforeAll` runs `scripts/stage.mjs`: installs `werewolf-ui@0.1.0-beta.9` into `.axis/stage/cli` and stages the design skill exactly as `npx werewolf-ui init` installs it for that version (`.axis/stage/skills/werewolf-design`, without the repo's `evals/`).
2. `setup` runs `scripts/prepare-workspace.mjs <a|b|c>`: copies `starter/` (Vite 6, React 19.3, Tailwind 4.3, TypeScript 5.9, the versions the repo's consumer gate uses), runs `npm ci`, for B and C installs `werewolf-ui@0.1.0-beta.9` and runs `init` (then removes the `AGENTS.md` and skill files it writes, so B and C differ exactly there), and commits a `baseline` in a fresh git repo.
3. The agent gets the prompt. C also gets the skill and the `werewolf` MCP server (`node ./node_modules/werewolf-ui/dist/cli.mjs mcp`) through AXIS.
4. `teardown` runs `scripts/measure.mjs`: typecheck, build, and counts over the files the agent wrote (hard-coded colors, Tailwind palette classes, arbitrary values, inline styles, Werewolf components used) plus `werewolf-ui lint` errors on those files. It is printed in the report and saved as the artifact `axis-measure.json`. The lint count is a reference in A, which has no Werewolf tokens by design. Every scenario also saves `src/**` as artifacts, so the report and the judge see every file under `src/`, also files the agent puts outside `src/screens/` (such as mock data in `src/data/`). AXIS matches the globs against paths relative to the workspace root, so `node_modules/` and `dist/` at the root are not saved. In B and C the files that `init` and `add` write (`src/components/ui/`, `src/lib/`) are saved too.
5. AXIS scores the transcript. `judging.agents` lists `antigravity`, `claude-code-judge`, and `gpt` in order, so an agent is never judged by itself (Claude Code and GPT are judged by Antigravity; Antigravity is judged by `claude-code-judge`, which wraps the Claude Code CLI, strips personal model env/config, and saves raw replies under `axis/.axis/judge-raw/`). See the judge wrapper below.

## Judge wrapper

AXIS starts the Claude Code judge with the environment of the machine that runs the benchmark, and without an isolated `CLAUDE_CONFIG_DIR`. If `~/.claude/settings.json` or the shell sets `ANTHROPIC_MODEL` or an `ANTHROPIC_DEFAULT_*_MODEL` variable to a model that does not exist, every judge reply is a CLI error and the score is withheld.

`claude-code-judge` (`adapters/claude-code-judge.mjs`) fixes that. It removes those model variables from the judge's environment and points `CLAUDE_CONFIG_DIR` at the judge's temporary home, so the judge reads no personal Claude settings. It saves every raw judge reply under `axis/.axis/judge-raw/` (git-ignored): the stream as `.ndjson`, the text as `.reply.txt`, and `.meta.json` with `is_error` and the subtype. An error result from the CLI becomes a failed judge run that names the CLI's reason. The smoke profile is judged by this wrapper.

The main `judging.agents` list puts `antigravity` first and `claude-code-judge` second, so Antigravity judges Claude Code and GPT, while `claude-code-judge` judges Antigravity (cutting Claude Code judge load in half and preserving `.axis/judge-raw/` for every Claude judge run).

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
| Antigravity | Key mode (default): set `GEMINI_API_KEY`. Account mode: run `agy` once and sign in, then set `AGY_AUTH=account`. See Antigravity sign-in modes below. |
| GPT | `codex login` once with the ChatGPT account (the adapter copies `~/.codex/auth.json` into the run's `CODEX_HOME`). No API key: `CODEX_API_KEY` is not in the config's `env` list, so a key in the shell never reaches a run. See GPT sign-in below. |
| Grok (own profile only) | `grok login` once (the adapter copies `~/.grok/auth.json` into the run's `GROK_HOME`), or set `XAI_API_KEY`. |

Binaries come from `PATH`. Override with `AGY_BIN`, `CODEX_BIN` or `GROK_BIN`.

### GPT sign-in

The `gpt` agent runs `codex exec` on the account you sign in with, the way Claude Code and Antigravity account mode do. Sign in once on the machine that runs the benchmark, then check it:

```bash
codex logout && codex login      # opens the browser; pick the paid ChatGPT account
codex login status               # prints "Logged in using ChatGPT"
```

`codex debug models` then lists the models of that plan (it asks the server for the list, no model call). Codex keeps the login in `~/.codex/auth.json` unless `cli_auth_credentials_store` in `~/.codex/config.toml` says otherwise; the adapter needs the file, so leave that setting unset. The run gets a copy of the file in its own `CODEX_HOME`, so a token refresh during a run is written to the copy only. If `codex login status` later says the login expired, sign in again.

Each run's `CODEX_HOME` holds the MCP servers (`config.toml`) and the skills (`skills/<name>/`); `codex mcp list` and `codex debug prompt-input` read both from there. Like the Antigravity adapter, the GPT adapter writes a `.zshenv` into the run's HOME so the commands the agent runs find the `node` and `npm` that run AXIS.

### Antigravity sign-in modes

AXIS gives every run its own HOME. The adapter has two ways to sign `agy` in from that HOME. Pick one with `AGY_AUTH` in the environment that runs `npx axis`.

- Key mode (default, `AGY_AUTH` unset). The adapter writes `modelProvider: gemini` into the run's `settings.json` and requires `GEMINI_API_KEY` ([install and auth](https://antigravity.google/docs/cli/install/)). The free tier allows 20 requests per day per model, so this mode is only good for smoke tests.
- Account mode (`AGY_AUTH=account`). `agy` uses the account you signed in with, like Claude Code and Grok do. Sign in once by running `agy` in a terminal and following the prompt; `agy models` then lists the models of your plan. On macOS, `agy` keeps that session in the login keychain, and the system looks for the login keychain under `$HOME`. So the adapter links `Library/Keychains` in the run's HOME to your real `~/Library/Keychains`. It writes no provider setting, does not require `GEMINI_API_KEY`, and removes it from the environment `agy` gets. If `~/Library/Keychains` does not exist, the run fails with a message that says so. Model ids keep the effort suffix, for example `gemini-4-hydrogen-medium`.

```bash
AGY_AUTH=account npx axis run --profile config-a -a antigravity
```

Caveat for account mode: the link gives the agent in a run read access to your login keychain through the macOS Security tools. Agents already run as your user, but run the benchmark in this mode only on a machine where you accept that.

### Antigravity shell PATH

`agy` runs the agent's commands in a new zsh. That zsh reads `/etc/zshenv` first, and on some machines (nix-darwin, for example) that file sets a fresh PATH. The PATH that AXIS started with is lost, and the user's own `~/.zshenv` is not read either, because HOME is the run's HOME. In the second pilot this left `npm` missing (`zsh:1: command not found: npm`), so the judge marked Antigravity down for an environment fault that Claude Code and Grok did not have.

So in both sign-in modes the adapter writes a `.zshenv` into the run's HOME. zsh reads that file for every shell, after `/etc/zshenv`. It puts two folders at the front of PATH: the folder of the `node` that runs AXIS, and the folder of the first `npm` on the AXIS PATH that resolves (a broken link is skipped). The adapter also removes `ZDOTDIR` from the environment `agy` gets, so zsh looks for the file in HOME. The GPT adapter writes the same file. Claude Code and Grok keep the PATH they inherit and get no such file.

`agy` shows the plan quota only as percentages left (`agy usage`), not as request or token counts. Check it before and after a pilot run to see what a run costs.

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

Fast iteration pilot on two representative `cfg-c` screens (`settings-page`, `filterable-table`, `--runs 1`). Set `WEREWOLF_UI_TARBALL=/path/to/werewolf-ui-*.tgz` (from `npm pack -w packages/cli`) to benchmark local CLI/MCP/skill edits before publishing to npm:

```bash
AGY_AUTH=account WEREWOLF_UI_TARBALL=/tmp/werewolf-ui-<version>.tgz npx axis run --profile pilot-c -a antigravity --no-score
```

### Measuring operate_page

The `operate-page` profile runs `settings-page@cfg-c` and `settings-page@cfg-d` for the three agents, three runs each (18 agent runs and their judge calls). The two prompts differ only in the `operate_page` paragraph, and the rubric is the same, so the Goal Achievement scores, the duration, the tokens and the `axis-measure.json` numbers (`agentBridgeMounted` says whether the agent mounted the bridge) compare directly. `prepare-workspace.mjs d` installs `playwright-core` into the workspace; `operate_page` then starts the Chrome installed on the machine (or `CHROME_PATH`). The pinned `0.1.0-beta.9` has the full bridge (Dialog, Sheet, DropdownMenu and the other overlays register, and `npx werewolf-ui add agent-bridge` works), so no tarball is needed:

```bash
AGY_AUTH=account npx axis run --profile operate-page
```

To measure bridge edits that are not published yet, pack the CLI from the repo and pass it with `WEREWOLF_UI_TARBALL`, as for `pilot-c` above.

Add `--runs 1` for a cheaper first look (6 agent runs).

One config, three runs per screen and agent (4 screens x 3 agents x 3 runs = 36 agent runs, plus 4 judge calls per run):

```bash
npx axis run --profile config-a
```

Do the same for `config-b` and `config-c`. Before the first full config, run one GPT pilot on its own (it uses the paid account, no other vendor):

```bash
npx axis run --profile config-a -a gpt -s login-form --runs 1
```

Split a config into several commands with `-a` (for example `-a claude-code,antigravity`, then `-a gpt`) if one agent needs to run alone. Each command writes its own report. The judge of a run does not change when the agents are split: AXIS picks it from `judging.agents` by the agent under test only.

### Running Grok on its own

Grok left configs a, b and c when GPT took its place (2026-12-08). The `grok` profile runs it alone: the Grok agent entry (`grok-4.7`, `--reasoning-effort medium`), concurrency 1, judged by Claude Code. It has no config filter, so pick the config with `-s`:

```bash
npx axis run --profile grok -s '*@cfg-a'
npx axis run --profile grok -s login-form@cfg-c --runs 1
```

Grok runs at concurrency 1 because in the second pilot it ran a machine-wide `pkill -f "Google Chrome for Testing"` several times while it checked its screen in a headless browser. At concurrency 4 that can kill the browser of another run. The same pilot run took 17.6 minutes and cost $1.39, most of it spent writing that browser check, so 12 Grok runs per config can cost about $17 if that repeats.

Limits live in `axis.config.json`: 10 minutes and 3,000,000 tokens per run, the same for every agent (AXIS 1.21.0 has no limit per agent), concurrency 4. In the second pilot, on `login-form`, Claude Code took 43 seconds, Antigravity 72 seconds, and Grok about 4 minutes to write and build the screen. Ten minutes gives the larger screens room for about twice Grok's time on the smallest one, and it stops a run that spends 12 more minutes on extra checks. A run that reaches the limit is stopped and reported as failed with "Scenario time limit reached (10m)" (Antigravity stops itself 30 seconds earlier through `--print-timeout`, so its error names the `agy` status instead). A failed run gets no judge call and a score of 0, counts against the reliability fraction, and is left out of the median. Its teardown still measures the workspace. `npx axis run --profile config-a --failed <reportId>` reruns every run of the pairs that failed in that report (it cannot be combined with `-a`; rerun a Grok report with `--profile grok`). If a report shows runs of an agent that do the task but hit the limit, raise the limit for every agent, not for one. Raise the tokens limit if reports show runs cut off by it. Even the smallest real profile spends money on three vendors' tokens, so run `smoke` first.

Narrow a run with `-s <screen>` or `-a <agent>`, for example `npx axis run --profile config-c -a gpt -s login-form`.

## Reading the result

`npx axis reports <id> <scenario>` shows one scenario with its four scores (Goal Achievement 40, Environment 20, Service 20, Agent 20). With 3 runs the headline is the median run, with the spread and a reliability fraction beside it. The measured numbers from step 4 are under each run's teardown output.

### Parallel Full-Code Review (alongside AXIS scoring)

AXIS's built-in Goal Achievement judge reads only a condensed transcript capped at 50,000 chars (2,000 chars per entry) and does not score design-system token hygiene. After any run, score the **complete, untruncated authored source files** in `artifacts/src/**` together with `axis-measure.json`:

```bash
# Deterministic Hygiene Score only (0 LLM tokens)
node scripts/review-code.mjs latest --judge none

# Full-Code Review (reads complete src/** files) + Deterministic Hygiene side-by-side with AXIS
AGY_AUTH=account node scripts/review-code.mjs latest --judge antigravity
```

Outputs are saved next to the report as `code-review.json` and `code-review.md` (Functional 25%, Accessibility 25%, Layout 15%, React/TS Code Quality 20%, Design-System Fidelity 15%).

For M1.2: once a report is the baseline you accept, `npx axis baseline set`, then later `npx axis run ... --compare-baseline`.

The models are pinned in `axis.config.json`, so a vendor's default model change does not look like a score change:

- Claude Code: `claude-sonnet-5-5`.
- Antigravity: `gemini-4-hydrogen-medium`, the same id in key mode and account mode.
- GPT: `gpt-6.2-sol`, the first model in the catalog that codex-cli 0.175.0 ships (`codex debug models --bundled`, described as the go-to model for coding). The free account on the build machine lists only `gpt-6-luna` and `gpt-5.6-luna`, so `codex debug models` on the paid account must list `gpt-6.2-sol` before the first run; if it does not, pick the paid plan's coding model and change the agent and judge entries together.
- Grok (`grok` profile only): `grok-4.7`, the Grok CLI default.

Each judge entry in `judging.agents` names the same model as the agent on its CLI. AXIS picks a judge by the `agent` field, so a judge object still never judges its own runs. To change a model, change the agent entry and its judge entry together.

### Reasoning effort

The three agents do not run at the same reasoning effort, and the CLIs do not use the same scale, so the efforts are close but not identical:

- Antigravity runs at medium through its model id, `gemini-4-hydrogen-medium`.
- GPT runs at medium through `flags` in its agent entry, `"config": "model_reasoning_effort=\"medium\""`, which the adapter passes as `--config model_reasoning_effort="medium"`. `codex exec --help` has no effort flag of its own; it lists `-c, --config <key=value>` to set any `config.toml` key, and names `-c model_reasoning_effort` as the effort override. The levels `gpt-6.2-sol` offers in the bundled catalog are `low` (its default), `medium`, `high`, `xhigh`, `max` and `ultra`. The run's `CODEX_HOME` has no personal `config.toml`, so a personal `model_reasoning_effort` does not apply.
- Grok (`grok` profile) runs at medium through `flags` in its agent entry, `"reasoning-effort": "medium"`, which the adapter passes as `--reasoning-effort medium`. `grok --help` lists `--reasoning-effort <EFFORT>` (alias `--effort`). The levels `grok-4.7` offers are `low`, `medium`, `high` (its default) and `xhigh`. In the third pilot Grok at its default effort reasoned for about 9 minutes and hit the 10 minute limit before it wrote a file, so it runs at medium and the limit stays the same for every agent.
- Claude Code runs at its default effort for `claude-sonnet-5-5`. The kit passes no `--effort` flag (`claude --help` lists `low`, `medium`, `high`, `xhigh` and `max`, and names no default), and the run's config folder has no `settings.json`, so a personal `effortLevel` does not apply. The CLI takes the default from its model data; no free command prints it. AXIS passes the agent only an allowlist of environment variables (`env` in `axis.config.json` plus its own list), so `CLAUDE_CODE_EFFORT_LEVEL` in the shell does not reach the run either.

The judge entries set no effort. With three different agents the GPT judge entry is never picked (step 5).

### Image generation

GPT runs with image generation off. Claude Code and Antigravity have no image model, and codex-cli 0.175.0 turns `image_generation` on by default (`codex features list`), so in the GPT pilot the agent spent about 90 seconds generating a hero photo the prompt did not ask for. The agent entry sets `"disable": "image_generation"` in `flags`, which the adapter passes as `--disable image_generation`; `codex exec --help` lists `--disable <FEATURE>`, and with the flag `codex features list` shows `image_generation` as `false`.

## Not verified yet

Nothing here has been run against the real agents (that costs money and needs the sign-ins above). Verified: the AXIS config and profiles load, the full pipeline passes with the fake agent, and the custom adapters parse the output formats the vendors document (tests use fake CLIs that print those formats and check the arguments and per-run config). For GPT, codex-cli 0.174.0 accepted the adapter's exact arguments in a run with no login: the server refused it with 401 before any model call, and the stream it printed is a test fixture. To confirm on the first real run:

- Antigravity: that a run in account mode generates from the per-run HOME (listing models and usage through the keychain link works; no generation call has been made), that key mode behaves like the account for your plan, and that `agy` starts the MCP server from the run's workspace (the adapter writes absolute paths to the workspace for MCP and skills, in `~/.gemini/config/` of the run's HOME).
- GPT: that the paid account lists and runs `gpt-6.2-sol` at medium effort, that the copied `auth.json` signs in from the run's `CODEX_HOME`, that the success events (`item.*` with `agent_message`, `command_execution`, `file_change`, `mcp_tool_call`, and `turn.completed` with usage) carry the fields the adapter reads, that the agent's shell finds `npm` through the `.zshenv`, and that `codex` starts the MCP server and sees the skill. Token counts are reported; cost is not, because an account run has no price per call.
- Grok: that `grok -p ... --output-format streaming-json` and `--always-approve` behave as documented in headless mode on your installed version.
- Claude Code: that its MCP server starts in the workspace (the built-in adapter writes the relative path as is).
- Judging: that AXIS drives the custom adapters as judges the same way it drives them as agents (the judge for most runs is Antigravity or Claude Code, so both need working sign-ins for any scored run).

## Keeping it current

- `scripts/lib.mjs` holds `WEREWOLF_UI_VERSION`. Bump it when a new beta is published; a different version changes what all three configs measure.
- Scenario prompts and rubrics are plain JSON in `scenarios/`. Keep the rubric the same across the three variants of a screen (a test checks it).
- `.axis/` (reports, caches, staged CLI) is git-ignored.
