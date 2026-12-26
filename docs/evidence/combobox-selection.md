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

All four frameworks agreed on these unless one is named, and the spec was silent. Row C1 changed none of them. Joey answered all six on 2026-12-25, and the [follow-up](#follow-up) carries the answers out.

| Question | Answer |
| --- | --- |
| 1. Typing after a pick appends: with "Cherry" picked, focus and "li" give "Cherryli" | Select the text when the field takes focus |
| 2. Enter with nothing highlighted submits the form | Keep Enter in the field while the list is open |
| 3. A server search leaves nothing highlighted | Highlight the first match when the highlighted option goes away |
| 4. A disabled field with `name` still submits its value in React, Vue and Svelte | Submit nothing |
| 5. "da" does not find "Đà Nẵng" | Ignore accents when filtering |
| 6. An app that refuses to open leaves the typed text in the closed field | Keep it that way |

## Found and left for follow-up

- **Svelte SortableList loses its rows.** When an app replaces every row in one update, the list shows none. When one leaves as two arrive, only the unchanged one shows. Same cause as the Svelte defect above: a teardown reads state as it was. Tabs and RadioGroup passed the same probe. Recommendation: fix soon, on its own. Fixed in the [SortableList follow-up](sortable-list-reordering.md#follow-up).
- In this repository, Dialog and Combobox in React use two versions of the popup layer package, so Escape in the list closes the Dialog, on the base too. This affects the docs site. A fresh app installs one version and behaves. Recommendation: dedupe the lockfile. Fixed in the [follow-up](#follow-up).
- An app's `oninput` or `onclick` is still replaced by the component's in Svelte, and an app's `onClick` replaces the component's in React. Fixed in [Leftovers](#leftovers).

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

## Follow-up

Base `1b08407`. Joey's answers 1 to 5 above, and one version of the React popup layer package.

### What changed

- **Focus selects the text**, by Tab, pointer, label, `autofocus` or the app's `focus()`. A press in a field that has focus places the caret, and a drag over the text keeps its selection. A field whose list is open with typed text is left as it is.
- **Enter stays in the field while the list is open.** With the list closed it goes to the form, as before. Composition keys are untouched.
- **The first match is highlighted when the highlighted option goes away**: removed, filtered out or disabled, also when results arrive after an empty list. The list then shows its top. An option that is still there keeps its highlight. A list the app opens, with nothing typed and nothing highlighted before, still highlights nothing.
- **A disabled field submits nothing.**
- **Filtering ignores letter case and Latin accents**, and reads "đ" as "d". Marks of other scripts still count. The text shown and the values submitted are as written.
- **One popup layer package.** `@radix-ui/react-dialog` 1.1.23 to 1.2.0, `@radix-ui/react-select` 2.3.7 to 2.3.8 and `@radix-ui/react-alert-dialog` 1.1.23 to 1.1.24, inside the ranges already declared. Only the lockfile changed. No package was added, and `dismissable-layer`, `focus-scope`, `popper`, `portal`, `arrow`, `use-size` and `visually-hidden` now have one version each.

All of it is in the four adapters. No shared file and no state machine.

### Scenarios

The list has 92 scenarios: 16 are new, and `keys` and `selected` are new steps.

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 75 of 92 | 76 of 92 | 92 of 92 | 92 of 92 |
| Vue | 75 of 92 | 76 of 92 | 92 of 92 | 92 of 92 |
| Svelte | 75 of 92 | 76 of 92 | 92 of 92 | 92 of 92 |
| Angular | 67 of 84 | not run | 84 of 84 | not run |

Chromium passes one more on the base because it selects the text on Tab by itself.

Five scenarios asserted a behavior that Joey's answers reverse, and only these changed:

| Before | Now | Answer |
| --- | --- | ---: |
| Enter with no match is left to the form | Enter with no match stays in the field | 2 |
| removing the highlighted option leaves nothing highlighted | removing the highlighted option highlights the first match | 3 |
| a highlighted option that turns disabled is no longer highlighted | a highlighted option that turns disabled passes the highlight to the first match | 3 |
| options replaced by a search leave nothing dangling | options replaced by a search highlight the first match | 3 |
| removing the picked option empties the field (it expected no highlight) | same name, expects the first option highlighted | 3 |

`combobox-focus.mjs` checks in Chromium what jsdom cannot: the caret after a second press, a drag over the text, a label, a composition right after focus, the app's `focus()` without scrolling or opening, focus the app moves away in its own handler, and a long list whose highlight moves. On the base, six of its nine checks fail in each framework.

### Found while doing it

- After the first `select()`, the unfocused field kept that selection, and Chromium took a press inside it as dragging the text. The press now clears the old selection.
- Chromium's `select()` takes focus, so it is skipped when the app has moved focus away.
- Vue draws the list from the popup's components, so `onUpdated` on the Combobox did not see the highlight move. A watcher does.
- Angular held the highlighted item as an object, so an option that moved under a heading lost the highlight. It holds the value now, as the others do.

### Popup layers

A Combobox inside a Dialog: `combobox-dialog.mjs` now runs React too. On the base lockfile its first Escape closed the Dialog. A wrapper of the app that stops key events cannot keep the second Escape from the React Dialog, which listens on the document; in Vue and Svelte it can.

Dialog, AlertDialog, Sheet, DropdownMenu, ContextMenu, Popover, Select, Tooltip and Toast were opened and closed in Chromium on both lockfiles, alone and inside a Dialog and a Sheet. Alone, and for Dialog, AlertDialog and Sheet themselves, focus and layers are the same before and after. Inside a Dialog or a Sheet:

- Escape on a Popover, Tooltip or Toast closed the container too. It now closes only its own layer, and a Popover takes focus when it opens.
- Escape on a DropdownMenu or ContextMenu closes the container too and leaves the page unclickable, on both lockfiles. These two do not use the package. Not changed then. Fixed since: see [Menus in a Dialog](#menus-in-a-dialog).

### Left open

- A DropdownMenu or ContextMenu inside a Dialog or Sheet, in React: fixed since, see [Menus in a Dialog](#menus-in-a-dialog).
- A list opened before it had any option, typing after a pick by keyboard, and accents in Command, PhoneInput and EmojiPicker: fixed since, see [Leftovers](#leftovers).
- The native Combobox still needs accents typed. Letters such as "ø" and "ł" are not accents and still have to be typed.
- What [Leftovers](#leftovers) found and left.

### Production JavaScript size in bytes

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| Combobox, React | 6,040 | 6,319 | +279 |
| Combobox, Vue | 6,466 | 6,752 | +286 |
| Combobox, Svelte | 7,425 | 7,724 | +299 |

The limit is 300. No shared code changed. Measured with `node scripts/measure-component.mjs combobox`, Node 22.24.0 and Vite 8.4.0. The script does not measure Angular.

### Render counts and time per key

Same run as above, old and new in turn on one machine, twice.

| Framework | Redraws reported, before and after | Script per key before | Script per key after |
| --- | ---: | ---: | ---: |
| React (commits) | 24, 24 | 12.7ms | 10.4 to 11.4ms |
| Vue (component updates) | 882,149 both | 0.7 to 0.8ms | 0.7ms |
| Svelte (not reported) | | 1.3 to 1.4ms | 1.4 to 1.6ms |

### Other gates

- Fresh Vite apps in React, Vue 3 and Svelte 5: `init`, `add combobox dialog`, a second `add` that changed nothing, a production build, and in Chromium a pick without accents, Enter in an open and a closed list, a disabled field left out of the form, `autofocus`, and Escape inside a Dialog.
- No new dependency. Props, events, slots, snippets, classes and motion are unchanged. The one new attribute is `disabled` on the hidden input.

### Not tested

A real input method, physical touch devices (also long press on the field), screen readers, Firefox, Safari, returning to a window that lost focus, a shadow root, a server-rendered page, an Angular app in a browser, an Angular Combobox inside a Dialog, and an agent action while the list is open. Native Combobox was not looked at.

## Menus in a Dialog

Base `d89d858`, Node 22.24.0, Vite 8.4.0, Chromium through Playwright. Approved by Joey on 2026-12-25.

In React, the first Escape now closes only the DropdownMenu or ContextMenu inside a Dialog, Sheet or AlertDialog and gives focus back to its trigger. The next one closes the layer. The page is no longer left unclickable.

### Cause and fix

Both fixes are in `dropdown-menu.tsx`, which ContextMenu is built on.

| Half | Cause | Fix |
| --- | --- | --- |
| Escape closes the Dialog | The Dialog listens on `document` in the capture phase, ahead of the menu's own listener | While a Dialog is open, the menu takes Escape on `window` in the capture phase and marks it handled. A Dialog that opened after the menu, and an open Tooltip, keep their turn |
| `<body>` keeps `pointer-events: none` | The menu saved the Dialog's `none` and wrote it back after the Dialog had gone. A Dialog opened over a menu did the same with the menu's `none` | The menu never writes back a `none`. After a menu releases the page under a Dialog, it clears a `none` that is still there once the Dialog is gone |

With no Dialog open, Escape reaches the menu as before. With one open, the app's own `onKeyDown` in the menu gets the Escape with `defaultPrevented` set, so `onEscapeKeyDown` is the way to keep the menu open, and it keeps the Dialog open too. `document` still hears the key.

Vue, Svelte and Angular did not have the defect and are not changed.

### Results

`menu-dialog.mjs` runs DropdownMenu, a submenu and ContextMenu on the page and in a Dialog, Sheet and AlertDialog, modal and not, with Escape, a press outside, items, and the app closing, unmounting or opening layers.

| Run | Base | Now |
| --- | --- | --- |
| React | 60 of 100 checks pass | 100 pass |
| Vue | All pass | All pass |
| Svelte | All pass | All pass |
| A new Angular 22 app, production build, same steps, run by hand | Not changed | 100 pass |

In one earlier Svelte run on the base, one check on the plain page failed and a second run stopped responding. Neither happened again in later runs, and Svelte was not looked at further.

12 unit tests are in `dropdown-menu-layers.test.tsx`: 10 fail without the fix, and the other two guard what already worked. `sortable-list-escape.mjs` and `combobox-dialog.mjs` pass.

### Unchanged, and found on the way

- A press outside a modal menu in a React Dialog or Sheet closes the menu and the layer, also a press inside the layer. An AlertDialog stays. In Vue, Svelte and Angular the Dialog stays. Fixed since: see [Layers around a list or a menu](#layers-around-a-list-or-a-menu).
- A menu with `modal={false}` in a React Dialog does not get focus: the Dialog takes it back, so the arrow keys do not reach the items. Escape now closes the menu all the same. Fixed since, in the same section.
- PhoneInput in a React Dialog: one Escape closes its country list and the Dialog. The page stays clickable. Not changed then; Escape is fixed since, see [Leftovers](#leftovers).

### Size

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| DropdownMenu, React | 10,675 | 10,954 | +279 |
| ContextMenu, React | 11,744 | 12,026 | +282 |

The limit is 300. Vue and Svelte are the same size. Measured with `node scripts/measure-component.mjs`. The script does not measure Angular.

### Not tested

Physical touch devices and long press on a ContextMenu in a layer, screen readers, Firefox, Safari, right to left in a layer, a server-rendered page, and a Select or other layer without the dialog role opened by the app over an open menu.

## Leftovers

Base `d0417e4`, Node 22.24.0, Vite 8.4.0, Chromium through Playwright.

### What changed

| | What a person or an app sees now | React | Vue | Svelte | Angular |
| --- | --- | --- | --- | --- | --- |
| 1 | A pick with Enter selects the picked text, so the next character replaces it. It stays selected if the app changes it, until the next key, press or input | changed | changed | changed | changed |
| 2 | A list a person opened before it had any option highlights the first enabled match when options arrive. A list the app opens still highlights nothing | changed | changed | changed | changed |
| 3 | The app's click and input handlers on the field run next to the component's, once each | `onClick` | no defect | `onclick`, `oninput` | no defect |
| 4 | Search in Command, PhoneInput and EmojiPicker ignores letter case and Latin accents and reads "đ" as "d" | changed | changed | changed | changed |
| 5 | PhoneInput in a Dialog, Sheet or AlertDialog: the first Escape closes the country list and focuses its trigger, the next closes the layer | changed | no defect | no defect | no defect |

- A pick with the pointer leaves the caret where it was, as before. Arrows, Backspace, Tab, Escape, a composition and a click to place the caret work as with any selected text.
- Command keeps lowercasing by the page's language before it folds, as it did. PhoneInput and EmojiPicker lowercase as before. Command matches in its own code, keeps the order the options are written in and has no `filter` prop. The text shown and the values are as written.
- PhoneInput in React takes Escape on `window` in the capture phase, only while its list is open inside a layer. It leaves the key to a Dialog opened over the list, to a handler that took it first, and to an input method. An app's `window` capture listener added after the list opened gets the key with `defaultPrevented` set, and so does the layer's `onEscapeKeyDown`.
- The fold is one line in each file, so no shared file and no new registry dependency.

### Results

`combobox-scenarios.json` has 103 scenarios, 11 of them new. The new ones were run before any component changed.

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 95 of 103 | 95 of 103 | 103 of 103 | 103 of 103 |
| Vue | 96 of 103 | 96 of 103 | 103 of 103 | 103 of 103 |
| Svelte | 95 of 103 | 95 of 103 | 103 of 103 | 103 of 103 |
| Angular | 88 of 94 | not run | 94 of 94 | not run |

| Check | Base | Now |
| --- | --- | --- |
| `search-folding.test`, three components in each of four frameworks | 0 of 12 | 12 of 12 |
| `phone-input-layers.test`, React | 2 of 6 | 6 of 6 |
| `phone-input-layers.test`, Angular (not changed) | 3 of 3 | 3 of 3 |
| `phone-input-dialog.mjs`, React | 0 of 9 | 9 of 9 |
| `phone-input-dialog.mjs`, Vue and Svelte | 15 of 15 | 15 of 15 |
| `combobox-focus.mjs`, each framework | 12 of 17 | 17 of 17 |
| `combobox-dialog.mjs`, `menu-dialog.mjs`, `sortable-list-escape.mjs` | not run | pass |

A fresh Vite React app: `init`, `add combobox command phone-input emoji-picker dialog`, a second `add` that changed nothing, a production build, and in Chromium the two Escapes of PhoneInput in a Dialog, the app's `onClick`, typing after a pick and a search without accents. No component's file list changed, so no Vue or Svelte app was made.

### Found and left

- **PhoneInput's country list cannot be used inside a React Dialog**, on the base too: it is drawn outside the Dialog, so the search field never gets focus, typing filters nothing and a press on a country does nothing. Vue and Svelte draw it inside the Dialog and work. Seen in Chromium. Only Escape was fixed here. Fixed since: see [Layers around a list or a menu](#layers-around-a-list-or-a-menu).
- A Svelte Dialog closes on an Escape that an app's earlier handler already took, with no list in it. React and Vue stay open. `phone-input-dialog.mjs` leaves that case out for Svelte. Fixed since, in the same section, also in Angular.
- A pick with the pointer also keeps focus, and typing then adds to the picked text.
- Filtering takes the breve and the diaeresis off Cyrillic "й" and "ё" too, and Greek accents, in Combobox since #739 and now in the other three: those marks share Unicode's range with the Latin ones. Fixed since, in the same section.
- Outside a layer, PhoneInput's list closes on an Escape that ends a composition. Read, not run. Fixed since, in the same section.

### Size

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| Combobox, React | 6,319 | 6,421 | +102 |
| Combobox, Vue | 6,752 | 6,848 | +96 |
| Combobox, Svelte | 7,724 | 7,821 | +97 |
| Command, React | 10,217 | 10,272 | +55 |
| Command, Vue | 10,055 | 10,111 | +56 |
| Command, Svelte | 11,818 | 11,880 | +62 |
| PhoneInput, React | 76,787 | 76,987 | +200 |
| PhoneInput, Vue | 76,564 | 76,614 | +50 |
| PhoneInput, Svelte | 76,903 | 76,957 | +54 |
| EmojiPicker, React | 14,278 | 14,290 | +12 |
| EmojiPicker, Vue | 15,755 | 15,766 | +11 |
| EmojiPicker, Svelte | 15,782 | 15,794 | +12 |

The limit is 300. Measured with `node scripts/measure-component.mjs combobox command phone-input emoji-picker`. The script does not measure Angular.

### Reproduce

```sh
node .claude/skills/verify/playground/examples/combobox.mjs react        # or vue, svelte, or nothing for all three
node .claude/skills/verify/playground/examples/combobox-focus.mjs vue
node .claude/skills/verify/playground/examples/phone-input-dialog.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/combobox test/search-folding test/phone-input)
(cd packages/angular && npm run compile && ../../node_modules/.bin/vitest run test/combobox test/search-folding test/phone-input)
```

### Not tested

A real input method, physical touch devices (also the selection after "Enter" on a soft keyboard), screen readers, Firefox, Safari, a Turkish page, a server-rendered page, and an Angular app in a browser.

## Layers around a list or a menu

Base `d732fd8`, Node 22.24.0, Vite 8.4.0, Chromium through Playwright.

### What changed

| | What a person or an app sees now | React | Vue | Svelte | Angular |
| --- | --- | --- | --- | --- | --- |
| 1 | PhoneInput's country list works in a Dialog, Sheet and AlertDialog: search, filter, press, Enter, Tab | changed | no defect | no defect | no defect |
| 2 | A press outside a modal DropdownMenu or ContextMenu, in the layer or on its scrim, closes only the menu and gives focus back to the trigger | changed | no defect | no defect | no defect |
| 3 | A menu with `modal={false}` in a layer takes focus, and the arrow keys reach its items | changed | no defect | no defect | no defect |
| 4 | A Dialog, Sheet or AlertDialog stays open on an Escape that an earlier handler of the app took with `preventDefault()` | no defect | no defect | changed | changed |
| 5 | PhoneInput outside a layer keeps its list on an Escape that ends a composition | changed | changed | changed | changed, only for Safari's `keyCode` 229 |
| 6 | Filtering removes marks only after a Latin letter, so "й", "ё" and Greek accents count | changed | changed | changed | changed |

- **1.** The list is drawn inside the layer, so the layer lets it take focus and presses, as a manual popover in the browser's top layer, so the layer's edges do not clip it. It is placed and looks as it does on the page. A browser without popovers draws it on the page, as before. Outside a layer nothing changes.
- **2.** The menu takes the press on `window` in the capture phase, stops it and prevents its default, only while it is modal and a Dialog is on the page. Other `pointerdown` listeners on the document and the page do not hear that press. `onPointerDownOutside` and `onInteractOutside` hear it, and preventing them keeps the menu open.
- **3.** The focus events of the menu stop at `<body>`, before the Dialog's listeners on the document. Document listeners of the app do not hear them either. Tab from the menu goes on from its trigger.
- **4.** In Svelte, `onEscapeKeydown` of the app is still called, with `defaultPrevented` set. In Angular no layer acts on a taken Escape any more, so `(escape)` outputs are not emitted for it either: the change is in `lib/overlay.ts`, which every overlay uses. A handler on an element inside the layer is earlier than the layer in Svelte, and later in Angular and React, which listen in the capture phase.
- **6.** PhoneInput's country names are built in and all Latin, so no search there can show a difference. Its line changed with the others so the code and comment agree.

### Results

| Check | Base | Now |
| --- | --- | --- |
| `phone-input-dialog.mjs`, React | 9 of 15 | 15 of 15 |
| `phone-input-dialog.mjs`, Vue and Svelte | 27 of 27 | 30 of 30, with Svelte's three "app handles Escape" checks added |
| `menu-dialog.mjs`, React | 113 of 130 | 130 of 130 |
| `menu-dialog.mjs`, Svelte | 130 of 130 | 130 of 130 |
| `menu-dialog.mjs`, Vue | 127 of 130 | 127 of 130 |
| `phone-input-layers.test`, React, the new tests | 0 of 4 | 4 of 4, and the one that keeps the list on the page |
| `dropdown-menu-layers.test`, React | 15 of 25 | 25 of 25 |
| `escape-taken.test`, React and Vue | 3 of 3 each | 3 of 3 each |
| `escape-taken.test`, Svelte | 0 of 6 | 6 of 6 |
| `escape-taken.test`, Angular | 0 of 3 | 3 of 3 |
| Composing Escape outside a layer, one test in each framework | 0 of 4 | 4 of 4 |
| `search-folding.test` and `combobox-scenarios`, each framework | 3 fail | pass |
| `combobox.mjs`, React, Vue and Svelte | | 104 of 104 each |
| `combobox-focus.mjs`, `combobox-dialog.mjs`, `sortable-list-escape.mjs` | | pass |

Vue's three failures are Tab leaving the layer from a non-modal DropdownMenu, on the base and now. See below. The script leaves that step out for Vue, so it now runs 127 checks there and all pass.

Unit suites: docs 9,352 passed and 85 skipped, Vue 1,331, Svelte 1,346, Angular 1,346. `npm run verify` and `npm run check:comments` pass. No existing test or scenario was removed or loosened, and none asserted a behavior reversed here.

By hand in Chromium, PhoneInput in a React Dialog, at desktop width with a mouse and at phone width with emulated touch, dark and light: open, search, pick, type, Shift+Tab, pick by keyboard, Escape twice. A fresh Vite React app, which resolved `@radix-ui/react-dialog` 1.3: `init`, `add`, a second `add` that changed nothing, a production build, and in Chromium a search and pick in a Dialog, a press outside a modal menu, and arrows and Tab in a non-modal one.

### Size

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| DropdownMenu, React | 10,954 | 11,128 | +174 |
| ContextMenu, React | 12,026 | 12,208 | +182 |
| PhoneInput, React | 76,987 | 77,112 | +125 |
| PhoneInput, Vue | 76,614 | 76,653 | +39 |
| PhoneInput, Svelte | 76,957 | 76,993 | +36 |
| Dialog, Svelte | 7,066 | 7,202 | +136 |
| Sheet, Svelte | 9,500 | 9,610 | +110 |
| AlertDialog, Svelte | 6,484 | 6,591 | +107 |
| Command, Svelte | 11,880 | 12,003 | +123 |
| Combobox, React, Vue and Svelte | | | +14 to +17 |
| Command and EmojiPicker, React and Vue; EmojiPicker, Svelte | | | +16 to +20 |

The limit is 300. Dialog, Sheet, AlertDialog and Popover in React and Vue are unchanged. Measured with `node scripts/measure-component.mjs`. The script does not measure Angular.

### Found and left

- **The country list of PhoneInput is clipped in Vue and Svelte** by a short Dialog, Sheet or AlertDialog: only the top of the search field shows. Search and picks work, and a press scrolls the layer to the option. The React fix, a manual popover, would fit both. Fixed since: see [The list in Vue and Svelte, a tap behind a menu, and Tab](#the-list-in-vue-and-svelte-a-tap-behind-a-menu-and-tab).
- **Vue: Tab from a non-modal DropdownMenu in a layer takes focus out of the layer.** Fixed since, in the same section.
- A tap on a button behind a modal menu closes the menu and also presses the button, in React, on the page and in a layer, on the base too. A mouse press does not. Seen with emulated touch. Fixed since, in the same section.
- A press on the scrim with a non-modal menu open closes the menu and the layer, as before.
- The native EmojiPicker search still drops the marks of every script.

### Not tested

A real input method, physical touch devices and long press on a ContextMenu in a layer, screen readers, Firefox, Safari (also a browser without popovers), right to left, a server-rendered page, an Angular app in a browser, PhoneInput or a menu in a Popover, and a Toast that appears over an open menu in a Dialog.

## The list in Vue and Svelte, a tap behind a menu, and Tab

Base `ac6473a`, Node 22.24.0, Vite 8.4.0, Chromium through Playwright, touch emulated. The look change in item 1 was approved by Joey on 2026-12-26.

### What changed

| | What a person sees now | React | Vue | Svelte | Angular |
| --- | --- | --- | --- | --- | --- |
| 1 | PhoneInput's country list is whole in a short Dialog, Sheet or AlertDialog | no defect | changed | changed | no defect |
| 2 | A tap or a long press behind a modal DropdownMenu or ContextMenu closes only the menu | changed | no defect | **not changed**, see below | not run |
| 3 | Tab out of a non-modal DropdownMenu in a layer goes on from its trigger | no defect | changed | no defect | not run |

- **1.** As React since #746: the list stays inside the layer, as a manual popover in the browser's top layer. A browser without popovers draws it as before. Outside a layer nothing changes. Angular draws the list at the end of the page, so nothing clips it.
- **2.** The menu closed as the finger landed, which lifted the block on the page before the browser placed the tap's click. A modal menu now closes at that click. A swipe or a long press may bring none, so it also closes when the browser cancels the pointer, or 400ms after the finger lifts. A mouse, a pen and a non-modal menu close at the press, as before. `onPointerDownOutside` and `onInteractOutside` are still called at the press.
- **3.** As React: the trigger takes focus, the menu closes, and the browser's Tab goes on from there. Outside a layer nothing changes.

![Vue, before and after](2026-12-26-phone-list/vue.png)

![Svelte, before and after](2026-12-26-phone-list/svelte.png)

### Results

| Check | Base | Now |
| --- | --- | --- |
| `phone-input-dialog.mjs`, search and pick with nothing clipped, Vue and Svelte | 2 of 6 each | 6 of 6 each |
| `phone-input-dialog.mjs`, all checks, React, Vue and Svelte | | 21 of 21 each |
| `phone-input-layers.test`, Vue and Svelte, new | 1 of 4 each | 4 of 4 each |
| `menu-dialog.mjs`, tap and long press behind the menu, React | 0 of 16 | 16 of 16 |
| `menu-dialog.mjs`, Tab out of a DropdownMenu in a layer, Vue | 0 of 3 | 3 of 3 |
| `dropdown-menu-touch.test`, React, new | 3 of 5 | 5 of 5 |
| `dropdown-menu-layers.test`, Vue, new | 0 of 1 | 1 of 1 |

The list in a layer is compared with the list on the page, at desktop and phone width: every computed style but position and `max-height`, the size (288 by 286, on a phone 288 by 290) and the offset from the field are equal. `max-height` is the room left under the field, so it follows where the field is. A new Angular 22 app, production build, gave the same size and offset in all three layers, nothing clipped.

`combobox-dialog.mjs` and `sortable-list-escape.mjs` pass. `menu-dialog.mjs` passes whole: React 180 of 180, Vue 180 of 180, Svelte 162 of 162 (it has no tap, long press or swipe check in a layer). Unit suites: docs 9,381 passed and 85 skipped, Vue 1,336, Svelte 1,350, Angular 1,346. `npm run verify` and `npm run check:comments` pass. No existing test or scenario was removed or loosened.

Fresh Vite Vue and Svelte apps: `init`, `add phone-input dialog dropdown-menu`, a second `add` that changed nothing, a production build, and in Chromium the list in a Dialog with nothing clipped, a search and a pick, and in Vue Tab out of a non-modal menu.

### Size

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| PhoneInput, Vue | 76,653 | 76,757 | +104 |
| PhoneInput, Svelte | 76,993 | 77,103 | +110 |
| DropdownMenu, React | 11,128 | 11,243 | +115 |
| ContextMenu, React | 12,208 | 12,319 | +111 |
| DropdownMenu, Vue | 5,850 | 5,993 | +143 |
| ContextMenu, Vue | 7,493 | 7,602 | +109 |

The limit is 300. Measured with `node scripts/measure-component.mjs dropdown-menu context-menu phone-input`.

### Found and left

- **Svelte has the same tap defect, in a layer only:** a tap or long press on a control behind a modal DropdownMenu or ContextMenu in a Dialog, Sheet or AlertDialog presses it. `menu-dialog.mjs` holds Svelte to this on the page only. Fixed since: see [The list's place, and a tap behind a Svelte menu](#the-lists-place-and-a-tap-behind-a-svelte-menu).
- In Vue and Svelte a swipe outside a modal menu leaves the menu open.
- React's Select: a long press behind the open list presses the control there. A tap does not. Its closing is in the popup package, not in the menu's code.
- React's modal Popover, on the page: a tap on its own trigger leaves it open.
- In Vue and Svelte the country list sits 7px left of the field, on the page too. React's lines up with it. Fixed since: see [The list's place, and a tap behind a Svelte menu](#the-lists-place-and-a-tap-behind-a-svelte-menu).

### Not tested

Physical touch devices and a real long press (the emulated one ends in a click), screen readers, Firefox, Safari (also a browser without popovers), right to left, a server-rendered page, a menu in an Angular app, and PhoneInput or a menu in a Popover.

## The list's place, and a tap behind a Svelte menu

Base `dbbf964`, Node 22, Chromium through Playwright, touch emulated. The look change in item 1 was approved by Joey on 2026-12-26.

| | What a person sees now | React | Vue | Svelte | Angular |
| --- | --- | --- | --- | --- | --- |
| 1 | PhoneInput's country list lines up with its field | no defect | changed | changed | no defect |
| 2 | A tap or a long press behind a modal menu in a Dialog, Sheet or AlertDialog closes only the menu | no defect | no defect | changed | no defect |

- **1.** The list is placed while it still scales in from 0.95. Vue and Svelte find the origin of the containing block from the drawn box, so they read the scale as an offset: 288px x 0.05 / 2 = 7.2px to the left, and 17 to 18px of gap where the list opens over the field instead of 4. With reduced motion there was no offset. A later scroll or resize then moved the list into place. The origin is now read from the centre of the list and the edge it grows from, which the scale does not move. The correction itself stays: without it the list is 385 to 465px off in a layer in a browser without `showPopover`.
- **2.** The Dialog under a Svelte menu keeps `pointer-events: auto`, so the tap's click reached it. There the menu now takes a finger's press at `window` before anything behind it hears it, and closes at its click, or at the `contextmenu` of a long press. A swipe leaves the menu open, as before. The page, a non-modal menu, the menu's own trigger, a mouse and a pen are left to the primitive. Each press has listeners of its own, so the timer that ends one press cannot unguard the next.

![Vue, before and after](2026-12-26-phone-list-offset/vue.png)

![Svelte, before and after](2026-12-26-phone-list-offset/svelte.png)

### Results

| Check | Base | Now |
| --- | --- | --- |
| `phone-input-dialog.mjs`, all checks, Vue | 21 of 41 | 41 of 41 |
| `phone-input-dialog.mjs`, all checks, React and Svelte | | 41 of 41 each |
| `phone-input-placement.test`, Vue and Svelte, new | 0 of 2 each | 2 of 2 each |
| `menu-dialog.mjs`, behind the menu, Svelte | | 24 of 24 |
| `menu-dialog.mjs`, tap and long press behind the menu in a layer, Svelte | 0 of 12 | 12 of 12 |
| `menu-dialog.mjs` whole, React and Vue | | 180 of 180 each |
| `menu-dialog.mjs` whole, Svelte, with 6 new checks | | 186 of 186 |
| `menu-dialog.mjs`, a tap behind a menu with the app's own id, Svelte, new | | 3 of 3 |
| `menu-dialog.mjs`, a second tap behind a menu the app keeps open, Svelte, new | | 3 of 3 |

A new Angular 22 app, development server, in a Dialog and on the page: a tap and a 900ms press behind the menu closed it and pressed nothing.

`combobox-dialog.mjs` and `sortable-list-escape.mjs` pass. No existing test or check was removed or loosened, and the exception for Svelte in a layer is gone from `menu-dialog.mjs`.

### Size

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| PhoneInput, Vue | 76,757 | 76,789 | +32 |
| PhoneInput, Svelte | 77,103 | 77,139 | +36 |
| DropdownMenu, Svelte | 6,617 | 6,917 | +300 |
| ContextMenu, Svelte | 8,242 | 8,517 | +275 |

The limit is 300.

### Found and left

- **Svelte: a mouse or a pen click on a control behind a modal DropdownMenu or ContextMenu in a Dialog presses it** and closes the menu. React and Vue do not. It did so on the base, and was left as it was: this change is for a finger. Fixed since: see [A mouse or a pen behind a Svelte menu](#a-mouse-or-a-pen-behind-a-svelte-menu).
- In Svelte on a browser that fires no `contextmenu` for a long press, the menu stays open after one. Nothing behind it is pressed.

### Not tested

Physical touch devices and a real long press, iOS Safari, screen readers, Firefox, a server-rendered page, PhoneInput or a menu in a Popover, and a long press behind a Svelte menu on the area of another ContextMenu.

## A mouse or a pen behind a Svelte menu

Base `7ba4e52`, Node 22, Chromium through Playwright, mouse and pen events sent over the DevTools protocol.

In a Svelte Dialog, Sheet or AlertDialog, with a modal DropdownMenu or ContextMenu open:

| Gesture | Base | Now | React | Vue |
| --- | --- | --- | --- | --- |
| Left press behind the menu | closes and presses the control | closes only the menu, at the press | as Svelte now | as Svelte now |
| Right or middle press behind the menu or on the overlay | menu stays open, control gets the press | closes at the press | closes | closes |
| Right click on a ContextMenu area while a menu is open | the menu moves, or a DropdownMenu stays open beside the context menu | `onOpenChange(false)`, then `true` | same | closes and reopens, and a ContextMenu leaves focus on the page |
| Focus after a left press | the control behind, or the page for the overlay | the trigger or the area | same | same |
| Focus after a right press on a DropdownMenu | the menu stays open | the page | same | same |
| Drag from behind the menu | starts on the control | no selection, no drag | same | same |

The rule for a finger now covers every pointer: the menu takes the press at `window` before anything behind it hears it. Only the moment it closes differs. A mouse or a pen closes it at the press, as React and Vue do, so the `contextmenu` of a right press reaches what is under it, as in React. A finger closes it at the click, as before. `onInteractOutside` gets the `pointerdown`, with its button, once. The listeners of one press now also go with the next press, so a right press, which brings no click, eats no later click.

A non-modal menu and the menu's own trigger are still the primitive's, and so are a left press and a finger on the page. The page and a non-modal menu changed since: see [Non-modal menus and focus on the page](#non-modal-menus-and-focus-on-the-page).

### On the page, and Vue

Two defects found by the work above, fixed in the same change.

| What a person saw | Cause | Fix |
| --- | --- | --- |
| Svelte, page: a right or middle press outside a modal menu left it open | the primitive ignores every button but the left one | the menu takes those presses on the page too |
| Svelte and Vue, page: a right click on the area of an open menu did not open it again (Vue closed it, Svelte left it where it was) | the body still refused pointers when the `contextmenu` came | a right press unlocks the body at once, as React does |
| Vue, in a layer: that right click left focus on the page | the menu reopened on the element that was leaving, which nothing focuses | each opening has a menu of its own, in Vue and in Svelte |

### Results

| Check | Base | Now |
| --- | --- | --- |
| `dropdown-menu-layers.test`, Svelte | 24 of the cases for a layer fail | all pass |
| The same, the cases for the page, against the first commit | 4 fail | all pass |
| `dropdown-menu-layers.test`, Vue, right press on the page, new | fails | passes |
| `menu-dialog.mjs`, Svelte and Vue, against the first commit | 306 of 318, 296 of 306 | all pass |
| `menu-dialog.mjs` whole, Svelte, before the cases for the page | 187 of 306 | 318 of 318 with them |
| `menu-dialog.mjs` whole, React and Vue | | 306 of 306 each |
| Unit tests, Svelte and Vue | | 1,414 and 1,340 |

By hand against React: a double click, right to left, a button held 2s, Control with a click, a tap after a mouse click, two right clicks on the area, Enter and a click at once after a right press.

Tests changed: "a mouse or pen press is left to the primitive" described the old behavior and is replaced by the cases for a mouse and a pen. The tests for a non-modal menu, the page, a later Dialog and the menu's own trigger now run for a mouse as well as a finger. On the page only a left press is still left to the primitive.

### Size

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| DropdownMenu, Svelte | 6,917 | 7,081 | +164 |
| ContextMenu, Svelte | 8,517 | 8,717 | +200 |
| DropdownMenu, Vue | 5,993 | 6,065 | +72 |
| ContextMenu, Vue | 7,602 | 7,816 | +214 |

The limit is 300.

### Non-modal menus and focus on the page

Base `8d4deae` (main after the change above). Compared over 48 cases in each framework: the page and a Dialog, modal and non-modal, DropdownMenu and ContextMenu, a left, middle and right press, a press on empty space and a tap. All three agree on open menus, focus, what was clicked and what the app heard.

The owner chose on 2026-12-26 where focus goes after a mouse press outside a modal menu on the page: back to the trigger or area, as Vue and Svelte did, so React changed. A keyboard or screen reader user goes on from where the menu was, not from the top of the page. A right press outside a DropdownMenu still leaves focus on the page.

| What differed | Fix |
| --- | --- |
| React, page: a mouse or pen press outside a modal menu left focus on the page | the press brings no `mousedown`, which moved focus after it had gone back |
| Svelte, page: a left press or a tap outside a DropdownMenu left focus on the page | the menu takes every press on the page, as in a layer |
| Svelte: a right or middle press left a non-modal menu open | the menu closes itself for those buttons and lets the press through |
| Vue and Svelte: a non-modal ContextMenu took focus back from the control that was pressed | no focus return after a press outside a non-modal menu |
| Vue: a tap outside a non-modal menu reached `onInteractOutside` twice, and a ContextMenu's `update:open` twice | the focus move that follows a press is not reported |

In a non-modal menu a press on empty space leaves focus on the page, as React did before.

Tests changed: "on the page leaves a %s press to the primitive" described the old behavior. The page now has the cases "a %s press outside only closes it", and a non-modal menu has cases for the middle and right buttons. `menu-dialog.mjs` has checks for a non-modal menu and for focus on the page, the same for all three frameworks. On main, the React ones for page focus failed 20 of 24.

Sizes against `8d4deae`, gzip: DropdownMenu React +3, Vue +74, Svelte +55; ContextMenu React +6, Vue +63, Svelte +53. The limit is 300.

A new Angular 22 app, development server, on the page: after the same left, middle, right, empty-space and tap presses, focus was on the trigger or area in all 12 cases, so the Angular menus lose nothing. After a right press outside a DropdownMenu they give focus back to the trigger, where the other three leave it on the page. That was left as it is.

### Not tested

A physical mouse or pen, a Mac, Windows (where the `contextmenu` follows the release), Firefox, Safari, screen readers and a server-rendered page.
