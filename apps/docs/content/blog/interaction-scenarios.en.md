---
title: "Before you ask AI to fix a component, write down what people do with it"
description: "I wanted the same component to behave the same in React, Vue and Svelte. What helped most turned out to be a very simple list."
date: 2026-12-26
author: Joey Nguyen
tags: testing, components, AI agents
draft: true
---

<!--
English version. Keep it in step with interaction-scenarios.vi.md: same numbers, same sections. The numbers come from
docs/evidence/ and apps/docs/test/*-scenarios.json, counted on 2026-12-26.
Before publishing: the sentence about npm version 0.2.3 is only true until the next release.
-->

You press Tab to move past a number field. You haven't typed anything, but the 1234.5678 in it is now 1235.

Next is a field where you pick a city. You're typing in Vietnamese, and you press Enter to finish the word. The list takes that Enter and picks an option you never wanted.

Both of these bugs were in Werewolf UI, in the React, Vue and Svelte versions alike. None of the tests we had caught them.

Here's how bugs like these were found, why my first idea went nowhere, and how you can do the same in your own project.

## What I wanted to solve

Werewolf has 85 web components, and each framework gets its own version. Side by side they look identical. But when someone holds a button, drags a row or presses Escape halfway through, each version can react in its own way.

Take an app that sells at most 2 tickets per person. Someone holds down the plus button. The React version asks for 3, the app says no, and the next time it asks for 3 again. The Vue and Svelte versions didn't notice the no. They went on to ask for 4, then 5.

I wanted people to get the same result whichever framework you use. I started with three components that have a lot of tricky interactions: a number field (NumberInput), a drag and drop list (SortableList) and a searchable select (Combobox).

## The first idea sounded right

The three versions behave differently because they were written three times. So write the interaction logic once and share it.

I picked a state machine. Put simply, it's a way of writing code where you list every state a component can be in, such as waiting, holding or released, and spell out when it moves from one to another.

The first trial was for the plus and minus buttons of the number field. It fixed one old bug and added a new one. If you held the button, moved the pointer off it, moved back and let go, the number jumped one extra step. Because the code was shared, all three frameworks had the bug.

The state machine did exactly what its table of cases said. The table was just missing this one.

Once the missing cases were in, I compared the corrected state machine with a plain function. Both worked. The plain function was shorter and added about half the size, so I kept that.

By then I could see that the most valuable part was the table of cases. With it, any way of writing the code can be checked.

## Starting again from a list

For everything after that, the list came first. Each line says what someone does and what has to be true afterwards.

| What someone does | What has to be true afterwards |
| --- | --- |
| Tabs past a number field without typing | The number stays as it was |
| Presses Enter while a word is still being composed | Nothing is picked yet |
| Presses Escape while dragging a row in a Dialog | The row goes back, the Dialog stays open |
| Types "da" in the city field | "Đà Nẵng" is found |

With the list in hand, there were four steps:

1. Run the list on the old code, before changing anything.
2. Look at every line that fails. Sometimes the code is wrong, and sometimes the list is.
3. Fix the bug where it lives, with as little new code as possible.
4. Run everything again in React, Vue and Svelte, in unit tests and in the Chromium browser.

AI agents wrote the lists, fixed the code and kept the records. My part was to answer what the code couldn't. Should "da" find "Đà Nẵng"? If the data changes while someone is dragging a row, should the drag go on or stop?

Nobody had decided these things before, so the components did whatever the code happened to do. Having to fill in the "afterwards" column is what showed me the answers were missing.

## The results

Each line of a list is a scenario. This is how many of them the old code failed in Chromium, before any fix.

| Component | Scenarios | React | Vue | Svelte |
| --- | --- | --- | --- | --- |
| NumberInput | 131 | 47 | 49 | 49 |
| SortableList | 81 | 22 | 22 | 23 |
| Combobox | 76 | 13 | 12 | 18 |
| Total | 288 | 82 | 83 | 90 |

About three in ten failed. Several scenarios can fail because of the same bug, so this isn't a count of bugs. It's still far more than the existing tests had shown.

After the fixes, all 288 pass in all three frameworks. The lists have grown since, to 327 scenarios on December 26, 2026.

In the end, no component needed a state machine. There was no new library to install either, and each component grew by less than 1 KB compressed.

People using these components probably won't notice anything new. They just won't see a number change by itself, Enter pick the wrong option, or Escape close the whole Dialog.

## What I learned

**Know the result you want before you choose how to build it.** I chose a state machine before all the cases were written down. Only with the full list could I see that a plain function was enough.

**Run it on the old code before you fix anything.** That tells you which bugs are real and when you're done. If everything passes the first time, the list may be too easy.

**Shared code means shared bugs.** I moved to sharing the list instead. Each version is still written the way its framework likes, as long as the result is the same.

**Passing unit tests doesn't mean it works.** One drag handle was turned off, and people could still drag it. The unit tests of all three versions missed it. It only showed up in Chromium.

**Review the fix too.** The first fix for the drag and drop list made the page scroll back to the list by itself in Vue and Svelte. No line in the list was about scrolling, so nothing failed. It took a review to see it. A list only checks what you thought of.

## Try it in your own project

You don't need Werewolf for this. Pick the component you get the most bug reports about, and give your AI agent a prompt like the one below. I condensed it from the steps above, so change it to fit your project.

```text
Component: [component name]

Don't change any code yet.

1. List what people can do with this component. Include the unfinished moments: holding, canceling halfway, pressing Escape, typing with an input method, data that changes in the middle of an interaction.
2. For each one, write what has to be true afterwards. If it isn't clear, ask me. Don't guess.
3. Turn the list into tests, run them on the current code and show me what fails.
4. Wait for my approval before you fix anything. Then run everything again.
```

Step 2 deserves the most time. The questions your agent asks you there are often the ones your product has no answer for yet.

If you'd like to see a finished list, open [Werewolf's scenario files](https://github.com/joeynguyen1412/werewolf-ui/tree/main/apps/docs/test) (their names end in `-scenarios.json`) or read [how to write a scenario](https://github.com/joeynguyen1412/werewolf-ui/blob/main/.claude/skills/verify/interaction-scenarios.md). The [records of each round](https://github.com/joeynguyen1412/werewolf-ui/tree/main/docs/evidence) are there too, including the fixes that went wrong.

## What I haven't checked

This covers 3 of 85 components so far. The Angular version runs only part of the lists, in unit tests.

I haven't tried Safari, Firefox, screen readers or a real phone either. Touch and typing with an input method were simulated in Chromium. The [Interaction testing](/docs/interaction-testing) page shows what has been checked and where the frameworks still differ.

If you already use Werewolf, these fixes aren't in npm version 0.2.3 yet. You can get the updated components from the registry by following [Troubleshooting](/docs/troubleshooting).
