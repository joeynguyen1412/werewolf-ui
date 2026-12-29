# Command and CommandDialog interaction verification

Base: `origin/main` · Branch: `feat/sphinx-command-scenarios` · Scenarios: `apps/docs/test/command-scenarios.json` (33 web scenarios; 29 Angular unit scenarios, 4 `hold` scenarios excluded via `angularPlays`).

## Summary

| Framework | Unit, base | Chromium, base | Unit, final | Chromium, final |
| --- | ---: | ---: | ---: | ---: |
| React | 31 of 33 | 30 of 33 | 33 of 33 | 33 of 33 |
| Vue | 30 of 33 | 29 of 33 | 33 of 33 | 33 of 33 |
| Svelte | 21 of 33 | 20 of 33 | 33 of 33 | 33 of 33 |
| Angular | 28 of 29 | not run | 29 of 29 | not run |

### Production JavaScript size (`node scripts/measure-component.mjs command`, `v26.15.1 vite 8.4.0`)

| Entry | Minified before | Minified after | Gzip before | Gzip after | Delta (gzip) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `command` React | 32,632 | 32,702 | 10,452 | 10,471 | +19 B |
| `command` Vue | 31,571 | 31,694 | 10,127 | 10,156 | +29 B |
| `command` Svelte | 42,079 | 42,346 | 12,003 | 12,099 | +96 B |

Budget: <= 300 gzip bytes per framework. Angular is not measured by `scripts/measure-component.mjs`.

### Defects found on base and minimal fixes

1. **Presses on group headings and disabled options blurred the search input** (`[combobox.inert]` in all 4 unit suites and all 3 Chromium scenes; `[combobox.disabled-option]` in Chromium where `data-disabled:pointer-events-none` sends clicks to `<ul>`): moved `mousedown` `preventDefault()` from individual `<li role="option">` rows onto `<ul role="listbox" data-slot="command-list">` in React, Vue, Svelte, and Angular.
2. **Controlled `search` rejection (`hold`) and highlight reset** (`[listbox.controlled]`):
   - Vue (`Command.vue`) and Svelte (`Command.svelte`) did not restore DOM `input.value` to `query` when the owner held `search` unchanged, and cleared `highlighted` before knowing whether `query` changed. Restored `input.value = query` when rejected and moved `highlighted` reset to trigger only when `query` changes.
   - React (`command.tsx`) skipped resetting `highlighted` when controlled `search` changed, leaving stale highlights after `accept`. Reset `highlighted` whenever `query` changes.
3. **Uncontrolled Svelte `Command` with spread props** (`[search.live]`, `[search.clear]`, `[search.none]`, `[combobox.case]`, `[combobox.label-text]`, `[combobox.accent]`, `[combobox.script-marks]`, `[combobox.live-ime]`): `Command.svelte` wiped `ownSearch = ""` and relied on writing `search = next`, which fails when `search` is unbound in spread props. Retained `ownSearch = next` and cleared `ownSearch` only when `search !== undefined`.
4. **Svelte `CommandItem` shortcut whitespace parity** (`[combobox.label-text]`): removed whitespace between label and shortcut `<span>` in `Command.svelte` so `textContent` matches React, Vue, and Angular (`ProfileP`).
5. **Svelte `CommandDialog` controlled `open` rejection on Escape** (`[dialog.updates]`): `Dialog.svelte` and `CommandDialog.svelte` passed one-way `open={isOpen}` to `bits-ui` `DialogPrimitive.Root` / `Dialog`, allowing `bits-ui` to mutate its local `$bindable` `open` to `false` on Escape even when the app held `open: true`. Switched both to `bind:open={() => isOpen, () => {}}`.

## Decisions

- **combobox.accent**: Options include `Đà Nẵng`, `São Paulo`, `Zürich`, and keyword `Phở` -> Search both accented and plain spellings in either direction -> Resolved (`components/command.spec.json` & `docs/evidence/combobox-selection.md`): fold case via `toLocaleLowerCase()`, strip Latin combining marks via `NFD`, and map `đ` to `d`.
- **combobox.script-marks**: Non-Latin marks (`がくせい` vs `かく`, `Йод` vs `Иод`, `Άλφα` vs `αλ`) -> Resolved: accent folding strips combining marks only after `\p{sc=Latn}`, keeping Japanese, Cyrillic, and Greek marks distinct.
- **combobox.live-ime**: IME produces intermediate text during composition -> Resolved: filter live as composition text updates (`compose`), while suppressing Enter, arrow navigation, pointer activation, and `CommandDialog` Escape until composition ends (`commit`).
- **combobox.reselect / combobox.submit**: Activating a command item -> Resolved (`components/command.spec.json`): `CommandItem` emits `onSelect(value)` on every Enter or click on an enabled item and closes `CommandDialog`; there is no form submission or persistent selected value.
- **combobox.refilter**: Highlighted option is removed, disabled, or replaced -> Resolved: preserve highlight by `value` if still present and enabled (including after reordering or additions); otherwise fall back to the first enabled match, or clear `aria-activedescendant` when empty.

## Automated DOM

Environment: `jsdom` via Vitest (`apps/docs/test/command-scenarios.test.tsx`, `packages/vue/test/command-scenarios.test.ts`, `packages/svelte/test/command-scenarios.test.ts`, `packages/angular/test/command-scenarios.test.ts`).

| ID | Scenarios | Baseline (R / V / S / A) | Final (R / V / S / A) | Evidence |
| --- | --- | --- | --- | --- |
| `listbox.arrows` | Disabled item skip, wrap around, Home/End (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.edges` | Clamp at both ends when `loop=false` (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `listbox.disabled` | All-disabled list clears `aria-activedescendant` and ignores activation (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.disabled-option` | Hover/click on disabled option does not highlight or activate (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.pointer-key` | Hover highlights enabled option and ArrowDown advances from it (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.inert` | Pressing a group heading keeps focus in search input (1) | Fail / Fail / Fail / Fail | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.pick` | Enter and click activate enabled option once and keep focus (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `search.live` | Typing filters live and hides empty groups/separators (1) | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `search.clear` | Clearing search restores all options and highlights first enabled (1) | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `search.none` | Empty state clears `aria-activedescendant` and recovers on edit (1) | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.case` | Case-insensitive and trimmed query matching (1) | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.label-text` | `textValue` matches; shortcut excluded from search (1) | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.accent` | Bidirectional Latin accent folding + `đ`/`d` (1) | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.script-marks` | Non-Latin script marks distinguish results (1) | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.live-ime` | Composed text filters live (`compose`/`commit`) (1) | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.ime` | Enter, arrows, and click suppressed during composition (3) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.refilter` | Dynamic add, remove, disable, replace all, reorder, empty/refill (6) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `listbox.controlled` | Controlled `search` held (`hold`) and delayed (`accept`) (2) | 1/2 / 0/2 / 0/2 / Excl. | 2/2 / 2/2 / 2/2 / Excl. | `command-scenarios.test.*` |
| `dialog.initial` | Opening `CommandDialog` focuses search input (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `dialog.dismiss` | Escape and option activation close dialog, restore focus, reset search (2) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `combobox.escape` | Escape during IME composition inside `CommandDialog` keeps dialog open (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |
| `dialog.updates` | Controlled `open` rejected on Escape or activation (`hold`/`accept`) (2) | 2/2 / 2/2 / 1/2 / Excl. | 2/2 / 2/2 / 2/2 / Excl. | `command-scenarios.test.*` |
| `combobox.handlers-pass` | App `onKeyDown` prevents ArrowDown; inline Escape left to owner (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `command-scenarios.test.*` |

## Automated Browser

Environment: Headless Chromium via Playwright (`node .claude/skills/verify/playground/examples/command.mjs` with `.claude/skills/verify/playground/examples/command.{tsx,vue,svelte}`).

| ID | Scenarios | Baseline (R / V / S) | Final (R / V / S) | Evidence |
| --- | --- | --- | --- | --- |
| `combobox.disabled-option` | Hover/click on disabled option with CSS `pointer-events-none` keeps focus in input (1) | Fail / Fail / Fail | Pass / Pass / Pass | `command.mjs` |
| `combobox.inert` | Clicking group heading keeps focus in input (1) | Fail / Fail / Fail | Pass / Pass / Pass | `command.mjs` |
| `listbox.controlled` | Controlled `search` held (`hold`) and delayed (`accept`) (2) | 1/2 / 0/2 / 0/2 | 2/2 / 2/2 / 2/2 | `command.mjs` |
| `dialog.updates` | Controlled `open` rejected on Escape / activation (`hold`/`accept`) (2) | 2/2 / 2/2 / 1/2 | 2/2 / 2/2 / 2/2 | `command.mjs` |
| All other 27 scenarios (`listbox.*`, `search.*`, `combobox.*`, `dialog.*`) | Real pointer, keyboard, and CDP composition/focus (27) | 27/27 / 27/27 / 19/27 | 27/27 / 27/27 / 27/27 | `command.mjs` |

## Unverified

- **Real OS IME (`ime`)**: `combobox.ime`, `combobox.live-ime`, and `combobox.escape` (IME inside `CommandDialog`) were exercised with synthetic `CompositionEvent` in jsdom and CDP `Input.imeSetComposition` / `Input.insertText` in Chromium. Real macOS/Windows Vietnamese/Japanese/Chinese IMEs (including Safari's post-`compositionend` `keyCode: 229` timing) are unverified.
- **Screen readers (`screen-reader`)**: Real assistive technology announcements for `role="combobox"`, `aria-activedescendant`, `role="status"` empty state, and `CommandDialog` title/focus transition were not run (ARIA attributes and references verified in DOM/Chromium).
- **Physical touch (`touch`)**: Tap and soft-keyboard Enter behavior on physical iOS/Android hardware was not run.
- **Angular in a real browser**: Angular has no playground Chromium runner in this repo; all 29 non-`hold` scenarios ran in jsdom via `@werewolf-ui/angular`.

## Excluded

- **`listbox.range`, `listbox.extend`, `listbox.detail`**: `Command` is a single-action launcher with no multi-selection, anchor range, or detail pane.
- **`search.criteria`, `search.locate`**: `Command` filters a single flat/grouped list from one query input, not multi-field search or document text highlighting.
- **`combobox.form`, `combobox.form-reset`, `combobox.disabled-submit`, `combobox.orphan`, `combobox.conflict`, `combobox.discard`, `combobox.trigger`, `combobox.external-load`**: `Command` has no form value, hidden input, disabled root state, persistent selection, or collapsible popup trigger (`aria-expanded` is always `"true"`).
- **`dialog.nest`, `dialog.locks`, `dialog.load-failure`, `dialog.owner`, `dialog.portal`**: `CommandDialog` is a single-layer modal palette around `Command`; multi-modal stacking and async dialog content loading are out of scope (`dialog.ts`/`dialog.tsx` cover base `Dialog` layers).
