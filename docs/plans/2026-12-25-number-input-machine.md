# NumberInput step button pilot

Status: accepted and merged ([#715](https://github.com/joeynguyen1412/werewolf-ui/pull/715)). Base revision `cc24ea6c`. Results and measurements are in the [evidence record](../evidence/number-input-machine.md). This is phase A of the [roadmap](2026-12-25-state-machines.md).

The pilot asked one question: is one shared press-and-hold file better than three copies, and does it need to be a state machine? The answer is yes to sharing and no to the state machine. A plain helper passes the same scenarios and is smaller.

It covers both step buttons on the web. Parsing, scrubbing, keyboard editing, Agent Bridge, tokens and native code stay out of scope. The public API, styling, dependencies and registry item names do not change.

## Behavior contract

Each row is covered by at least one entry in `apps/docs/test/number-input-scenarios.json`, except unmounting, which has its own unit tests. The React, Vue and Svelte suites play that list, and the browser playground plays it again in Chromium with a real mouse and emulated touch. Results are from the browser and are the same in all three frameworks. `c39ccb1b` is the first version of the pilot, a state machine.

| Starting point | Event | Required result | Base | `c39ccb1b` | Now |
| --- | --- | --- | --- | --- | --- |
| Idle | Primary press | Wait 450 ms | Pass | Pass | Pass |
| Idle | Press with any other button | Ignore it | **Fail** | **Fail** | Pass |
| Idle | Click without a pointer press | Step once | Pass | Pass | Pass |
| Waiting | Release, then click | Step once, on the click | Pass | Pass | Pass |
| Waiting | Leave, return, release, then click | Step once, on the click | Pass | Pass | Pass |
| Waiting | Delay expires | Step at once, then every 100 ms | Pass | Pass | Pass |
| Repeating | Release, then click | Stop. The click adds no step | Pass | Pass | Pass |
| Repeating | Leave, return, release, then click | Stop on leave. The click adds no step | Pass | **Fail** | Pass |
| Repeating | Leave, release outside or over the other button, then a separate activation | Stop on leave. The activation steps once | **Fail** | Pass | Pass |
| Repeating | Cancel, then a separate activation | Stop. The activation steps once | **Fail** | Pass | Pass |
| Repeating | The value reaches `max`, then the app lowers it while the button is held | Stop. The release adds no step | Pass | **Fail** | Pass |
| Waiting or repeating | `readOnly` turns on, or the step buttons are hidden | Stop. Turning it back does not resume | **Fail** | **Fail** | Pass |
| Repeating | `disabled` turns on, then off | Stop. The release adds no step | **Fail** | **Fail** | Pass |
| Waiting or repeating | Unmount, also from inside a step | Leave no timer behind | Not measured | Pass | Pass |

Buttons that are removed from the page send no release or leave event, so each adapter ends the hold itself when they go away.

## What was done

1. **Scenarios first.** The shared list was run on the base and on `c39ccb1b` before any code changed.
2. **Defects.** The regression from the first version and the defects in the base are fixed.
3. **Comparison.** A corrected state machine and a plain helper were both run through every scenario. Both pass. The helper has fewer lines and adds less to each framework, so it is the version kept, in `registry/werewolf/lib/number-input-hold.ts`.
4. **Installation.** A fresh Vite app in each framework installs the component, resolves the shared file and builds.

## Moved to B1

The three frameworks disagree when the app holds the value and does not accept a step. The shared file does not touch this, because each adapter still computes its own next value. These are the values each one asks for during a 900 ms hold from 0:

| The app | React | Vue and Svelte |
| --- | --- | --- |
| Ignores every change | 1, 1, 1, 2, 1 | 1, 2, 3, 4, 5 |
| Caps the value at 2 | 1, 2, 3, 3, 3 | 1, 2, 3, 4, 5 |

The React values are from the unit suite. In Chromium, the B3 runner records 1, 2, 1, 1, 1 for the first row, because React draws at other moments there.

Joey left this out of the pilot on 2026-12-25 and decided it for B1 the same day: each step starts from the value the app holds, so a rejected or capped step is asked for again and never builds up, in all three frameworks and whenever a framework draws.

B1 applies it to holds, clicks, arrow keys and Page Up and Down. An app that caps the value at 2 is now asked for 1, 2, 3, 3, 3, and an app that ignores every change for 1, 1, 1, 1, 1. One case is left: a Svelte app that passes `value` one way, without `bind:`. Results are in the [B1 evidence record](../evidence/number-input-editing.md).

## Decision

| Gate | Result |
| --- | --- |
| Every row passes in all three frameworks, and the existing suites still pass | Met |
| Fixes the base defects in the table and adds no new one | Met |
| Fewer implementation lines than three copies | Met, 14 fewer |
| At most 300 more gzip bytes per framework | Met, 86 to 134 |
| Fresh installs build, with no new dependency | Met |
| The simpler passing version is kept | Met, the plain helper |

Accepting the pilot does not approve any other row of the roadmap.
