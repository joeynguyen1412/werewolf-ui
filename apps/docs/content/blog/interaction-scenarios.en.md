---
title: "Before you ask AI to fix a component, write down how people will use it"
description: "How I found bugs my old tests had missed in three components: write down how real people use them and what should happen, and only then fix the code."
date: 2026-12-29
author: Joey Nguyen
tags: testing, components, AI agents
cover: /blog/interaction-scenarios/cover.webp
image: /blog/interaction-scenarios/og.png
draft: false
---

<!--
English version. Keep it in step with interaction-scenarios.vi.md: same numbers, same sections. The numbers come from
docs/evidence/ and apps/docs/test/*-scenarios.json, counted on 2026-12-26.
-->

A component can match the design and still behave wrong. The number field in Werewolf UI used to have this bug: you pressed Tab to move past it, typed nothing, and the 1234.5678 in it turned into 1235. It had rounded the number on its own. My tests at the time didn't catch it.

That bug and many others came out when I tried something fairly simple. I wrote down how people really use a component, put the correct result next to each case, and ran them one by one. For the first three components I had 288 of these lines, and about 30% of them failed.

You can do this in any project, with or without Werewolf. I'll go through it from the beginning, including the part where I went the wrong way, and there's a prompt at the end for you to try.

## The problem I wanted to solve

Werewolf UI has 85 web components, and each one has separate React, Vue and Svelte versions. The three look identical, but because the code is written separately, they can behave differently when you use them.

Take a ticket page that lets each person buy at most 2 tickets. A customer holds down the plus button, the component asks to go up to 3, and the app says no. The React version asks for 3 again the next time, because it counts from the number the app is holding. The Vue and Svelte versions kept their own count and went on to ask for 4, then 5. The customer did exactly the same thing, and the app got different numbers.

Whatever framework a product is built with, I want the same action to give people the same result. I started with three components that have a lot of complex interactions: a number field (NumberInput), a drag and drop list (SortableList) and a searchable select (Combobox).

## How I did it

### The first time, I went straight to the code

I figured the three versions were different because the code had been written three times, so writing it once and sharing it would fix that. I tried it on the plus and minus buttons of the number field, using a state machine. That means you define up front which states a component can be in and when it moves from one to another.

The trial fixed one old bug and created a new one. If you held the button, moved the pointer off it, moved back and let go, the number jumped one extra step. And since the code was now shared, React, Vue and Svelte all had the bug.

The reason was that when I listed the cases, I missed the one where someone moves the pointer away and comes back. Once all the cases were in, I tried rewriting it as a plain function. It still worked, and the code was shorter. That's when I saw that what I needed was a complete list of cases. Once you have the list, you can check the code no matter how it's written.

### The next time, I wrote the list first

The list has only two columns: what someone does, and the correct result. It's in plain language, so designers, PMs and QA can all read it and comment on it. Here are a few lines:

| What someone does | Correct result |
| --- | --- |
| Tabs past the number field without typing | The number stays the same |
| Types Vietnamese and presses Enter while the word is still being composed | Nothing is picked yet |
| Presses Escape while dragging a row | The row goes back to where it was |
| Types "da" in the city field | "Đà Nẵng" is found |

For each component, I followed four steps:

1. **Run the list on the old code** before changing anything, to see which bugs are real.
2. **Go through every line that fails.** Sometimes the code is wrong, and sometimes the list itself is.
3. **Fix only the part that's broken**, with as little new code as possible.
4. **Run everything again** in React, Vue and Svelte, in unit tests and in the Chromium browser.

AI agents wrote the lists, fixed the code and recorded the results. My part was deciding the things you can't work out from the code. For example, should typing "da" find "Đà Nẵng"? I said yes. And what if the data changes while someone is dragging a row? I chose to stop the drag and put the row back.

Nobody had decided these things before, so the components just did whatever the code happened to do.

## The results

I call each line of the list a scenario. This is how many scenarios the old code failed in Chromium, before any fixes:

| Component | Scenarios | React | Vue | Svelte |
| --- | --- | --- | --- | --- |
| NumberInput | 131 | 47 | 49 | 49 |
| SortableList | 81 | 22 | 22 | 23 |
| Combobox | 76 | 13 | 12 | 18 |
| Total | 288 | 82 | 83 | 90 |

One bug can break several scenarios, so these aren't bug counts, but they do show how much the old tests were missing.

After the fixes, all 288 scenarios pass in all three frameworks. This is what changed for the people using them:

- The number no longer changes when they just press Tab to move past it.
- When they type Vietnamese and press Enter to finish a word, the list no longer picks the wrong option.
- If they change their mind while dragging, Escape puts the row back and doesn't close the Dialog around it.

I didn't have to install any new library, and each component grew by less than 1 KB compressed. I didn't throw the lists away after the fixes either. They run again in the unit tests on every pull request, and by December 26, 2026 they had grown to 327 scenarios.

## What I learned

**Agree on the correct result before you talk about code.** I lost a round to the state machine because I picked a way to write the code before I knew all the cases. With the list in hand, a simple function was enough.

**Run it on the old code before you fix anything.** If everything passes the first time, the list may be too easy. Try adding moments where people stop halfway, change their mind or get interrupted.

**Don't rely on unit tests alone.** SortableList once had a drag handle that was turned off, and people could still drag it. The unit tests for all three versions missed it. It only showed up in a real browser.

**Look it over again even when everything passes.** The first fix for SortableList made the page scroll back to the list by itself in Vue and Svelte. No scenario said anything about scrolling, so nothing failed, and it was only caught in review. A list can only check what you thought of.

**Once the list is written, keep it so you can use it again.** It's hard to think of every case on your own, and bugs like pressing Enter while typing with an input method, or pressing Escape in the middle of a drag, can turn up in any project. So after I fixed the three components, I gathered the scenarios into [Sphinx](https://github.com/joeynguyen1412/Sphinx), an open-source skill for AI agents that works with any UI framework.

Sphinx has 927 scenarios right now. Some come from the 327 above, and most of the rest are based on public test suites and guidelines such as Zag, ARIA-AT and USWDS. It also has 36 points that each product has to decide for itself, like whether typing "da" should find "Đà Nẵng", and the agent asks you when it reaches one. The agent still writes the tests and runs them in your project. Anything that needs a screen reader, a real phone or a real input method is still yours to try by hand.

Install it with the command below (you need Node.js 22.20 or later), then tell your agent "Use Sphinx to review [component name]":

```bash
npx skills add joeynguyen1412/Sphinx
```

If you don't want to install anything yet, use the prompt in the next section. The method is the same.

## Try it in your own project

Pick a component that keeps getting bug reports and give your AI agent the prompt below. I condensed it from the four steps above, so change it to fit your project.

```text
Component: [component name]

Don't change any code yet.

1. List what people can do with this component. Include the unfinished moments: holding, canceling halfway, pressing Escape, typing with an input method, data that changes in the middle of an interaction.
2. For each one, write what has to be true afterwards. If it isn't clear, ask me. Don't guess.
3. Turn the list into tests, run them on the current code and show me what fails.
4. Wait for my approval before you fix anything. Then run everything again.
```

Step 2 deserves the most time. Where the agent has to ask you something, it's usually because the product doesn't have an answer yet, so you can take that question straight to your team.

If you want to see real lists, open [Werewolf's scenario files](https://github.com/joeynguyen1412/werewolf-ui/tree/main/apps/docs/test) (their names end in `-scenarios.json`). [This guide](https://github.com/joeynguyen1412/werewolf-ui/blob/main/.claude/skills/verify/interaction-scenarios.md) shows how to write a scenario, and the [records of each round](https://github.com/joeynguyen1412/werewolf-ui/tree/main/docs/evidence) include the fixes that went wrong.

## What I haven't checked

I've only done this for 3 of the 85 components. The Angular version runs just part of the lists, and only in unit tests.

I haven't tried Safari, Firefox, screen readers or a real phone. Touch and typing in Vietnamese have only been simulated in Chromium. The [Interaction testing](/docs/interaction-testing) page shows what has been checked and where the frameworks still differ.

If you're using Werewolf, these fixes are in npm version 0.2.4 and later. The components live in your own code, so you need to update them, and [Troubleshooting](/docs/troubleshooting) shows how.
