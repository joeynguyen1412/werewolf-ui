# NumberInput scrubbing: evidence

[Roadmap](../plans/2026-12-25-state-machines.md) row B2 · [Editing record](number-input-editing.md) · base `a737afc`

## Result

The three adapters already behaved alike on a drag. The scenarios found six defects that all three shared. Each is fixed in the adapter, with no new shared file.

## Scenarios

The new list, `apps/docs/test/number-input-scrubbing-scenarios.json`, has 69 scenarios. The 20 hold and 42 editing scenarios pass before and after.

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 55 of 69 | 55 of 69 | 69 of 69 | 69 of 69 |
| Vue | 55 of 69 | 55 of 69 | 69 of 69 | 69 of 69 |
| Svelte | 55 of 69 | 55 of 69 | 69 of 69 | 69 of 69 |

The same 14 scenarios fail on the base in all three. An earlier version of the list missed the typed text defect: a step that named no target pressed the icon, not the value. A probe in Chromium showed it, and the scenarios now name the value.

## Defects found on the base

| What a person or an app saw | Expected from | Now |
| --- | --- | --- |
| With typed text in the focused field, a click on the value dropped the text | Typed text is committed on Enter or blur | The text stays |
| With typed text, a drag from the value that did not reach a step, or one ended with Escape, left the text in an unfocused field that never committed it | Same | The field keeps focus and commits on blur |
| `scrub` turned off mid-drag: the drag kept changing the value | `scrub` prop | The drag ends |
| `disabled` or `readOnly` mid-drag: the drag cursor and `data-dragging` stayed until the next move or release | Roadmap rule: stop listeners when a prop makes the control unavailable | The drag ends at once |
| Past min or max, part of a step stayed owed: from 9 with `max={10}`, 15px right then 8px back did nothing | Spec: dragging back moves on the next step | It moves |
| A drag that came back to where it started focused the field, as a click does | Spec: a press that moves less than 4px focuses the field | It does not focus |
| Escape before any step called `onValueChange` with the value the app already held | `onValueChange` is not called for pixels that do not complete a step | No call |

The first two rows are one cause: the press blurred the field even with typed text in it.

## Decided by Joey: a drag keeps its own running value

A drag counts from where it started and from its own last request, not from the value the app holds. Holds, clicks and keys count from the app's value (B1). All three frameworks agree. On 2026-12-25 Joey decided to keep it, so nothing changes. This decides NumberInput dragging only. Recorded in Chromium on the base, the same after the fix:

| The app | The person drags | `onValueChange` | The field shows |
| --- | --- | --- | --- |
| Caps at 2, value 0 | 40px out, then back, 8px at a time | 1, 2, 3, 4, 5, 4, 3, 2, 1, 0 | 1, then 2 while 3 to 5 and back to 2 are asked, then 1, 0 |
| Rejects everything, value 0 | The same | 1, 2, 3, 4, 5, 4, 3, 2, 1, 0 | 0 |
| Sets 50 by itself after the first step, value 4 | Two steps | 5, 6 | 5, then 6 over the app's 50 |
| Sets 50 by itself after the press, value 4 | One step | 5 | 5 |

An app that passes its limit as `max` does not see the first row. The list asserts only what is settled: what the field shows, and the first request.

The reason to keep the running value: counting each move from the app's value, as holds do, would end the dead travel after a cap. It would also stop an app that stores a value later: every move would ask for one step past the old value until the answer arrives, so a five step drag could end at 1.

## Behavior that stays

- A drag from the value of a focused field without typed text takes focus off it, so it shows the formatted value while dragging. A drag from the icon or the texts leaves focus where it was.
- Escape puts back the value from the start of the drag, also when the app changed it since.
- Typed text that parses is where the drag starts.

## What was considered

- Fixing each adapter in place: taken. Each fix is one to four lines.
- A shared helper for the drag session: not needed for any of the defects, and it would move state the three adapters already agree on.
- A state machine: not needed. A drag is live or not.

## Production JavaScript size in bytes

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| React | 8,708 | 8,777 | +69 |
| Vue | 9,631 | 9,706 | +75 |
| Svelte | 10,314 | 10,388 | +74 |

Measured with `node scripts/measure-component.mjs number-input`, Node 22.24.0 and Vite 8.4.0.

## Render counts and frame times

240 pointer moves, one per frame, out 320px and back twice. Medians of five runs in headless Chromium with development builds, on one machine.

| Framework | Value changes | Redraws | DOM mutations | Script, before and after | Frame p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| React (commits) | 160 | 160 | 960 | 332ms, 353ms | 16.7ms |
| Vue (component updates) | 160 | 1,600 | 480 | 19ms, 20ms | 16.7ms |
| Svelte (not reported) | 160 | | 480 | 84ms, 71ms | 16.8ms |

Value changes, redraws, DOM mutations and frame times are the same before and after. Script time differs by less than it does between runs of the same code (React 317ms to 375ms, Vue 20ms to 26ms, Svelte 71ms to 87ms after the fix). The frameworks are not comparable with each other here: each development build does different extra work.

## Reproduce

Run `npm ci` and `npm run build:tokens` first.

```sh
node .claude/skills/verify/playground/examples/number-input-scrubbing.mjs
node .claude/skills/verify/playground/examples/number-input-scrubbing-cost.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/number-input)
(cd packages/vue && ../../node_modules/.bin/vitest run test/number-input)
(cd packages/svelte && ../../node_modules/.bin/vitest run test/number-input)
```

For the base, run `git checkout a737afc -- registry/werewolf`, then restore with `git checkout HEAD -- registry/werewolf`.

## Not tested

Physical touch devices (touch was driven through Chromium), a lost pointer capture without a cancel event, two pointers at once in the scenarios (one React test covers it), screen readers, Firefox, Safari, and performance on a slow device or a production build.
