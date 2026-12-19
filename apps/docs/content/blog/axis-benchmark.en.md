---
title: "108 benchmark runs with 3 coding agents: how Werewolf UI changes the way agents write UI"
description: "The AXIS score stayed at 96, but with Werewolf UI plus its skill and MCP, agents left no hardcoded colors, Tailwind color classes or arbitrary values, and wrote up to 43% less code."
date: 2026-12-15
updated: 2026-12-19
author: Joey Nguyen
tags: AXIS, benchmark, Agent Experience
cover: /blog/axis-benchmark/cover.webp
image: /blog/axis-benchmark/og.png
draft: false
---

<!--
English version of axis-benchmark.vi.md. Keep the two in step: same numbers, same sections. The numbers come from
docs/axis/2026-12-12-baseline-beta9.md.
-->

The overall score didn't change. All three setups I tried scored 96 out of 100. What changed was the code. With plain Tailwind, 36 runs left 718 hardcoded color values, 2,502 Tailwind color classes, 924 arbitrary values and 5,690 lint errors. With Werewolf UI plus its skill and MCP, all four went to 0, and the code was up to 43% shorter. The cost is that agents took longer, and with Claude Code the runs cost twice as much.

This post covers how I measured it, what came out, and what this run doesn't answer yet.

## Why I measured this

I'm a product designer. Werewolf UI exists because I got tired of asking an agent for one more screen and getting a new shade of gray, a new spacing value and a new font size every time.

The comparison on the homepage shows what that looks like. It's an illustration; this run was to check whether it holds up when you count.

```demo home-compare
Same prompt, very different result: a contacts screen made by AI on its own, next to the same screen with Werewolf installed. The AI version has gradients, glows and emoji everywhere, a different hex code on every card and no dark mode. The Werewolf version uses tokens for every color, so it follows your theme and dark mode. This is the illustrative example from the homepage, not a measured result.
```

## How I measured it

AXIS (Agent Experience Index Score) is an open source framework from Netlify that measures how well agents work with a tool. I wrote the scenarios and configuration for Werewolf to run on AXIS 1.21.0. The run on December 12, 2026 used Werewolf UI 0.1.0-beta.9 and covered:

- **3 agents:** Claude Code running `claude-sonnet-5-5`, Antigravity running `gemini-4-hydrogen-medium`, and Codex running `gpt-6.2-sol`. All three were set to medium effort, but each CLI has its own effort scale, so the three levels are close rather than identical.
- **4 screens:** a sign-in form, a table with filters, a settings page and a card dashboard. Each screen ran 3 times per agent.
- **Limits per run:** 10 minutes and 3 million tokens, with 4 runs going at once.
- **3 setups**, all with the same models and effort levels above. Only the Werewolf part differs:
  - **A:** plain Tailwind, no Werewolf.
  - **B:** Werewolf UI (tokens, CSS and CLI), without the skill, MCP or AGENTS.md.
  - **C:** B plus the werewolf-design skill, the MCP server, and a prompt telling the agent to run `werewolf-ui lint --fix` before finishing.

That's 108 runs in total. 107 finished; one Codex run in setup C, on the dashboard, went past 10 minutes and was stopped.

The rules: AXIS gives the overall score, and no agent grades its own work. Antigravity graded Claude Code and Codex, and Claude Code graded Antigravity. How closely the code follows the design system was counted by a script I wrote, using Werewolf's own linter, with no LLM tokens at all. That part is the maker grading with their own tool; all the measuring code is in the [axis folder of the repo](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis).

Setup C tells the agent to run `lint --fix` itself, so the zeros below come partly from the agent being told to fix its own code. I think that's still fair, because that's how Werewolf is meant to be used, but you should know it before you read the tables.

## Overall results

| Setup | AXIS score | Hardcoded colors | Tailwind color classes | Arbitrary values | Inline styles | Lint errors | Runs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A: plain Tailwind | 96 | 718 | 2,502 | 924 | 13 | 5,690 | 36 |
| B: Werewolf, no skill or MCP | 96 | 29 | 0 | 38 | 7 | 199 | 36 |
| C: Werewolf, with skill and MCP | 96 | 0 | 0 | 0 | 2 | 0 | 35 |

A hardcoded color is a hex code or a color function like `rgb()` written straight into the code. A Tailwind color class is one like `bg-slate-100`, which takes its color from Tailwind's palette instead of a token. An arbitrary value is a class like `p-[13px]`. An inline style is a `style={{...}}` attribute.

The overall score is the same in all three. That means Werewolf didn't make the agent build better screens by AXIS's measure. The whole difference is in whether the code sticks to the design system.

## AXIS scores by agent

The AXIS overall score combines four parts: Goal Achievement is 40%, and Environment, Service and Agent are 20% each. Netlify explains the details on [how AXIS scores](https://axis.run/scoring). Goal Achievement checks whether the screen works, meets accessibility and has the requested layout. It doesn't check whether the code uses Werewolf's tokens.

Average across the 4 screens, per agent:

| Setup | Agent | AXIS | Goal | Environment | Service | Agent |
| --- | --- | --- | --- | --- | --- | --- |
| A | Claude Code | 97.8 | 99.3 | 95.3 | 100.0 | 96.0 |
| A | Antigravity | 94.3 | 88.3 | 100.0 | 100.0 | 94.5 |
| A | Codex | 94.8 | 96.0 | 90.8 | 98.8 | 92.8 |
| B | Claude Code | 97.5 | 99.3 | 93.5 | 100.0 | 94.5 |
| B | Antigravity | 93.5 | 89.0 | 100.0 | 96.3 | 92.8 |
| B | Codex | 97.0 | 100.0 | 92.5 | 100.0 | 93.0 |
| C | Claude Code | 96.8 | 99.5 | 93.5 | 95.5 | 95.0 |
| C | Antigravity | 94.3 | 91.5 | 100.0 | 97.0 | 91.3 |
| C | Codex | 96.0 | 100.0 | 91.8 | 95.8 | 93.0 |

A few things stand out, though with 3 runs per screen it's too early to read much into them:

- Antigravity's Goal Achievement rose from 88.3 in A to 91.5 in C. Codex's rose from 96.0 to 100 in both B and C. Claude Code was close to the ceiling from the start, around 99.3 to 99.5.
- Service dropped for Claude Code and Codex in setup C, to 95.5 and 95.8. I haven't looked into why yet.
- The gap between agents is bigger than the gap between setups. Claude Code always scored highest and Antigravity always lowest.

## Median for each screen

Each cell is the median of 3 runs, with the lowest and highest in brackets:

| Screen | Agent | A | B | C |
| --- | --- | --- | --- | --- |
| Card dashboard | Claude Code | 98 (97-98) | 98 (97-98) | 96 (96-97) |
| Card dashboard | Antigravity | 94 (94-96) | 94 (92-95) | 94 (93-95) |
| Card dashboard | Codex | 96 (96-97) | 97 (94-97) | 96 (96-96), 2 of 3 runs |
| Table with filters | Claude Code | 98 (98-98) | 98 (97-98) | 97 (96-97) |
| Table with filters | Antigravity | 95 (95-96) | 94 (93-95) | 94 (94-96) |
| Table with filters | Codex | 95 (76-96) | 97 (97-97) | 96 (95-96) |
| Sign-in form | Claude Code | 98 (98-98) | 96 (96-97) | 97 (96-98) |
| Sign-in form | Antigravity | 96 (95-96) | 93 (92-96) | 96 (94-96) |
| Sign-in form | Codex | 94 (93-95) | 97 (97-97) | 96 (96-97) |
| Settings page | Claude Code | 97 (97-97) | 98 (98-98) | 97 (97-98) |
| Settings page | Antigravity | 92 (91-95) | 93 (93-94) | 93 (93-93) |
| Settings page | Codex | 94 (92-95) | 97 (97-97) | 96 (96-97) |

Most cells move by only a few points. The exception is Codex on the table with filters in setup A: one run scored only 76, the other two 95 and 96. In setups B and C, Codex's scores on each screen stay within 3 points.

## Design system fit by agent

| Setup | Agent | Hardcoded colors | Tailwind color classes | Arbitrary values | Inline styles | Lint errors |
| --- | --- | --- | --- | --- | --- | --- |
| A | Claude Code | 12 | 650 | 3 | 3 | 1,156 |
| A | Antigravity | 30 | 1,640 | 9 | 0 | 2,831 |
| A | Codex | 676 | 212 | 912 | 10 | 1,703 |
| B | Claude Code | 0 | 0 | 2 | 1 | 0 |
| B | Antigravity | 12 | 0 | 1 | 0 | 0 |
| B | Codex | 17 | 0 | 35 | 6 | 199 |
| C | Claude Code | 0 | 0 | 0 | 0 | 0 |
| C | Antigravity | 0 | 0 | 0 | 0 | 0 |
| C | Codex | 0 | 0 | 0 | 2 | 0 |

Each agent drifts in its own way without a design system. Codex hardcoded the most colors: 676 of the 718 in setup A, along with 912 arbitrary values. Antigravity used the most Tailwind color classes, 1,640 of them. Claude Code made the fewest mistakes but still left 650 color classes and 1,156 lint errors.

Just installing Werewolf brought Tailwind color classes to 0 for all three agents. But without the skill, Codex still left 17 hardcoded colors, 35 arbitrary values and all 199 lint errors in setup B. With the skill and MCP, only 2 inline styles remained, both in the same Codex dashboard run.

I combine these counts into a code hygiene score from 0 to 100: 25 points for passing `tsc --noEmit`, 25 for passing `vite build`, and 50 for style, reduced for each problem counted. Every run that wrote code passed both `tsc` and `vite build`, so the differences come only from style.

| Setup | Agent | Code hygiene score | Werewolf components per run | Lines of code per run |
| --- | --- | --- | --- | --- |
| A | Claude Code | 50.0 | 0 | 312 |
| A | Antigravity | 50.0 | 0 | 840 |
| A | Codex | 50.0 | 0 | 374 |
| B | Claude Code | 99.6 | 6.8 | 252 |
| B | Antigravity | 96.9 | 8.8 | 577 |
| B | Codex | 80.7 | 6.6 | 440 |
| C | Claude Code | 100.0 | 8.2 | 211 |
| C | Antigravity | 100.0 | 8.8 | 479 |
| C | Codex | 99.5 | 8.9 | 314 |

Across all agents, the average code hygiene score was 50.0 in A, 92.4 in B and 99.8 in C. In setup C, 34 of 35 runs scored 100.

With the skill and MCP, agents also used more Werewolf components: 7.4 per run on average in B, up to 8.6 in C. The code was shorter than with plain Tailwind too: Claude Code wrote 211 lines instead of 312, 32% fewer. Antigravity wrote 479 instead of 840, 43% fewer. Codex wrote 314 instead of 374, 16% fewer. My guess is that most of this comes from the agent using ready-made components instead of building them from scratch, but I haven't tested that separately. In setup B, without the skill, Codex actually wrote more than with plain Tailwind: 440 lines.

## What's the trade-off?

Sticking to a design system is slower and costs more.

| Agent | Average time per run, A | B | C |
| --- | --- | --- | --- |
| Claude Code | 35.9 seconds | 66.9 seconds | 56.8 seconds |
| Antigravity | 54.3 seconds | 91.7 seconds | 90.7 seconds |
| Codex | 259.4 seconds | 289.1 seconds | 307.9 seconds |

With Claude Code, the 12 runs in setup A cost $1.62, setup B $2.81 and setup C $3.45, more than double. I ran Antigravity and Codex on signed-in accounts, so AXIS couldn't record their cost; getting that number means running them again with an API key.

I think most of the extra time and cost comes from the skill and the MCP data sent to the agent. A full suite for one setup took about 23 minutes for A, 30 minutes for B and 33 minutes for C.

## What this run doesn't tell us

Each agent and setup pair ran only 3 times per screen. That's enough to see a direction, not enough to be sure.

So far I've graded the code with the linter and counting scripts only. I haven't had an agent read and grade the full code.

This post doesn't have token counts per run yet, or the cost of Antigravity and Codex.

I haven't measured agents operating the UI, meaning clicking, filling in and reading the screen's state through the agent bridge. That's the other half of agent experience, and I'll write about it separately once I have numbers.

The run used 0.1.0-beta.9. Version 0.1.0 came out after that, and I haven't measured it yet.

Without the skill, Codex still left errors behind. Anyone who installs the components and skips the skill loses most of the benefit above. I'll change `init` so it installs the skill too, in an upcoming update.

## Run it yourself

Everything you need to run it again is in the [axis folder of the repo](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis), and AXIS itself is at [axis.run](https://axis.run). If you get different numbers, I'd really like to hear about it.

Three things I ran into, to save you some time:

- **Changing the Werewolf version:** delete `axis/.axis/npm-cache` before you run, or npm says it can't find the new version.
- **Claude Code sign-in:** sign in again right before you run. If the session had already expired, the first run uses up the refresh token and every run after it fails to sign in. Running with an API key avoids this.
- **5-hour limits:** running all three setups back to back used up the 5-hour limits on both the Claude Pro and ChatGPT plans. I had to wait for the limits to reset before running setup C.

The data from this run is in [results.json](/blog/axis-benchmark/results.json). The full record, including what went wrong during the run, is in [docs/axis in the repo](https://github.com/joeynguyen1412/werewolf-ui/blob/main/docs/axis/2026-12-12-baseline-beta9.md). The raw report for each run lives only on the machine that ran the benchmark, so it isn't in the repo.

And if you want to try Werewolf on your own project: `npx werewolf-ui init`. It needs React 19 and Tailwind CSS v4.
