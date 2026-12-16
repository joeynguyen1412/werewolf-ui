---
title: "108 benchmark runs with 3 coding agents: how Werewolf UI changes the way agents write UI"
description: "The AXIS score stayed the same, but with Werewolf UI plus its skill and MCP, agents hardcoded no color values at all and wrote up to 43% less code."
date: 2026-12-15
author: Joey Nguyen
tags: AXIS, benchmark, Agent Experience
cover: /blog/axis-benchmark/cover.webp
image: /blog/axis-benchmark/og.png
draft: false
---

<!--
English version of axis-benchmark.vi.md. Keep the two in step: same numbers, same sections.
-->

The overall score didn't change. All three setups I tried scored 96 out of 100. What changed was the code: with Werewolf UI plus its skill and MCP, the agent hardcoded no color values in 35 of 36 runs, and the code was up to 43% shorter. The cost is that the agent spent longer reasoning and used more tokens.

This post covers how I measured it, what came out, and what this run doesn't answer yet.

## Why I measured this

I'm a product designer. Werewolf UI exists because I got tired of asking an agent for one more screen and getting a new shade of gray, a new spacing value and a new font size every time.

The comparison on the homepage shows what that looks like. It's an illustration; this run was to check whether it holds up when you count.

```demo home-compare
Same prompt, very different result: a contacts screen made by AI on its own, next to the same screen with Werewolf installed. The AI version has gradients, glows and emoji everywhere, a different hex code on every card and no dark mode. The Werewolf version uses tokens for every color, so it follows your theme and dark mode. This is the illustrative example from the homepage, not a measured result.
```

## How I measured it

AXIS (Agent Experience Index Score) is an open source framework from Netlify that measures how well agents work with a tool. I wrote the scenarios and configuration for Werewolf to run on it. The run on December 12, 2026 used Werewolf UI 0.1.0-beta.9 and covered:

- **3 agents:** Claude Code running `claude-sonnet-5-5`, Antigravity running `gemini-4-hydrogen-medium`, and Codex running `gpt-6.2-sol`. All three were set to medium effort, but each CLI has its own effort scale, so the three levels are close rather than identical.
- **4 screens:** a sign-in form, a table with filters, a settings page and a card dashboard. Each screen ran 3 times per agent.
- **3 setups**, all with the same models and effort levels above. Only the Werewolf part differs:

- **A:** plain Tailwind, no Werewolf.
- **B:** Werewolf UI, without the skill and MCP.
- **C:** Werewolf UI with the skill and MCP, and a prompt telling the agent to run `werewolf-ui lint --fix` before finishing.

That's 108 runs in total. 107 finished; one GPT run in setup C went past 10 minutes and was stopped.

The rules: AXIS gives the overall score, and no agent grades its own work. Antigravity graded Claude Code and GPT, and Claude Code graded Antigravity. Hardcoded colors and lint errors, though, were counted by a script I wrote, using Werewolf's own linter. That part is the maker grading with their own tool; all the measuring code is in the [axis folder of the repo](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis).

Setup C tells the agent to run `lint --fix` itself, so the zeros below come partly from the agent being told to fix its own code. I think that's still fair, because that's how Werewolf is meant to be used, but you should know it before you read the table.

## Results

| Setup | AXIS overall score | Hardcoded colors | Lint errors | Runs |
| --- | --- | --- | --- | --- |
| A: plain Tailwind | 96 | 718 | 5,690 | 36 |
| B: Werewolf, no skill or MCP | 96 | 29 | 199 | 36 |
| C: Werewolf, with skill and MCP | 96 | 0 | 0 | 35 |

The overall score is the same in all three. That means Werewolf didn't make the agent build better screens by AXIS's measure. The AXIS overall score combines four parts: Goal Achievement, Environment, Service and Agent. Goal Achievement is 40% of the score and the other three are 20% each. Netlify explains the details on [how AXIS scores](https://axis.run/scoring). Goal Achievement checks whether the screen works, meets accessibility and has the requested layout. It doesn't check whether the code uses Werewolf's tokens. If all you need is a working screen, plain Tailwind gets you there too.

The difference is whether the code sticks to the design system. With plain Tailwind, 36 runs left 718 hardcoded color values and 5,690 lint errors. With Werewolf but no skill, that dropped to 29 and 199, and all 199 lint errors came from GPT. With the skill and MCP, both went to 0, across all three agents.

Compared with plain Tailwind, the code in setup C was also shorter. On average per run, Claude wrote 211 lines instead of 312, 32% fewer. Gemini wrote 479 instead of 840, 43% fewer. GPT wrote 314 instead of 374, 16% fewer. My guess is that most of this comes from the agent using ready-made components instead of building them from scratch, but I haven't tested that separately. In setup B, without the skill, GPT actually wrote more than with plain Tailwind: 440 lines.

## What's the trade-off?

Sticking to a design system costs more tokens. With Claude Code, the 12 runs in setup A cost $1.62, setup B $2.81 and setup C $3.45, more than double. Each run took 35.9 seconds on average in A, 66.9 seconds in B and 56.8 seconds in C. I ran Gemini and GPT on signed-in accounts, so AXIS couldn't record their cost; getting that number means running them again with an API key.

I think most of the extra cost comes from the skill and the MCP data sent to the agent.

## What this run doesn't tell us

Each agent and setup pair ran only 3 times per screen. That's enough to see a direction, not enough to be sure.

I haven't measured agents operating the UI, meaning clicking, filling in and reading the screen's state through the agent bridge. That's the other half of agent experience, and I'll write about it separately once I have numbers.

Without the skill, GPT still left errors behind. Anyone who installs the components and skips the skill loses most of the benefit above. I'll change `init` so it installs the skill too, in an upcoming update.

## Run it yourself

Everything you need to run it again is in the [axis folder of the repo](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis), and AXIS itself is at [axis.run](https://axis.run). If you get different numbers, I'd really like to hear about it.

The data from this run is in [results.json](/blog/axis-benchmark/results.json): scores and sub-scores per agent and setup, counts of hardcoded colors, lint errors and lines, and the median for each screen. The full record, including what went wrong during the run, is in [docs/axis in the repo](https://github.com/joeynguyen1412/werewolf-ui/blob/main/docs/axis/2026-12-12-baseline-beta9.md). The raw report for each run lives only on the machine that ran the benchmark, so it isn't in the repo.

And if you want to try Werewolf on your own project: `npx werewolf-ui init`. It needs React 19 and Tailwind CSS v4.
