# NumberInput step button pilot

Status: built on this branch at `c39ccb1b`, not ready to merge. Base revision `cc24ea6c`. Measurements are in the [evidence record](../evidence/number-input-machine.md). This is phase A of the [roadmap](2026-12-25-state-machines.md).

The pilot answers one question: is one shared press-and-hold file better than three copies, and does it need to be a state machine? It covers both step buttons on the web. Parsing, scrubbing, keyboard editing, Agent Bridge, tokens and native code stay out of scope. The public API, styling, dependencies and registry item names do not change.

## Behavior contract

The first version of this table was titled "Behavior to preserve", but some rows were not what the code did, and two cases were missing. The table below separates what the base does from what the pilot must do. Results come from Chromium with a mouse and agree across React, Vue and Svelte. The cancel row is the exception: it comes from the evidence record, where the cancel event was dispatched by script.

| Starting point | Event | Required result | Base | `c39ccb1b` |
| --- | --- | --- | --- | --- |
| Idle | Primary press | Wait 450 ms | Pass | Pass |
| Idle | Press with any other button | Ignore it | **Fail**, steps and repeats | **Fail** |
| Idle | Click without a pointer press | Step once | Pass | Pass |
| Waiting | Release, then click | Step once, on the click | Pass | Pass |
| Waiting | Leave, return, release, then click | Step once, on the click | Pass | Pass |
| Waiting | Delay expires | Step at once, then every 100 ms | Pass | Pass |
| Repeating | Release, then click | Stop. The click adds no step | Pass | Pass |
| Repeating | Leave, return, release, then click | Stop on leave. The click adds no step | Pass | **Fail**, adds a step |
| Repeating | Leave, release outside, then a separate activation | Stop on leave. The activation steps once | **Fail**, activation lost | Pass |
| Repeating | Cancel, then a separate activation | Stop. The activation steps once | **Fail**, activation lost | Pass |
| Waiting or repeating | `readOnly` or `disabled` turns on | Stop. Turning it off again does not resume | **Fail** for `readOnly`, the value runs to `max` | **Fail** for `readOnly` |
| Waiting or repeating | Unmount, also from inside a step | Leave no timer behind | Not measured | Pass, in unit tests |

Two rows need explaining:

- **Leave, return, release.** The browser still sends a click, because the press and the release hit the same button. A field that reaches `max` while held shows the same fault: the button is disabled, which counts as a leave, and if the app then lowers the value, releasing adds a step.
- **`readOnly`.** The buttons are removed from the page, so no release or leave event arrives. The adapter has to stop the timer itself.

## Remaining work

1. **Scenarios first.** Turn every row above into one shared list that the React, Vue and Svelte suites all run. The current Vue and Svelte suites only cover unmounting during a hold. Run the list against `cc24ea6c` and record the results before changing more code. Keep the browser probe as well, and add the leave, `readOnly` and non-primary rows to it: the unit test environment does not produce the click or leave events a browser does.
2. **Fix the regression.** Leaving during a repeat needs its own state. From there, a release on the button swallows the click that follows, and a click with no release counts as a new activation. Correct the unit test that expects a repeat followed by a leave to be idle.
3. **Fix the two base defects.** Ignore presses that are not from the primary button. Stop the timer when `readOnly` or `disabled` turns on.
4. **Compare with a plain helper.** Write the same behavior as a shared function with ordinary flags and no transition table. Run the same scenarios and `node scripts/measure-number-input.mjs` on both. Keep the shorter one that passes every row.
5. **Update the evidence.** Record the new results, sizes and line counts, the comparison from step 4 and the commit under review.

## Open decision for Joey

The three frameworks disagree when the app holds the value and does not accept a step. The shared file does not touch this, because each adapter still computes its own next value. These are the values each one asks for during a 900 ms hold from 0:

| The app | React | Vue and Svelte |
| --- | --- | --- |
| Ignores every change | 1, 1, 1, 2, 1 | 1, 2, 3, 4, 5 |
| Caps the value at 2 | 1, 2, 3, 3, 3 | 1, 2, 3, 4, 5 |

Proposed: leave it out of the pilot, list it as a known difference and settle it in B1, which already covers updates from the app. The proposed rule for B1 is that each step starts from the value the app holds, so a rejected step is asked for again and never builds up.

## Decision

The pilot is ready for review when all of these hold:

- Every row of the contract passes in all three frameworks, and the existing suites still pass.
- It fixes the base defects in the table and adds no new one.
- The repository has fewer implementation lines than with three copies.
- Each framework grows by at most 300 gzip bytes over the base. At `c39ccb1b` the growth is 167 to 187 bytes.
- A fresh app in each framework installs the component, resolves the shared file and builds. Dependency counts do not change.
- The comparison in step 4 is recorded, and the simpler passing version is the one kept.

If the plain helper wins, keep it: the shared file and the scenarios are the result, and the roadmap continues without state machines as its default. If neither version beats three copies, revert the implementation, keep the scenarios and fix the defects in place. Passing does not approve any other row of the roadmap.
