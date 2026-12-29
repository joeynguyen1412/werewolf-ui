# Angular Chromium Playground Evidence

Baseline reproduction, Angular standalone playground integration, fixes, and CI verification for running Angular components in Chromium via `.claude/skills/verify/playground/`.

## Scope and Toolchain

- Playground integration uses packages already installed in the monorepo (`@angular/compiler-cli`, `@angular/compiler`, `@angular/core`, `@angular/platform-browser`, `@angular/common`, `rxjs`, `typescript`, `@tabler/icons-angular`) with no changes to root `package.json` or `package-lock.json`.
- `.claude/skills/verify/playground/vite.config.mjs` compiles `registry/werewolf/angular/**/*.ts` and `.claude/skills/verify/playground/{examples,scratch}/*.ts` lazily on first Angular module load using `NgtscProgram` in memory, so React, Vue, and Svelte runs incur zero Angular compilation overhead.
- `.claude/skills/verify/playground/main.ts` loads `@angular/compiler` before Angular modules, bootstraps standalone scenes with `provideZonelessChangeDetection()`, and exposes `window.__wwTick` so `.claude/skills/verify/playground/scenarios.mjs` flushes Angular change detection while `page.clock` is paused.
- `.claude/skills/verify/playground/scenarios.mjs` applies the shared `angularPlays` predicate (`apps/docs/test/helpers/angular-scenarios.ts`) for `.ts` scenes so scenarios requiring `cap` or `hold` or `"picking the picked option again reports it"` are filtered identically to `@werewolf-ui/angular` Vitest suites.

## Baseline Chromium Results

Environment: Headless Chromium against `.claude/skills/verify/playground/` on macOS.

| Script | Framework | Baseline | Notes |
| --- | --- | --- | --- |
| `number-input.mjs` | Angular (`number-input.ts`) | 20 of 20 passed | Passed on initial AOT run (16s). |
| `combobox.mjs` | Angular (`combobox.ts`) | 92 of 95 passed | 3 failures from `NG0956` dev-mode console warning on `@for (item of group.items; track item)` when scenario `set({ items })` replaced the full list (`57s`). |
| `sortable-list.mjs` | Angular (`sortable-list.ts`) | 83 of 83 passed | Passed after placing `@if (item.field)` outside `<ww-sortable-list-item>` in `examples/sortable-list.ts` so `contentChild(TemplateRef)` does not match an empty `@if` template (`42s`). |
| `menu-dialog.mjs` (`WW_CONCURRENCY=3`) | Angular (`menu-dialog.ts`) | 168 of 362 passed | 194 failures across 4 root causes: missing `interactOutside` output on `DropdownMenuContent` (136), non-modal `Tab` blocked by `MenuPanelPart.keydown` (24), `Layer` keeping `pointerEvents: none` during exit animations plus un-prevented modal outside `pointerdown` and right-click focus return on `DropdownMenu` (22), and macOS right-press `selectstart` inside layers (12) (`5m46s`). |

## Fixes Applied

1. **Combobox option tracking (`registry/werewolf/angular/ui/combobox.ts`)**: Changed `@for (item of group.items; track item)` to `track item.value()` for grouped and ungrouped options so full list replacement does not emit `NG0956`.
2. **Menu outside interaction output and non-modal Tab (`registry/werewolf/angular/ui/dropdown-menu.ts`)**:
   - Added `readonly interactOutside = output<OverlayEvent<PointerEvent | FocusEvent>>()` on `DropdownMenuContent` (shared by `ContextMenuContent`), emitted in `outside` before closing and honoring `defaultPrevented`.
   - On modal outside mouse/pen `pointerdown`, called `event.preventDefault()` to suppress drag selection behind the menu, and left `returns = false` when a right press closes a `DropdownMenu` so focus stays on `body`.
   - Allowed `Tab` through in `MenuPanelPart.keydown` when `!this.menu.root.modal()`, moving focus back to triggers inside `[role="dialog"], [role="alertdialog"]` and synchronously closing via `onClose` callbacks so outer modal focus scopes unpause immediately.
3. **Immediate layer release and document-edge focus trap (`registry/werewolf/angular/lib/overlay.ts`)**:
   - Added `open?: () => boolean` and `Layer.release()` so a closing overlay drops its listeners and `pointerEvents` block immediately instead of waiting for CSS exit animations to destroy the DOM node.
   - Added `release()` on `useFocusScope` plus a `element`-scoped `focusout` guard when `relatedTarget === null` so `Tab` off the last element of an `AlertDialog` after closing a non-modal `ContextMenu` keeps focus inside the layer.

## Final Chromium Results

Environment: Headless Chromium against `.claude/skills/verify/playground/` on macOS (`WW_CONCURRENCY=3` for `menu-dialog.mjs`).

| Script | Angular | React | Vue | Svelte |
| --- | --- | --- | --- | --- |
| `number-input.mjs` | 20 of 20 passed | 20 of 20 passed | 20 of 20 passed | 20 of 20 passed |
| `combobox.mjs` | 95 of 95 passed | 104 of 104 passed | 104 of 104 passed | 104 of 104 passed |
| `sortable-list.mjs` | 83 of 83 passed | 92 of 92 passed | 92 of 92 passed | 92 of 92 passed |
| `menu-dialog.mjs angular` | 350 of 362 passed | - | - | - |

Note on `menu-dialog.mjs angular` (`350 of 362` on macOS, `5m17s`): the 12 remaining failures are the macOS Chromium mouse/pen right-press `selectstart` checks on `"Inside"` inside `Dialog`, `Sheet`, and `AlertDialog` (matching the baseline behavior of React `350/362` and Vue `350/362` documented in [overlay-defects.md](overlay-defects.md); Linux CI runs the full matrix on `ubuntu-latest`).

## CI and Verification

- `.github/workflows/interaction-checks.yml`: Removed `!registry/werewolf/angular/**` from both `push.paths` and `pull_request.paths`, added `packages/angular/package.json` and `packages/angular/tsconfig.json` to both `paths` blocks, and added `group: menu-angular` (`checks: menu-dialog angular`). `number-input`, `combobox`, and `sortable-list` run Angular alongside React, Vue, and Svelte in their existing matrix groups (`inputs`, `pickers-and-editors`, `lists-and-phone`).
- `packages/cli/test/interaction-workflow.test.mjs`: Updated the `checks:` parser and assertion to accept `angular` alongside `react`, `vue`, and `svelte`.

## Unverified

- Linux CI (`ubuntu-latest`) execution of `.github/workflows/interaction-checks.yml` (runs on the pull request).

## Commands

```bash
npm run build:tokens && npm run build:cli
node .claude/skills/verify/playground/examples/number-input.mjs
node .claude/skills/verify/playground/examples/combobox.mjs
node .claude/skills/verify/playground/examples/sortable-list.mjs
WW_CONCURRENCY=3 node .claude/skills/verify/playground/examples/menu-dialog.mjs angular
npm run check:comments
node packages/cli/scripts/pro-guard.mjs
node --test packages/cli/test/interaction-workflow.test.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/no-references.test.ts)
npm run verify
```
