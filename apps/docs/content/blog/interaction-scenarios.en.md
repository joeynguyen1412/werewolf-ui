---
title: "A list of scenarios found the bugs, without a state machine"
description: "I planned one shared state machine for React, Vue and Svelte. What helped was writing down what a person does and what must be true afterwards, then playing that list against every version."
date: 2026-12-26
author: Joey Nguyen
tags: testing, components, AI agents
draft: true
---

<!--
English version. Keep it in step with interaction-scenarios.vi.md: same numbers, same sections. The numbers come from
docs/evidence/ and apps/docs/test/*-scenarios.json, counted on 2026-12-25.
Before publishing: the paragraph about version 0.2.3 is only true until the next release.
-->

The plan was one shared state machine for the components with the hardest interactions, so that React, Vue and Svelte would behave alike. A state machine is code that names every mode a component can be in and what moves it from one mode to the next. The first pilot was exactly that.

What found the problems was much plainer. I call it a list of scenarios: what a person does, what the app changes in between, and what must be true afterwards. One list, played against every framework version. The lists found the defects. Nearly all of them were then fixed where they were, with less code or a little more, with no state machine and no new dependency.

AI coding agents did the work under my direction: the lists, the fixes and the records. The open product questions came back to me.

<!-- Joey: what made you want a shared state machine in the first place? One or two sentences here would explain the starting point better than I can. -->

## What a scenario looks like

Think of a number field with a plus button. Your app caps the value at 2. Someone holds the button down.

```json
{
  "name": "a capped app is asked for one past its cap during a hold",
  "props": { "cap": 2 },
  "steps": [
    ["press"],
    ["wait", 900],
    ["release"],
    ["expect", 1, 2, 3, 3, 3],
    ["shows", "input", "2"]
  ],
  "on": "increase"
}
```

In words: press the plus button, keep it down for 900 milliseconds, let go. The field waits 450 milliseconds, then steps every 100, so the app is asked five times: 1, 2, 3, 3, 3. The field shows 2. Each step starts from the value the app holds, so a capped step is asked for again and never piles up.

Before, Vue and Svelte asked for 1, 2, 3, 4, 5. Each version kept its own running number, and the app's answer was ignored.

The same file is played by unit tests in React, Vue and Svelte, and then again in Chromium with the browser's pointer and keyboard. Angular plays the part that applies to it, in unit tests only.

## The pilot: the state machine lost

The first round covered press and hold on NumberInput's step buttons. The state machine version fixed one of the old code's defects and added a new one to all three frameworks: leave the button during a hold, come back, release, and the value moved one extra step. The list of cases it was built from had missed that. Shared logic shares its mistakes, so the scenarios have to come first.

Then a corrected state machine and a plain helper function both ran the same scenarios. Both passed. The helper was 47 lines against 56, and added 86 to 134 bytes gzipped per framework, against 206 to 235. I kept the helper.

## What the lists found

Some of these you have probably met as a user.

- **Tab through a number field and the value changes.** 1234.5678 became 1235. Nobody had typed anything.
- **Press Enter while an input method is still composing a word.** Vietnamese typists know this moment. The Combobox picked the highlighted option.
- **Press Escape during a drag in a list inside a Dialog.** The row stayed in the drag and the Dialog closed.
- **Your app replaces every row in a Svelte list at once.** The list showed nothing.
- **A handle is disabled.** In a real browser you could still drag it. The shared scenarios only caught this when run in a browser.

The lists also raised questions the specs had not answered. Should typing "da" find "Đà Nẵng"? I said yes. Search on the web now ignores Latin accents and reads "đ" as "d".

<!-- Joey: have you hit one of these yourself, as a user of some other product? If so, one line here. If not, delete this comment. -->

## Questions only a person could answer

Writing "what must be true afterwards" forces you to have an answer. Sometimes there was none. Three of the ones I had to settle:

- **Your app changes the rows while someone is dragging one.** The drag ends, the row goes back, nothing is asked of the app, and "Move canceled" is announced.
- **A drag on a NumberInput, in an app that caps at 2.** The drag keeps its own count: it asks for 1 up to 5 on the way out, and counts back down on the way back, so the first part of the return seems to do nothing. I kept it, because the other rule would stall a drag in an app that saves the value later. An app that passes its limit as `max` does not see this.
- **Enter in a Combobox with the list open and nothing highlighted.** It used to submit the form. Now it stays in the field.

What changes for someone using these components is mostly small and dull, which is the point. Tab into a Combobox with a picked option and typing replaces it. Inside a Dialog, the first Escape on a moving row only puts the row back, and the next one closes the Dialog. A disabled Combobox submits nothing.

## The numbers

The first round of each list, in Chromium. The middle column is how many scenarios the old code passed. All of them pass after the fix.

| First round | Scenarios | Old code passed (React / Vue / Svelte) | Size change in bytes, gzipped |
| --- | --- | --- | --- |
| NumberInput: holding a button | 20 | 10 / 10 / 10 | +86 / +134 / +112 |
| NumberInput: typing | 42 | 19 / 17 / 17 | -113 / -143 / -120 |
| NumberInput: dragging | 69 | 55 / 55 / 55 | +69 / +75 / +74 |
| SortableList | 81 | 59 / 59 / 58 | +264 / +299 / +289 |
| Combobox | 76 | 63 / 64 / 58 | +67 / +121 / +172 |

Only the first round needed a new shared logic file. The later ones were fixed where they were, mostly a few lines next to the state they concern. Typing in NumberInput even got smaller, because the fix removed state.

Follow-ups added more scenarios and some new behavior, and that cost more bytes. From start to end, the SortableList file grew by 372 to 710 bytes and the Combobox by 448 to 569.

Counted on 25 December 2026, React, Vue and Svelte each play 326 scenarios: 131 for NumberInput, 92 for SortableList and 103 for Combobox. Angular plays 290 of them.

## What did not go well

Some fixes added defects of their own, and those had to be caught.

- The first SortableList fix gave focus back to a row and scrolled the page to the list. It failed 8 of 18 scroll checks in Vue and Svelte.
- A later version in Svelte pulled focus back to the handle after any key, so an app shortcut that moves focus stopped working.
- The first Combobox change stopped Escape from closing the list in Svelte when the app had a wrapper that stops key events. In React, the app was no longer told when it opened a disabled field.
- A first Angular fix for Escape in a Dialog swallowed a quick Escape after a drop. A real app showed it.

The lists can be wrong too. The first Combobox list had steps that were wrong about what a person does, and it was corrected before any component changed. An early drag list missed a defect where typed text was lost, because one step pressed the field's icon when it should have pressed the value. A list checks only what you wrote down, the way you wrote it.

## What is not tested

- Only three components: NumberInput, SortableList and Combobox.
- Safari and Firefox.
- Screen readers.
- Physical touch devices. Touch is simulated.
- Real input methods. Composition is simulated.
- Angular's lists run in unit tests only.
- SwiftUI and Jetpack Compose.
- The Chromium run is started by hand. Unit tests run on every pull request.

Some things are still different or broken. In Svelte, a `value` passed one way, without `bind:`, still lets rejected steps pile up. PhoneInput's country list cannot be used inside a React Dialog. An app that refuses a new row order still hears the row announced as moved. All three were recorded on 25 December 2026.

One more thing if you want to use this today: the fixes are not in the npm release 0.2.3. They are on the site's registry, and [Troubleshooting](/docs/troubleshooting) shows how to install an updated component from there.

<!-- Joey: will a release with these fixes be out when you publish this? If yes, replace the paragraph above with the version number. -->

## Try it on your own project

The [Interaction testing](/docs/interaction-testing) page shows the coverage and the differences between frameworks. The [scenario lists are on GitHub](https://github.com/joeynguyen1412/werewolf-ui/tree/main/apps/docs/test), in the files ending in `-scenarios.json`, with [how to write one](https://github.com/joeynguyen1412/werewolf-ui/blob/main/.claude/skills/verify/interaction-scenarios.md) and [the records of what was found](https://github.com/joeynguyen1412/werewolf-ui/tree/main/docs/evidence).

You do not need any of my code. Pick the one component people fight with most. Write down a few things a person does to it, including the rude ones: hold, cancel, press Escape, change the data halfway. Next to each, write what must be true afterwards. Run the list before you change anything.
