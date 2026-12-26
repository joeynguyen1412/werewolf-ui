---
title: "What changes when AI builds UI with Werewolf UI?"
description: "I had 3 coding agents build the same 4 screens over and over, 108 runs in total, to see how their code changes with Werewolf UI."
date: 2026-12-15
updated: 2026-12-26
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

I had 3 coding agents build UI 108 times in total, with and without Werewolf UI, and scored the results with AXIS. All three setups got 96/100.

Going by the score alone, installing Werewolf makes no difference. The difference is in the code. With plain Tailwind, I counted 718 hardcoded colors, 2,502 Tailwind color classes, 924 arbitrary values and 5,690 lint errors across 36 runs. With Werewolf plus its skill, its MCP server and a line telling the agent to run the linter before finishing, all four numbers went to 0. Antigravity's code also got 43% shorter.

In return, every agent took longer, and the cost of running Claude Code more than doubled.

## Why I measured this

I'm a product designer, and lately I've been using AI agents to build more of my UI. I used to design in Figma with existing UI libraries (Radix, Ant Design, shadcn and so on). My workflow is different now: I build the interface directly and ship code. AI agents are very fast and they follow the design system visually, but they're bad at its principles and at staying consistent, so I kept having to go back and fix things to match. That's why I made Werewolf UI.

There's an example on the homepage, the same contacts screen with Werewolf on one side and without it on the other:

```demo home-compare
Same prompt, two versions of a contacts screen: one the AI made on its own, one with Werewolf installed. The AI's own version has gradients, glows and emoji everywhere, a different hex code on every card and no dark mode. The Werewolf version takes every color from a token, so the colors follow when you change the theme or turn on dark mode. This is the illustrative example from the homepage, not a measured result.
```

I picked that example myself, so it doesn't prove much. I wanted to try more screens and more agents, run them several times, and count whether it holds up.

## How I measured it

I used AXIS (Agent Experience Index Score), an open source framework from Netlify that measures how well agents work with a tool. I wrote the scenarios and the configuration for Werewolf myself. The numbers in this post come from the run on December 12, 2026, with AXIS 1.21.0 and Werewolf UI 0.1.0-beta.9.

The three agents were Claude Code (`claude-sonnet-5-5`), Antigravity (`gemini-4-hydrogen-medium`) and Codex (`gpt-6.2-sol`), all at `medium` effort. Each CLI has its own effort scale, so the three levels are only roughly equal.

Each agent had to build 4 screens: a sign-in form, a table with filters, a settings page and a card dashboard. It built each screen 3 times in each of these setups.

- **A:** plain Tailwind, no Werewolf.
- **B:** Werewolf UI installed (tokens, CSS and CLI), with no skill, MCP or `AGENTS.md`.
- **C:** B plus the `werewolf-design` skill, the Werewolf MCP server and a line in the prompt telling the agent to run `npx werewolf-ui lint --fix` before finishing.

That adds up to 108 runs. I ran 4 at a time, each with a limit of 10 minutes and 3 million tokens. 107 finished. The other one, Codex building the dashboard in C, ran out of time and was stopped.

The AXIS score comes from the agents grading each other, and no agent grades its own work. Antigravity graded Claude Code and Codex, and Claude Code graded Antigravity.

To check whether the code sticks to the design system, I wrote a script that counts with Werewolf's own linter and uses no LLM tokens. So in this part I'm grading my own product with my own tool. The script is in the [axis folder](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis) if you want to see how I count.

Only the agents in C were told to run `lint --fix`, because that's how I normally use Werewolf. So the 0 in the lint column is what was left after the agent fixed its own code. There may have been errors when it first finished writing.

## Overall results

| Setup | AXIS score | Hardcoded colors | Tailwind color classes | Arbitrary values | Inline styles | Lint errors | Finished runs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A. Plain Tailwind | 96 | 718 | 2,502 | 924 | 13 | 5,690 | 36 |
| B. Werewolf, no skill or MCP | 96 | 29 | 0 | 38 | 7 | 199 | 36 |
| C. Werewolf, with skill, MCP and `lint --fix` | 96 | 0 | 0 | 0 | 2 | 0 | 35 |

A hardcoded color is a hex code or a color function like `rgb()` written straight into the code. A Tailwind color class is one like `bg-slate-100`, which takes its color from Tailwind's built-in palette. An arbitrary value is one like `p-[13px]`, and an inline style is `style={{...}}`.

Lint errors went from 5,690 to 0 and the AXIS score didn't move, because AXIS doesn't grade that.

## AXIS scores by agent

[AXIS grades four parts](https://axis.run/scoring): Goal Achievement is 40%, and Environment, Service and Agent are 20% each. Goal Achievement looks at whether the screen has all its features, the right layout and the accessibility it was asked for. Whether a color comes from a token or is hardcoded doesn't directly affect that score.

These are each agent's averages across the 4 screens:

| Setup | Tool | AXIS | Goal | Environment | Service | Agent |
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

Claude Code scored highest and Antigravity lowest in every setup. Overall, switching agents moved the score more than switching setups.

On Goal Achievement, Antigravity went from 88.3 in A to 91.5 in C, and Codex from 96.0 in A to 100 in both B and C. Claude Code was close to the maximum from the start, between 99.3 and 99.5 everywhere.

Service went the other way: in C, Claude Code dropped to 95.5 and Codex to 95.8. I don't know why yet. With only 3 runs per screen, I wouldn't conclude anything from differences this small.

## Median score for each screen

Each cell is the middle score of the 3 runs (the median), with the lowest and highest in brackets. Codex's dashboard in C only has 2 finished runs, and both scored 96.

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

Most scores are within a few points of each other. The biggest gap is Codex building the table with filters in A: two runs got 95 and 96, and the third dropped to 76. In B and C, Codex's scores on each screen vary by 3 points at most.

## Each agent's code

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

In A, each agent has its own bad habit. Codex likes to hardcode colors, with 676 of the 718, plus 912 arbitrary values. Antigravity used the most Tailwind color classes, 1,640 of them. Claude Code had the fewest lint errors and still left 1,156 of them, along with 650 color classes.

In B, just installing Werewolf was enough for all three to stop using Tailwind color classes. But Codex still left 17 hardcoded colors and 35 arbitrary values, and all 199 lint errors in B are its own. By C, only 2 inline styles were left, both in the same Codex dashboard.

I combined these numbers into a clean code score out of 100. Passing `tsc --noEmit` is worth 25 points and passing `vite build` another 25. The remaining 50 are for style and go down with every problem found. All 107 finished runs passed `tsc` and `vite build`, so the scores only differ on style.

This table shows the average per run:

| Setup | Agent | Clean code score | Werewolf components | Lines of code |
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

Across all three agents, the clean code score was 50.0 in A, 92.4 in B and 99.8 in C. In C, 34 of the 35 runs got a full 100. The number of Werewolf components per run went up too, from an average of 7.4 in B to 8.6 in C.

Comparing A with C, every agent wrote less code. Antigravity went from 840 lines to 479 (43% less), Claude Code from 312 to 211 (32% less) and Codex from 374 to 314 (16% less).

My guess is that most of this comes from agents using ready-made components instead of writing them from scratch, but I haven't tested that on its own. In B, Codex used Werewolf components too and still wrote 440 lines, more than with plain Tailwind.

## Slower and more expensive

Every agent took longer with Werewolf. This is the average time of the runs that finished:

| Agent | A | B | C |
| --- | --- | --- | --- |
| Claude Code | 35.9 seconds | 66.9 seconds | 56.8 seconds |
| Antigravity | 54.3 seconds | 91.7 seconds | 90.7 seconds |
| Codex | 259.4 seconds | 289.1 seconds | 307.9 seconds |

The full set took about 23 minutes for A, 30 minutes for B and 33 minutes for C.

As for cost, the 12 Claude Code runs came to $1.62 in A, $2.81 in B and $3.45 in C, so C cost more than twice as much as A. I ran Antigravity and Codex on signed-in accounts, so AXIS couldn't record their cost. To find out, I'd have to run them again with an API key.

I haven't measured where the extra time and cost come from. Reading the skill and the MCP data probably adds some, but B has neither and was already slower and more expensive than A.

## What I haven't measured

I only ran each screen 3 times, which is enough to see a trend but not enough to be sure. Take the Codex run that dropped to 76: I'd need a few dozen more runs to tell whether it was bad luck or something that happens often.

In C I added the skill, the MCP server and the `lint --fix` line all at once, so I can't tell how much each one helped. Maybe `lint --fix` alone would have cleared Codex's 199 errors in B, with no skill needed.

I've only checked the code with the linter and the script. I haven't had an agent read all of it and review it. This post also doesn't have token counts per run, or the cost of Antigravity and Codex. And I measured Werewolf 0.1.0-beta.9. I haven't run it again on the latest version.

I also haven't measured agents using the interface themselves: clicking buttons, filling in forms and reading the state of the screen through Agent Bridge. I'll write a separate post once I have numbers.

## If you want to check it yourself

The scenarios and configuration are in the [axis folder](https://github.com/joeynguyen1412/werewolf-ui/tree/main/axis), and you can read about AXIS at [axis.run](https://axis.run). Three things cost me quite a bit of time, so here they are to save you the trouble:

- **Changing the Werewolf version:** delete `axis/.axis/npm-cache` before you run. Otherwise npm keeps using the old cache and says it can't find the new version.
- **Signing in to Claude Code:** sign in again right before you run. If the old session has expired, the first run uses up the refresh token, which only works once, and the runs after it can't sign in. Running with an API key avoids this.
- **5-hour limits:** I ran everything back to back, and by C I had used up the limits on both Claude Pro and ChatGPT. I had to wait for the next 5-hour window before I could go on.

The numbers are in [results.json](/blog/axis-benchmark/results.json). The [benchmark log](https://github.com/joeynguyen1412/werewolf-ui/blob/main/docs/axis/2026-12-12-baseline-beta9.md) has more detail, including the runs that went wrong. The raw report for each run is only on my machine. If you get different numbers, I'd really like to know.

If your project uses React 19 and Tailwind CSS v4, you can try Werewolf by running `npx werewolf-ui init`. It installs the `werewolf-design` skill too.
