# FileUpload interaction scenarios: evidence

Baseline recorded on unchanged `file-upload` sources off `origin/main` before any component fixes; final verification run after the last code edit on `feat/sphinx-file-upload`.

## Result

Baseline runs of `apps/docs/test/file-upload-scenarios.json`, the four framework unit suites, and `.claude/skills/verify/playground/examples/file-upload.mjs` exposed four defects in the unchanged `file-upload` code:

1. **External removal of a focused file row (`file-upload.remove`, all 4 frameworks):** When the currently focused row (`file-upload-remove` or `file-upload-retry`) was deleted via a controlled `value` update while focus was inside it, `Reveal` marked the leaving row `inert` (clearing focus in Chromium) and unmounted it (clearing focus in jsdom), leaving `document.activeElement` on `document.body` instead of returning focus to `file-upload-input`.
2. **Disabling mid-drag (`file-upload.disabled`, React):** Setting `disabled` to `true` while `dragging` was active did not reset `dragDepth` or `dragging` in React, leaving `data-dragging="true"` stuck on `file-upload` and `file-upload-dropzone` (Vue, Svelte, and Angular already cleared drag state).
3. **Outside drop and disabled-zone drop navigation (`file-upload.outside-drop`, `file-upload.disabled`, all 4 frameworks):** Dropping a file outside the dropzone (or over a disabled dropzone with `pointer-events-none`) did not call `preventDefault()` on `window` `dragover`/`drop` for `Files` drags, allowing the browser to navigate to the dropped file.
4. **Dropzone prompt text whitespace (`file-upload.name`, Svelte):** Inter-tag whitespace around the HTML comment in `FileUpload.svelte` added an extra space between `Drop files here or ` and `Browse files` (`"Drop files here or  Browse files"` instead of `"Drop files here or Browse files"`).

## Summary

| Framework | Unit, base | Chromium scenarios, base | Chromium browser checks, base | Unit, final | Chromium, final |
| --- | ---: | ---: | ---: | ---: | ---: |
| React | 14 of 16 | 11 of 12 | 5 of 8 | 16 of 16 | 12 of 12 + 8 of 8 |
| Vue | 15 of 16 | 11 of 12 | 5 of 8 | 16 of 16 | 12 of 12 + 8 of 8 |
| Svelte | 14 of 16 | 10 of 12 | 5 of 8 | 16 of 16 | 12 of 12 + 8 of 8 |
| Angular | 14 of 15 | not run | not run | 15 of 15 | not run |

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs file-upload` (Node v26.15.1, Vite 8.4.0). Angular is not measured by this script.

| Entry | Minified before | Gzip before | Minified after | Gzip after | Gzip delta | Budget |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| React | 28,164 | 9,376 | 28,898 | 9,594 | +218 | <= 300 |
| Vue | 34,978 | 11,191 | 35,674 | 11,395 | +204 | <= 300 |
| Svelte | 40,873 | 11,956 | 41,539 | 12,136 | +180 | <= 300 |

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `file-upload.reject` | Are rejected files omitted from `onValueChange` or kept in the list with an error? | `FileUpload` is an async list uploader (`components/file-upload.spec.json`): files turned down by `accept` or `maxSize` appear in `value` / `onValueChange` with `status: "error"`, `rejected: true`, and no retry button, and are excluded from `onFilesAdd`. |
| `file-upload.remove` | Where should focus go after deleting the focused file row (by button or external `value` update)? | Focus moves back to `file-upload-input` (`components/file-upload.spec.json`), unless the control is disabled or focus already moved outside that row before removal. |
| `file-upload.outside-drop` | Should `FileUpload` prevent browser navigation when files are dropped outside the dropzone? | Yes, while `FileUpload` is mounted, a bubble-phase `window` listener calls `preventDefault()` on unhandled `dragover` and `drop` events whose `dataTransfer.types` includes `"Files"`, setting `dropEffect = "none"` on `dragover` without interfering with non-file drags or other drop targets. |

## Automated DOM

| ID | Environment | Baseline | Final | Evidence |
| --- | --- | --- | --- | --- |
| `file-upload.locked` | jsdom (React, Vue, Svelte, Angular) + Chromium (R, V, S) | Pass (2/2 x 4 jsdom, 2/2 x 3 Chromium) | Pass (2/2 x 4 jsdom, 2/2 x 3 Chromium) | `apps/docs/test/file-upload-scenarios.json` |
| `file-upload.remove` (button + keyboard + controlled + external focus recovery) | jsdom (R, V, S, A) + Chromium (R, V, S) | 6/7 R, V, S; 5/6 A (external focused row deletion failed across all 4) | Pass (7/7 R, V, S; 6/6 A; 7/7 x 3 Chromium) | `apps/docs/test/file-upload-scenarios.json` |
| `file-upload.feedback` (`invalid`, `error`, `onRetry`, `accept`, `maxSize`, `maxFiles`) | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass (3/3 x 4 jsdom, 2/2 x 3 scenarios + DOM checks) | Pass (3/3 x 4 jsdom, 2/2 x 3 Chromium) | `apps/docs/test/file-upload-scenarios.json`, `file-upload-scenarios.test.*` |
| `file-upload.name` (`inputId` + prompt label + `aria-describedby`) | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R, V, A; Fail S (extra space in prompt text) | Pass (1/1 x 4 jsdom, 1/1 x 3 Chromium) | `apps/docs/test/file-upload-scenarios.json` |
| `file-upload.drag` (`DataTransfer` child crossing + `input.value` reset) | jsdom (R, V, S, A) | Pass (2/2 x 4) | Pass (2/2 x 4) | `file-upload-scenarios.test.*` |
| `file-upload.disabled` (mid-drag clear + drop ignored) | jsdom (R, V, S, A) | Fail R (0/1, `data-dragging` stayed true); Pass V, S, A | Pass (1/1 x 4) | `file-upload-scenarios.test.*` |

## Automated Browser

| ID | Environment | Baseline | Final | Evidence |
| --- | --- | --- | --- | --- |
| `file-upload.nested` | Chromium (React, Vue, Svelte) | Pass (3/3) | Pass (3/3) | `file-upload.mjs` |
| `file-upload.drag` (`filechooser` re-select + `DataTransfer` child crossing) | Chromium (React, Vue, Svelte) | Pass (3/3) | Pass (3/3) | `file-upload.mjs` |
| `file-upload.reject`, `file-upload.wildcard`, `file-upload.size` | Chromium (React, Vue, Svelte) | Pass (3/3) | Pass (3/3) | `file-upload.mjs` |
| `file-upload.disabled` (mid-drag + drop navigation guard) | Chromium (React, Vue, Svelte) | Fail (0/3: R kept `data-dragging`, R/V/S missed `dragover` navigation guard) | Pass (3/3) | `file-upload.mjs` |
| `file-upload.outside-drop` | Chromium (React, Vue, Svelte) | Fail (0/3: `dragover`/`drop` not prevented on `window`) | Pass (3/3) | `file-upload.mjs` |
| `file-upload.cancel` | Chromium (React, Vue, Svelte) | Pass (3/3) | Pass (3/3) | `file-upload.mjs` |
| `file-upload.remove` (keyboard + external deletion focus recovery) | Chromium (React, Vue, Svelte) | Fail (0/3 on external deletion focus recovery) | Pass (3/3) | `file-upload.mjs` |
| `file-upload.zoom` | Chromium phone viewport (React, Vue, Svelte) | Pass (3/3) | Pass (3/3) | `file-upload.mjs` |

## Unverified

| ID | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `file-upload.name` (screen reader announcement) | Screen reader (VoiceOver, NVDA, TalkBack) | Verified `inputId`, `aria-describedby` pointing to hint/error/list, `role="status"` announcements, and `role="alert"` on `maxFiles` in jsdom and Chromium | Spoken announcement order and live-region timing in real assistive technology not tested |
| `file-upload.drag` (OS file manager drag and physical touch) | Native OS file drag into Safari/Firefox/Chromium and physical touch devices | Verified `DataTransfer` events and `filechooser` API in Chromium | OS-level file drag payload quirks outside `DataTransfer` simulation and browser-specific `filechooser` dialogs in Safari/Firefox not tested |
| Angular in Chromium | Real Angular browser harness | Verified Angular 21 `ngc` compile and jsdom scenario + DOM suites (15/15) | No Angular browser playground runner exists in this repository |

## Excluded

| ID | Reason |
| --- | --- |
| `file-upload.preview` | `FileUpload` renders caller-supplied `src` thumbnails on `FileUploadItem` and does not allocate or revoke `URL.createObjectURL` object URLs (`components/file-upload.spec.json`); lifecycle management belongs to the caller. |
| `file-upload.folder` | `FileUpload` reads `dataTransfer.files` directly and does not traverse directory entries via `webkitGetAsEntry()` in v1 (`components/file-upload.spec.json`). |

## Commands

```bash
(cd apps/docs && npx vitest run test/file-upload.test.tsx test/file-upload-scenarios.test.tsx test/interaction-scenarios.test.ts test/no-references.test.ts test/component-tested-line.test.tsx test/home-behavior.test.tsx)
npm run typecheck -w @werewolf-ui/docs
npm test -w @werewolf-ui/vue
npm test -w @werewolf-ui/svelte
npm test -w @werewolf-ui/angular
node .claude/skills/verify/playground/examples/file-upload.mjs
node scripts/measure-component.mjs file-upload
npm run check:comments
node packages/cli/scripts/pro-guard.mjs
node --test packages/cli/test/interaction-workflow.test.mjs
```
