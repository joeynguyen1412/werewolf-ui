# NumberInput editing and validation: evidence

[Roadmap](../plans/2026-12-25-state-machines.md) row B1 · [Pilot record](number-input-machine.md) · base `677b74b5`

## Result

The three adapters now agree on one rule: the field shows the value the app holds, unless there is typed text that is not committed yet. Before, each adapter kept a text copy of the value after a commit or a step, and treated it as if the user had typed it.

No shared file was added. The fix is in the three adapters, and it removes state from each.

Joey's decision for this row (2026-12-25): while a step button is held, each step starts from the value the app holds, so a rejected or capped step is asked for again and never builds up. It is applied to holds, clicks, arrow keys and Page Up and Down.

## Scenarios

The new list, `apps/docs/test/number-input-editing-scenarios.json`, has 42 scenarios. The 20 hold scenarios pass before and after.

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 21 of 42 | 19 of 42 | 42 of 42 | 42 of 42 |
| Vue | 18 of 42 | 17 of 42 | 42 of 42 | 42 of 42 |
| Svelte | 18 of 42 | 17 of 42 | 42 of 42 | 42 of 42 |

## Defects found on the base

All three frameworks, unless one is named.

| What a person or an app saw | Now |
| --- | --- |
| Tabbing through a field sent `onValueChange`, and rounded or clamped a value nobody typed: 1234.5678 became 1235, and 200 with `max={100}` became 100 | Nothing is sent without typed text |
| Enter, then leaving the field, sent the same value twice | Sent once |
| The app changed the value while the field had focus. The old number stayed on screen, and leaving the field wrote it back | The new value shows and nothing is sent |
| After a commit the app rejected or capped, the focused field kept the typed number while `aria-valuenow` and the form value held another | It shows the app's value |
| Arrow keys and Page Up built on rejected steps: 1, 2, 12, 22 | 1, 1, 10, 10 |
| Holds and clicks built on rejected or capped steps (Vue and Svelte always, React depending on when it drew) | Asked again from the app's value |
| Clearing a second time after the app set a value sent nothing, and the old value came back on blur | Sends `null` |
| Enter or an arrow key during an input method's composition committed or stepped | Left to the input method |
| A typed draft was committed after the field turned `readOnly` or `disabled` | Dropped |
| With a step such as 0.0001, the focused field showed 1.2345 as 1.235, and leaving it rounded the value to that | Shows up to 12 decimals |
| Vue: taking a focused field off the page committed the typed text. React did not | Vue does not either |

## Behavior that stays

- Typed text stays when the app changes the value during typing, and is committed on blur or Enter.
- Enter clamps even with `clampOnBlur={false}`.
- Group separators are stripped wherever they are, so `1,2,3` reads as 123 in `en-US`.

## Accepted by Joey

Joey accepted this change and the two remaining differences below on 2026-12-25 ([#720](https://github.com/joeynguyen1412/werewolf-ui/pull/720)). The [Svelte package notes](../../packages/svelte/README.md) show how to bind a value the app may reject, cap or delay.

An app that stores a value later (for example after a server answers) now shows the old value between Enter and the answer. Before, the focused field kept the typed number until blur. Step buttons on an unfocused field already behaved this way.

## Remaining differences

Both are accepted. Both are Svelte, both behave the same as on the base, and neither is in the scenario list, because the list cannot pass them.

1. **One-way `value`.** With `<NumberInput value={held} onValueChange={...} />`, without `bind:`, a rejected or capped step stays in the field and the next one builds on it. Five clicks ask for 1, 2, 3, 4, 5 and show 5, whether the app caps at 2 or ignores them. A component cannot tell a one-way prop from a bound one, and Svelte keeps a local write to a one-way prop until the app's value changes. `bind:value={() => held, (next) => ...}` behaves like React and Vue.
2. **Removing a focused field with typed text.** Chromium blurs the field as Svelte takes it off the page, before any teardown of the component runs, so the text is committed. To see it, add this to the editing list and run the Chromium route, with scenes that drop the component when `mounted` is false: `[["fill", "input", "5"], ["set", {"mounted": false}], ["expect"]]`.

## What was considered

- Fixing each adapter in place: taken. The defects come from the state each adapter holds, and the new state is smaller than the old.
- A shared calculation or helper for commit: not needed. It would still leave each adapter to hold the draft.
- A state machine: not needed. There are two states, typed text or none.
- React holds call `flushSync`, so the app's answer is drawn before the next step reads it.

## Production JavaScript size in bytes

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| React | 8,821 | 8,708 | -113 |
| Vue | 9,774 | 9,631 | -143 |
| Svelte | 10,434 | 10,314 | -120 |

Measured with `node scripts/measure-component.mjs number-input`, Node 22.24.0 and Vite 8.4.0.

## Other gates

- `npm run verify` and `npm run check:comments` pass. No existing test was changed.
- Fresh Vite apps in React, Vue 3 and Svelte 5: `init`, `add number-input`, a second `add` that changed nothing, and a production build. In Chromium, an app capping at 2 was asked for 1, 2, 3, 3, 3 during a hold in each.
- No new dependency. Props, events, slots, snippets, form fields, DOM attributes and classes are unchanged.
- Scrubbing is row B2. It changed only where it shared the draft state: a drag no longer leaves a text copy behind.

## Reproduce

Run `npm ci` and `npm run build:tokens` first.

```sh
node .claude/skills/verify/playground/examples/number-input-editing.mjs
node .claude/skills/verify/playground/examples/number-input.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/number-input)
(cd packages/vue && ../../node_modules/.bin/vitest run test/number-input)
(cd packages/svelte && ../../node_modules/.bin/vitest run test/number-input)
```

## Not tested

Physical touch devices, a real input method (composition was driven through Chromium), screen readers, Firefox, Safari, a native form reset, and runtime performance.
