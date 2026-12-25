# Combobox query, highlight and selection: evidence

[Roadmap](../plans/2026-12-25-state-machines.md) row C1 · base `d5667c2`

## Result

In ordinary picking the three frameworks behaved alike. The scenarios found defects in input method composition, in a highlight or an open list that outlived what it belonged to, in focus, and in the Svelte and Vue adapters when the app changes the options. Each is fixed in the adapter. In Svelte the fix for replaced options is in `orderedParts`, which Command and Tree already use. No new shared file and no state machine.

What the frameworks agree on and the spec does not settle is left as it was: see [Decisions for Joey](#decisions-for-joey).

## Scenarios

`apps/docs/test/combobox-scenarios.json` has 76 scenarios: typing, highlight, commit, composition, controlled open and value, options that change while the list is open, forms and the app's own `onKeyDown`.

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 64 of 76 | 63 of 76 | 76 of 76 | 76 of 76 |
| Vue | 60 of 76 | 64 of 76 | 76 of 76 | 76 of 76 |
| Svelte | 59 of 76 | 58 of 76 | 76 of 76 | 76 of 76 |
| Angular | 55 of 68 | not run | 68 of 68 | not run |

Angular leaves out eight. Seven hold back the app's answer, and an Angular model keeps what the person picked until the app's value changes. One picks the picked option again, and a model reports only a change.

The first run of the list was recorded before any component changed. The list was then corrected where it was wrong about what a person does (typing into a field that shows the picked text appends to it) or about timing (a popup draws a frame later). The base columns are the corrected list on the base.

Review of the pull request found two defects that the first version of this change added, and each got a scenario: in Svelte, Escape no longer closed the list inside an app wrapper that stops key events, and React did not call back when an app opened a disabled field.

Three things are tested outside the list:

- Safari sends the Enter that ends a composition after `compositionend`. Each framework has its own test; all four fail on the base.
- A Svelte list whose parts all leave as others arrive, for Combobox, Command and Tree, in `packages/svelte/test/part-order.test.ts`.
- `combobox-dialog.mjs` checks Escape in a Combobox inside a Dialog in Chromium, also with a wrapper around the field that stops key events. jsdom cannot show the Dialog defect.

Composition in Chromium is driven through the DevTools protocol, not through a real input method.

## Defects found on the base

R, V, S and A say which framework had it.

| What a person or an app saw | Where | Expected from |
| --- | --- | --- |
| Enter that ended a composition picked the highlighted option. Vietnamese, Japanese and Chinese typists meet this | R V S A | An input method's keys are its own, as in NumberInput, Command and Tokenizer |
| Escape during a composition closed the list and put the old text back. Arrows moved the highlight or opened the list | R V S A | Same |
| `aria-activedescendant` named no element after the highlighted option was removed, or all options were | R V S A | It names the highlighted option |
| An option that turned disabled stayed highlighted | R V S A | Disabled options are skipped |
| A press on a disabled option or a group heading took focus out of the field, so the keyboard stopped working | R V S A | Spec: focus stays in the field |
| A field disabled while open kept its list, and an option could still be picked. `defaultOpen` showed a list on a disabled field | R V S A | Spec: disabled can't be opened |
| The app closed the list and the typed text stayed in the field | R | The field shows the picked option unless the list is open with typed text |
| The app replaced the options, as after a server search, and none showed. Command in Svelte had the same code | S | The app's options are listed |
| The app's `onkeydown` was never called | S | The prop is in the type |
| The app's `(keydown)` ran after the component, so it could not keep a key | A | React, Vue and now Svelte let it |
| Focus moved elsewhere, by a script or an app shortcut, and the list stayed open | S | React and Vue close it |
| Escape in a list inside a Dialog closed the Dialog too | S | Spec: Escape closes the list |
| Escape told an app that refuses to close twice | S | One change, one call |
| Options a parent's render function held in a local variable did not update | V | The app's options are listed |

## Behavior that changes

- A disabled field with an open list now calls `onOpenChange(false)`, also on the first render with `defaultOpen`, and when the app opens a disabled field.
- In Svelte, when a wrapper of the app stops the Escape key, the list closes right after the key and not during it.
- A press anywhere in the list, not only on an enabled option, leaves focus in the field.
- In Vue, every redraw of the Combobox reads its slot again.

## Decisions for Joey

All four frameworks agree on these unless one is named, and the spec is silent. Nothing here is changed.

1. **Typing after a pick appends.** With "Cherry" picked, focusing the field and typing "li" gives "Cherryli" and "No fruit found". Recommendation: select the text when the field takes focus.
2. **Enter with nothing highlighted submits the form.** Type "zz" in an open list and press Enter: the form goes with the old value. Recommendation: keep Enter in the field while the list is open.
3. **A server search leaves nothing highlighted.** The person types "k", the results arrive, and Enter does nothing (or submits the form) until an arrow is pressed. Recommendation: highlight the first match when the highlighted option goes away.
4. **A disabled field with `name` still submits** its value in React, Vue and Svelte. Angular, NumberInput and native controls do not. Recommendation: disable the hidden input.
5. **Accents must be typed.** "da" does not find "Đà Nẵng". Recommendation: ignore accents when filtering, as its own change.
6. **An app that refuses to open** leaves the typed text in the closed field, also after the field is left. Recommendation: keep.

## Found and left for follow-up

- **Svelte SortableList loses its rows.** When an app replaces every row in one update, the list shows none. When one leaves as two arrive, only the unchanged one shows. Same cause as the Svelte defect above: a teardown reads state as it was. Tabs and RadioGroup passed the same probe. Recommendation: fix soon, on its own. Fixed in the [SortableList follow-up](sortable-list-reordering.md#follow-up).
- In this repository, Dialog and Combobox in React use two versions of the popup layer package, so Escape in the list closes the Dialog, on the base too. This affects the docs site. A fresh app installs one version and behaves. Recommendation: dedupe the lockfile.
- An app's `oninput` or `onclick` is still replaced by the component's in Svelte, and an app's `onClick` replaces the component's in React.

No Combobox-like composition defect was seen in Select, Command or Tokenizer: each already checks for composition. They were read, not run.

## What was considered

- Fixing each adapter in place: taken. Each fix is a few lines next to the state it concerns.
- A shared calculation or helper: the composition check is one line, and the highlight is one derived value. Sharing either would add an import per framework and save nothing.
- A state machine: not needed. No defect came from the order of modes.
- `useListNavigation` and `useAgentCombobox` are unchanged. The composition check is in the Combobox.

## Production JavaScript size in bytes

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| Combobox, React | 5,973 | 6,040 | +67 |
| Combobox, Vue | 6,345 | 6,466 | +121 |
| Combobox, Svelte | 7,252 | 7,424 | +172 |
| Command, Svelte | 11,814 | 11,818 | +4 |
| Tree, Svelte | 9,164 | 9,172 | +8 |

Command and Tree in React and Vue are unchanged. Measured with `node scripts/measure-component.mjs combobox command tree`, Node 22.24.0 and Vite 8.4.0. The script does not measure Angular.

## Render counts and time per key

200 options, 22 keys: "Item 1" typed, deleted, then ten presses of ArrowDown. Medians of five runs in headless Chromium with development builds, repeated twice, old and new in turn on one machine.

| Framework | Redraws reported, before and after | Script per key before | Script per key after |
| --- | ---: | ---: | ---: |
| React (commits) | 24, 24 | 9.0 to 9.3ms | 9.1 to 9.7ms |
| Vue (component updates) | 882,149 both | 0.6ms | 0.7ms |
| Svelte (not reported) | | 1.2 to 1.3ms | 1.4 to 1.5ms |

Vue's count comes from its devtools hook and was not looked into; it is the same before and after.

## Other gates

- `npm run verify` and `npm run check:comments` pass. No existing test was removed or loosened.
- Fresh Vite apps in React, Vue 3 and Svelte 5: `init`, `add combobox dialog`, a second `add` that changed nothing, a production build, and in Chromium a pick by keyboard, a press on a disabled option, and Escape inside a Dialog with and without a composition.
- In Chromium, with a 200 option list: the page stays where it is while the app changes the value and options or disables the field, a shortcut that moves focus keeps it, and the list's scrollbar leaves focus in the field.
- No new dependency. Props, events, slots, snippets, DOM attributes, classes and motion are unchanged.

## Reproduce

Run `npm ci` and `npm run build:tokens` first.

```sh
node .claude/skills/verify/playground/examples/combobox.mjs
node .claude/skills/verify/playground/examples/combobox-dialog.mjs
node .claude/skills/verify/playground/examples/combobox-cost.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/combobox)
(cd packages/vue && ../../node_modules/.bin/vitest run test/combobox)
(cd packages/svelte && ../../node_modules/.bin/vitest run test/combobox test/part-order)
(cd packages/angular && npm run compile && ../../node_modules/.bin/vitest run test/combobox)
```

For the base, run `git checkout d5667c2 -- registry/werewolf`, then restore with `git checkout HEAD -- registry/werewolf`.

## Not tested

A real input method, physical touch devices, screen readers, Firefox, Safari, a server-rendered page, an Angular app in a browser (its scenarios ran in the unit suite only), an Angular Combobox inside a Dialog, an agent action while the list is open, and performance on a slow device or a production build. Native Combobox was not looked at.
