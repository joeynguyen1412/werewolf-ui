# RichTextEditor interaction verification

Base: `origin/main` · Branch: `feat/sphinx-rich-text-editor`

## Summary

| Framework | Unit, base | Chromium, base | Unit, final | Chromium, final |
| --- | ---: | ---: | ---: | ---: |
| React | 7 of 10 | 8 of 11 | 10 of 10 | 11 of 11 |
| Vue | 7 of 10 | 8 of 11 | 10 of 10 | 11 of 11 |
| Svelte | 7 of 10 | 7 of 11 | 10 of 10 | 11 of 11 |
| Angular | 7 of 10 | not run | 10 of 10 | not run |

### Production JavaScript size (`node scripts/measure-component.mjs rich-text-editor`, `v26.15.1 vite 8.4.0`)

| Entry | Minified before | Minified after | Gzip before | Gzip after | Delta (gzip) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `rich-text-editor` React | 34,136 | 34,581 | 11,323 | 11,498 | +175 B |
| `rich-text-editor` Vue | 42,596 | 43,075 | 13,806 | 13,990 | +184 B |
| `rich-text-editor` Svelte | 46,214 | 46,761 | 13,996 | 14,227 | +231 B |

Budget: <= 300 gzip bytes per framework. Angular is not measured by `scripts/measure-component.mjs`.

### Defects found on base and minimal fixes

1. **Document switching leaked prior undo history and selection** (`[rich-text.caret]` in all 4 DOM suites and all 3 Chromium scenes): replacing controlled `value` only used `addToHistory: false`, keeping the previous document's undo stack enabled so `undo` could revert into an earlier document. Replaced controlled document updates via a single transaction (`replaceDocument` / `replace`) that resets the history plugin state, clears `storedMarks`, and resets selection to `Selection.atStart(tr.doc)`.
2. **Unsafe URL schemes were accepted when inserting a link with empty selection** (`[rich-text.link]` in all 4 DOM suites and all 3 Chromium scenes): `applyLink` only validated via `setLink` when text was selected or on an existing link, while `insertContent` on a collapsed caret bypassed scheme validation for `javascript:` / `data:` URLs. Guarded `applyLink` with `!editor.can().setLink({ href })` across all 4 frameworks so unsafe URLs are rejected and mark the link input invalid regardless of selection.
3. **IME composition overlapped placeholder and triggered link bar / toolbar Escape & Enter** (`[rich-text.ime]` in all 4 DOM suites and all 3 Chromium scenes): tracked `composing` via `compositionstart` / `compositionend` / `blur` to hide the placeholder while an input method is composing, and ignored `Enter` / `Escape` when `isComposing` or `keyCode === 229` in link bar and toolbar key handlers.
4. **Svelte threw `state_unsafe_mutation` when unmounting a focused editor** (`[rich-text.paste]` save-and-reopen in Chromium): unmounting a focused editor fires DOM `blur`, which synchronously ran `onTransaction` (`revision++`) inside Svelte's branch teardown reaction. Deferred `revision++` via `queueMicrotask` guarded by `destroyed` in `RichTextEditor.svelte`.

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `rich-text.caret` | When controlled `value` changes externally to a new document, should undo history and selection carry over? | No. External document replacement resets history, clears stored marks, and places selection at the start of the new document so neither selection nor undo steps leak across documents. |
| `rich-text.link` | How should unsafe URL schemes (`javascript:`, `data:`) behave when submitted from the link bar with no text selected? | Reject them identically to ranged selections via `editor.can().setLink({ href })`, keeping the link bar open and setting `aria-invalid="true"` on the address input. |
| `rich-text.ime` | How should placeholder and link/toolbar shortcuts behave during active IME composition? | Hide the placeholder while `composing` is true and ignore `Enter` / `Escape` while `isComposing` or `keyCode === 229`. |
| `rich-text.list` | Does `StarterKit` maintain a trailing paragraph after a list block? | Yes. Exiting an empty list item via `Enter` leaves the list and returns the caret to a normal paragraph (`isActive("bulletList") === false`) while keeping a trailing paragraph after block nodes. |

## Automated DOM (`verify: dom`)

Environment: `jsdom` via Vitest (`apps/docs/test/rich-text-editor-interactions.test.tsx`, `packages/vue/test/rich-text-editor-interactions.test.ts`, `packages/svelte/test/rich-text-editor-interactions.test.ts`, `packages/angular/test/rich-text-editor-interactions.test.ts`).

| ID | Scenario | Baseline (R / V / S / A) | Final (R / V / S / A) | Evidence |
| --- | --- | --- | --- | --- |
| `rich-text.selection` | Toolbar formatting applies only to selected range across formatted nodes and preserves selection | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `rich-text.caret` | Controlled rerenders preserve mid-paragraph caret; document switch isolates selection and undo history | Fail / Fail / Fail / Fail | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `rich-text.paste` | Pasted HTML strips unsupported formatting, scripts, handlers, and unsafe URLs across save and reopen | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `rich-text.link` | Link bar Escape/Cancel return focus and keep selection; lifecycle updates and rejects unsafe URLs on empty selection | Fail / Fail / Fail / Fail | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `rich-text.undo` | Undo and redo revert and reapply via toolbar, shortcut, and `beforeinput` history events | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `rich-text.ime` | IME composition suppresses Enter send and link bar Enter/Escape while hiding placeholder | Fail / Fail / Fail / Fail | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `rich-text.list` | List creation, indent/outdent (`Tab`/`Shift+Tab`), and exit on empty list item | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `rich-text.readonly` | `readOnly` and `disabled` ignore paste and shortcuts while keeping `readOnly` text readable | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `rich-text.placeholder` | Placeholder hides on input and reappears when cleared back to empty | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |
| `character-count.limit` | `maxLength` refusal, count recovery, and polite status announcement recover on edit | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `rich-text-editor-interactions.test.*` |

## Automated Browser (`verify: browser`)

Environment: Headless Chromium via Playwright (`node .claude/skills/verify/playground/examples/rich-text-editor.mjs` against `.claude/skills/verify/playground/examples/rich-text-editor.{tsx,vue,svelte}`).

| ID | Scenario | Baseline (R / V / S) | Final (R / V / S) | Evidence |
| --- | --- | --- | --- | --- |
| `rich-text.selection` | Selection across formatted nodes stays selected after toolbar italic | Pass / Pass / Pass | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.caret` | Mid-paragraph caret survives controlled rerenders; switching documents clears selection and undo stack | Fail / Fail / Fail | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.paste` | Pasted HTML fixture strips unsupported tags, scripts, attributes, and unsafe URLs across unmount/remount | Pass / Pass / Fail | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.link` | Escape/Cancel return focus and preserve selection; link lifecycle and empty-selection `javascript:` rejection | Fail / Fail / Fail | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.undo` | Toolbar undo/redo, `Mod+Z`/`Mod+Shift+Z`, and `beforeinput` `historyUndo`/`historyRedo` | Pass / Pass / Pass | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.ime` | CDP `Input.imeSetComposition` + `Enter` + `Input.insertText` hides placeholder and suppresses send/link shortcuts | Fail / Fail / Fail | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.list` | Bullet list toggle, `Tab`/`Shift+Tab` nesting, and `Enter` on empty item exits list | Pass / Pass / Pass | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.readonly` | `readOnly` ignores typing/shortcuts while remaining selectable via `window.getSelection()` | Pass / Pass / Pass | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.placeholder` | Typing hides placeholder; clearing back to empty restores placeholder and emits `""` | Pass / Pass / Pass | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `rich-text.shortcuts` | Platform primary modifier (`Meta` on macOS, `Control` on Linux/Windows) toggles bold, italic, and undo | Pass / Pass / Pass | Pass / Pass / Pass | `rich-text-editor.mjs` |
| `character-count.limit` | `maxLength` rejects overflow and count recovers on deletion | Pass / Pass / Pass | Pass / Pass / Pass | `rich-text-editor.mjs` |

## Unverified

| ID / Surface | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `rich-text.ime` (real OS IME) | Physical macOS/Windows/iOS Vietnamese, Japanese, or Chinese IME | Verified in jsdom via `CompositionEvent` and in Chromium via CDP `Input.imeSetComposition` / `Input.insertText`. | Native OS candidate window timing and Safari post-`compositionend` `keyCode: 229` events are not exercised. |
| `character-count.announce` | Screen reader (VoiceOver / NVDA / JAWS) | Verified `[data-slot="rich-text-editor-count-status"][role="status"]` updates after `1000ms` near `maxLength` and clears on recovery, plus `aria-describedby` linkage. | Live assistive technology announcement cadence across screen readers is not exercised. |
| `rich-text.shortcuts` (Windows/Linux modifier) | Windows or Linux desktop Chromium | Verified `Meta` modifier in macOS Chromium and `Control` modifier in jsdom (`navigator.platform === ""`); `Control` in Linux Chromium runs in CI (`interaction-checks.yml`). | Physical Windows/Linux keyboard layout differences are not exercised locally on macOS. |
| Angular in real browser | Real browser with Angular bundle | All 10 interaction scenarios and 15 parity/unit tests pass in Angular jsdom (`packages/angular/test/rich-text-editor*.ts*`). | Playground does not mount Angular scenes, so real browser DOM selection and CDP IME are inferred from Vue/Svelte parity. |

## Excluded

None. All 10 `rich-text.*` scenarios and both `character-count.*` scenarios from the catalog apply to `RichTextEditor` and are covered or documented in Unverified.
