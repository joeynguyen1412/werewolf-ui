# SortableList reordering: evidence

[Roadmap](../plans/2026-12-25-state-machines.md) row C5 · base `558b95f` · `main` merged up to `41a5951`, which adds an Angular SortableList: not part of this row, and its tests against React pass

## Result

The three frameworks reordered alike when nothing interrupted a move. The scenarios found eleven defects, most of them shared, all in a move that was interrupted. Review and a further check added one more, in Vue. Each is fixed in the adapter. The one shared file that changed is `behaviors-pointer.ts`, which the React list and ResizablePanels already used. No new shared file and no state machine.

Joey accepted the three choices made here on 2026-12-25, and the framework difference that remains: see [Joey's answers](#joeys-answers).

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

A second review found that Svelte took focus back to the handle after any key, also with no row picked up, so an app shortcut that moves focus lost it. It now does so only for a picked up row, and a Svelte test covers it.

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

## Joey's answers

All on 2026-12-25 ([#728](https://github.com/joeynguyen1412/werewolf-ui/pull/728)).

### Accepted as built

Neither the spec nor the docs had settled these.

1. **The rows change during a pointer drag: the drag ends.** The row goes back, nothing is asked, and "Move canceled" is announced. Example: you drag Revenue down, a server answer adds a widget, and Revenue snaps back. A delaying app can cause this by storing the previous drop during the next drag.
2. **Escape after the rows changed: only the picked up row goes back**, after the row it followed at the pick up. Rows the app added, removed or sorted stay.
3. **Disabling a list or the picked up row ends the pick up** where it is, announced as a drop. Moves already made stay, as when focus leaves.

### Stays as it is

**A rejected move is still announced as done.** An app that refuses the order hears "Revenue moved to position 2 of 4" while the list shows it first. All three agree.

### Accepted for then, fixed in the follow-up

One follow-up PR, after row C1. None of this was in the first change or its scenarios: see [the follow-up](#follow-up).

1. **Where a row added later appears**, also so on the base.
   - An uncontrolled list with no `defaultValue` that nobody has moved yet: an added first item shows first in Vue, and last in React and Svelte. React keeps the order from the first render.
   - Svelte lists rows in the order they were mounted, not in page order, although its [package notes](../../packages/svelte/README.md) say page order. So a row that `value` does not name appears last wherever it is written. The fix Combobox uses (`orderedParts`) measured about 320 more gzip bytes in a prototype. Joey allows the follow-up to pass the 300 byte limit in Svelte for it.
2. **Escape during a pointer drag does nothing**, in all three. The follow-up makes it cancel the drag, with a line in the spec.
3. **A picked up row can leave the view in React and Vue.** In a 300px window with 20 rows, after 12 presses of ArrowDown the row is out of view in React and Vue and in view in Svelte, on the base too. Upwards it stays in view in all three. The follow-up makes the page follow the row.

## What was considered

- Fixing each adapter in place: taken. A move has little state: the picked up row, or the dragged one.
- A shared calculation: the rollback is six lines, written three times next to `moveValue`, which Vue and Svelte already carry. React's `startPointerDrag` now ignores other pointers for both of its users.
- A shared helper for the drag: not needed. Vue and Svelte would have to change how they hold a drag to use one.
- A state machine: not needed. No defect came from the order of modes.

## Production JavaScript size in bytes

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| SortableList, React | 5,641 | 5,905 | +264 |
| SortableList, Vue | 5,657 | 5,956 | +299 |
| SortableList, Svelte | 5,739 | 6,028 | +289 |
| ResizablePanels, React | 3,829 | 3,842 | +13 |

Measured with `node scripts/measure-component.mjs`, Node 22.24.0 and Vite 8.4.0. The limit is 300, so SortableList has 11 bytes left in Svelte and 1 in Vue.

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

## Follow-up

Base `d7907df`, Node 22.24.0, Vite 8.4.0, Chromium through Playwright. The three open items above and one more Svelte defect, approved by Joey on 2026-12-25.

### Scenarios

The shared list went from 81 to 92. One of the 81 asserted the old behavior, "Escape during a pointer drag leaves the drag running". Joey's decision reverses it, so it is now "Escape during a pointer drag cancels it". The other 80 are unchanged. Six scenarios cover Escape and six cover replaced, added and sorted rows.

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 85 of 92 | 85 of 92 | 92 of 92 | 92 of 92 |
| Vue | 87 of 92 | 87 of 92 | 92 of 92 | 92 of 92 |
| Svelte | 81 of 92 | 81 of 92 | 92 of 92 | 92 of 92 |
| Angular | 78 of 83 | not run | 83 of 83 | not run |

An Angular suite leaves out the 9 scenarios of an app that refuses a change. Each suite also has tests of its own, two of them new: Escape is taken only while a pointer drags, and only the person's own move scrolls.

The Svelte suite now waits one tick after a change before it checks. The list learns that rows moved from the page, through a `MutationObserver`, one microtask after it draws them.

Two Chromium checks:

- `sortable-list-scroll.mjs` now fails when a row moved by keyboard leaves the view, and when an app's order scrolls the page during a pick up. On the base, React and Vue failed the first, going down.
- `sortable-list-escape.mjs` is new: a Dialog around the list, a wrapper of the app that stops `keydown`, and an app shortcut. On the base, Escape during a drag closed the Dialog in all three. All checks pass now.

### What changed

| Item | Cause | Fix |
| --- | --- | --- |
| Svelte: rows replaced in one update did not show | A row leaves in a teardown, which reads the list as it was before the change | `orderedParts`, which Combobox, Command and Tree use, moved to `svelte/lib/ordered-parts.svelte.ts`, so SortableList shares it without installing Combobox |
| Svelte: rows were listed as they mounted | The list kept mount order | The same helper reads page order. Each SortableListItem draws a hidden `<span>` marker inside a hidden `<span>` around them |
| React: a row added first showed last in an untouched uncontrolled list | The first order was stored | Without `defaultValue`, nothing is stored until a move |
| Escape did nothing during a pointer drag | No listener | One capture listener on `window` for as long as the drag runs. It cancels the drag as a pointer cancel does and takes the key, so nothing else hears it |
| React, Vue: a row moved by keyboard left the view | A handle that keeps focus while other rows move does not scroll | `scrollIntoView({ block: "nearest" })` after the person's own move. Angular has the same line, checked only in jsdom |

In Svelte, content other than rows written inside a SortableList is now hidden. React and Vue already left it out.

### Size

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| SortableList, React | 5,905 | 5,990 | +85 |
| SortableList, Vue | 5,956 | 6,029 | +73 |
| SortableList, Svelte | 6,028 | 6,376 | +348 |
| Combobox, Svelte | 7,424 | 7,425 | +1 |
| Tree, Svelte | 9,172 | 9,174 | +2 |

Command, ResizablePanels, and Combobox and Tree in React and Vue did not change. In Svelte the Escape listener is 43 bytes of the 348. The rest is the row order fix, which Joey allows past 300. Angular is not measured by the script.

### Drag cost

`sortable-list-cost.mjs`, base and follow-up in turn, three runs each. Order changes, redraws, DOM mutations and frame times are the same. Script time: React 524 to 612ms before and 551 to 620ms after, Svelte 71 to 85ms before and 82 to 87ms after, Vue 15ms in the one run of each that was recorded.

### Found, not changed

In a React or Svelte Dialog, Escape on a keyboard pick up puts the row back and also closes the Dialog. In a Vue Dialog it stays open. The base does the same. `sortable-list-escape.mjs` prints it. Fixed since: see [Escape in a Dialog](#escape-in-a-dialog).

### Not tested

Angular in a browser. Physical touch devices, screen readers, Firefox, Safari (where a press does not focus a button, which the check covers by removing focus), and performance on a slow device or a production build. A server-rendered Svelte page was rendered once on the server, not hydrated.

## Escape in a Dialog

Base `43dc59b`, Node 22.24.0, Vite 8.4.0, Chromium through Playwright. Approved by Joey on 2026-12-25.

Escape on a row picked up by keyboard now only puts the row back. The next Escape closes the Dialog, Sheet or AlertDialog around the list. Angular had the defect too: no browser had run it.

### Cause and fix

Each adapter adds one capture listener on `window` for as long as a row is picked up, and only for Escape on that row's handle.

| Framework | Cause | Fix | Who no longer hears that Escape |
| --- | --- | --- | --- |
| React | The Dialog listens on `document` in the capture phase, ahead of the handle | `preventDefault`, which the Dialog respects | Nobody. The Dialog's `onEscapeKeyDown` gets it with `defaultPrevented` set |
| Svelte | The Dialog closes on a key already marked as handled | Takes the key and runs the cancel | The Dialog, `onkeydown` on the row or list, and `document` |
| Angular | The same | The same. The listener is added and removed with the pick up, not in an effect | The same |
| Vue | None: its Dialog listens on `window` after the handle and respects `preventDefault` | No change | Nobody |

A first Angular version added the listener in an effect. A real app showed that Angular draws on a later frame, so a quick Escape after a drop was swallowed and one after moves could close the Dialog. The unit suite has a test with nothing drawn between the keys.

### Results

| Check | Base | Now |
| --- | --- | --- |
| `sortable-list-escape.mjs`, React and Svelte | 6 checks failed in each | All pass |
| `sortable-list-escape.mjs`, Vue | All pass | All pass |
| A new Angular 22 app, Dialog, Sheet and AlertDialog (18 checks, run by hand) | 6 failed, the pick ups | 18 pass, also on a prerendered and hydrated build |
| The new unit test that keeps the Dialog open | Fails in React, Svelte and Angular, passes in Vue | Passes in all four |

The 92 scenarios pass as before, and `sortable-list-scroll.mjs` passes. `sortable-list-escape.mjs` no longer prints the Dialog case, it checks it, with a row moved and not, in all three layers.

### Size

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| SortableList, React | 5,990 | 6,042 | +52 |
| SortableList, Vue | 6,029 | 6,029 | 0 |
| SortableList, Svelte | 6,376 | 6,449 | +73 |
| Angular app bundle with SortableList, Dialog, Sheet and AlertDialog | 119,938 | 120,028 | +90 |

The script does not measure Angular, so that row is `gzip -9` of the app's production bundle.

### Not tested

Physical touch devices, screen readers, Firefox, Safari, and an input method.
