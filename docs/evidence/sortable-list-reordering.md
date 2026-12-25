# SortableList reordering: evidence

[Roadmap](../plans/2026-12-25-state-machines.md) row C5 · base `558b95f` · `main` merged up to `e4e854e` (Angular only, no SortableList there)

## Result

The three frameworks reordered alike when nothing interrupted a move. The scenarios found eleven defects, most of them shared, all in a move that was interrupted. Review and a further check added one more, in Vue. Each is fixed in the adapter. The one shared file that changed is `behaviors-pointer.ts`, which the React list and ResizablePanels already used. No new shared file and no state machine.

Three choices made here need Joey's acceptance, and three things were left as they are: see [For Joey](#for-joey).

## Scenarios

`apps/docs/test/sortable-list-scenarios.json` has 81 scenarios: keyboard, pointer and touch, both at once, changes halfway, row shapes, and apps that accept, reject or delay an order.

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 58 of 81 | 59 of 81 | 81 of 81 | 81 of 81 |
| Vue | 57 of 81 | 59 of 81 | 81 of 81 | 81 of 81 |
| Svelte | 57 of 81 | 58 of 81 | 81 of 81 | 81 of 81 |

Each framework also has a test of its own for a press on a disabled handle, which fails on the base and passes now. The runner gives a disabled element no pointer events, and Chromium does, so only the Chromium run showed that defect.

The runner gained one step, `tap`: a second finger on a touch screen. It has its own test.

jsdom does not scroll, so `sortable-list-scroll.mjs` checks the page in Chromium: after the app sets a new order with the list out of view, focus is kept and the page stays where it is, with focus on a handle and in an input inside a row. Review found that the first version of this change failed it in Vue and Svelte (8 of 18 cases at `901dbe2`): giving focus back scrolled to the list. The base passes no case either, because Vue and Svelte lost focus there. All 18 pass now. The Vue and Svelte suites also check that focus is given back without scrolling.

## Defects found on the base

R, V and S say which framework had it.

| What a person or an app saw | Where | Expected from |
| --- | --- | --- |
| A disabled handle, and any handle of a disabled list, could still be dragged, and the drop reported a new order | R V S, browser only | `disabled` prop: the handles are off |
| The app changed the rows during a drag, and the drop used the positions from before. React moved a different row than the one dragged. Vue and Svelte reported the old order, with a removed row in it or an added row moved | R V S | `onValueChange` gives the new order of the rows |
| The dragged row removed, or the list or row disabled, mid drag: the drag stayed on | R V S | Roadmap rule: stop listeners when a prop makes the control unavailable |
| Escape wrote the whole order from the pick up back, over rows the app had added, removed or sorted since | R V S | Spec: Escape puts the row back |
| Escape without a move called `onValueChange` | R V S | Called after a drop and after a keyboard move |
| Tab dropped a row without announcing it | R V S | Spec: every drop is announced |
| The picked up row removed, or the row or list disabled: the pick up stayed (in Chromium, only after a removal), and after a removal no row could be dragged | R V S | Same roadmap rule |
| Space or Enter during a pointer drag picked the row up a second time | R V S | One move at a time |
| A second finger on the dragged handle ended the drag, and on another handle renamed it | R V S | One pointer drags |
| After two rejected arrow presses, leaving the handle did not drop the row | R V | Spec: moving focus away drops it |
| Rows written as `v-if` and `v-else` inside a `v-for` shared keys, and a reorder showed a row twice. Found while writing the scroll check; it has its own Vue test | V | Rows are identified by `value` |
| The app stored or set an order, and the handle lost focus. A picked up row was dropped by it | V S | Spec: focus stays with the move. React already did this |

## Behavior that stays

- A keyboard move is computed from the order the app holds, so a rejected move is asked again and never builds up, as with NumberInput steps.
- A press on another handle while a row is picked up drops that row and starts no drag.
- A disabled row can be passed by a pointer or keyboard move.
- Escape does not end a pointer drag.
- A keyboard move still scrolls to follow the row where it did on the base. Vue and Svelte give focus back for the person's own move with scrolling, and for an app's order without.

## For Joey

### Choices made here

Neither the spec nor the docs settled these, and each fix needed one. Changing any of them is a few lines per framework and its scenarios.

1. **The rows change during a pointer drag: the drag ends.** The row goes back, nothing is asked, and "Move canceled" is announced. Example: you drag Revenue down, a server answer adds a widget, and Revenue snaps back. The other choice is to keep dragging and measure the rows again. It is kinder to the person and needs more code, with little room left under the size limit. A delaying app can cause this by storing the previous drop during the next drag.
2. **Escape after the rows changed: only the picked up row goes back**, after the row it followed at the pick up. Rows the app added, removed or sorted stay. Example: you pick up Churn and move it down, the app removes Revenue, you press Escape, and Churn is back right after Sign-ups. The other choice is the same position number, which would put it last here.
3. **Disabling a list or the picked up row ends the pick up** where it is, announced as a drop. Moves already made stay, as when focus leaves.

### Left as they are

1. **Escape during a pointer drag does nothing**, in all three. The spec's Escape row reads as the keyboard move. Recommended: let Escape cancel a pointer drag too, with a line in the spec.
2. **A rejected move is still announced as done.** An app that refuses the order hears "Revenue moved to position 2 of 4" while the list shows it first. All three agree.
3. **Where a row added later appears.** Both of these also behave so on the base, and neither is in the scenario list.
   - An uncontrolled list with no `defaultValue` that nobody has moved yet: an added first item shows first in Vue, and last in React and Svelte. React keeps the order from the first render. The fix there is one line, and the spec ("without it the rows start in written order") does not clearly ask for it. Recommended: make React match Vue.
   - Svelte lists rows in the order they were mounted, not in page order, although its [package notes](../../packages/svelte/README.md) say page order. So a row that `value` does not name appears last wherever it is written. The fix Combobox uses (`orderedParts`) measured about 320 more gzip bytes in a prototype, which takes Svelte to about 620 over the base. It needs Joey's approval. Recommended: its own change.
4. **A picked up row can leave the view in React and Vue.** In a 300px window with 20 rows, after 12 presses of ArrowDown the row is out of view in React and Vue and in view in Svelte, on the base too. Upwards it stays in view in all three.

## What was considered

- Fixing each adapter in place: taken. A move has little state: the picked up row, or the dragged one.
- A shared calculation: the rollback is six lines, written three times next to `moveValue`, which Vue and Svelte already carry. React's `startPointerDrag` now ignores other pointers for both of its users.
- A shared helper for the drag: not needed. Vue and Svelte would have to change how they hold a drag to use one.
- A state machine: not needed. No defect came from the order of modes.

## Production JavaScript size in bytes

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| SortableList, React | 5,641 | 5,905 | +264 |
| SortableList, Vue | 5,657 | 5,949 | +292 |
| SortableList, Svelte | 5,739 | 6,039 | +300 |
| ResizablePanels, React | 3,829 | 3,842 | +13 |

Measured with `node scripts/measure-component.mjs`, Node 22.24.0 and Vite 8.4.0. The limit is 300, so SortableList has no room left in Svelte.

## Render counts and frame times

240 pointer moves, one per frame, down 220px and back twice over four rows, then the drop. Medians of five runs in headless Chromium with development builds, on one machine.

| Framework | Order changes | Redraws | DOM mutations | Script, before and after | Frame p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| React (commits) | 1 | 241 | 262 | 557ms, 573ms | 16.7ms |
| Vue (component updates) | 1 | 2,170 | 261 | 16ms, 18ms | 16.7ms |
| Svelte (not reported) | 1 | | 273 | 90ms, 83ms | 16.7ms |

Counts and frame times are the same before and after. Script time differs no more than between runs of the same code (React 507ms to 573ms after the fix). An earlier version of the Vue fix raised its updates to 2,893, because two watchers read the slot again. The final one reads what the list already computed.

## Other gates

- `npm run verify` and `npm run check:comments` pass. No existing test was changed or removed.
- ResizablePanels: its tests pass, and in Chromium a mouse drag, an arrow key, a one finger drag and a second finger gave the same sizes before and after.
- Fresh Vite apps in React, Vue 3 and Svelte 5: `init`, `add sortable-list`, a second `add` that changed nothing, a production build, and one keyboard move and one drag in Chromium.
- No new dependency. Props, events, slots, snippets, DOM attributes, classes and motion are unchanged.

## Reproduce

Run `npm ci` and `npm run build:tokens` first.

```sh
node .claude/skills/verify/playground/examples/sortable-list.mjs
node .claude/skills/verify/playground/examples/sortable-list-scroll.mjs
node .claude/skills/verify/playground/examples/sortable-list-cost.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/sortable-list)
(cd packages/vue && ../../node_modules/.bin/vitest run test/sortable-list)
(cd packages/svelte && ../../node_modules/.bin/vitest run test/sortable-list)
```

For the base, run `git checkout 558b95f -- registry/werewolf/ui registry/werewolf/lib registry/werewolf/vue/ui registry/werewolf/svelte/ui`, then restore with `git checkout HEAD -- registry/werewolf`.

## Not tested

Physical touch devices (touch was driven through Chromium), screen readers, Firefox, Safari, a server-rendered page, rows that scroll during a drag, an agent action during a move, and performance on a slow device or a production build. Native SortableList was not looked at.
