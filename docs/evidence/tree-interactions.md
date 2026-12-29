# Tree interaction verification

Base: `origin/main` · Branch: `feat/sphinx-tree-scenarios` · Scenarios: `apps/docs/test/tree-scenarios.json` (23 web scenarios; 21 Angular unit scenarios, 2 `hold` scenarios excluded via `angularPlays`).

## Summary

| Framework | Unit, base | Chromium, base | Unit, final | Chromium, final |
| --- | ---: | ---: | ---: | ---: |
| React | 17 of 23 | 17 of 23 | 23 of 23 | 23 of 23 |
| Vue | 17 of 23 | 17 of 23 | 23 of 23 | 23 of 23 |
| Svelte | 17 of 23 | 17 of 23 | 23 of 23 | 23 of 23 |
| Angular | 15 of 21 | not run | 21 of 21 | not run |

### Production JavaScript size (`node scripts/measure-component.mjs tree`, `v26.15.1 vite 8.4.0`)

| Entry | Minified before | Minified after | Gzip before | Gzip after | Delta (gzip) |
| --- | ---: | ---: | ---: | ---: | ---: |
| `tree` React | 18,329 | 18,648 | 6,895 | 7,025 | +130 B |
| `tree` Vue | 17,807 | 18,122 | 6,850 | 6,946 | +96 B |
| `tree` Svelte | 28,524 | 28,916 | 9,174 | 9,290 | +116 B |

Budget: <= 300 gzip bytes per framework. Angular is not measured by `scripts/measure-component.mjs`.

### Defects found on base and minimal fixes

1. **Hidden anchor substitution (`tree-view.anchor`)**: collapsing a branch containing the active selection anchor left `anchor` pointing at the hidden descendant, causing `Shift+Click`, `Shift+Arrow`, `Shift+Home`, and `Shift+End` to drop the span back to `[target]`. Added `resolveAnchor` across React (`behaviors-selection.ts` + `tree.tsx`), Vue (`Tree.vue`), Svelte (`Tree.svelte`), and Angular (`tree.ts`) to walk `parent` to the nearest visible enabled ancestor.
2. **Initial fallback anchor (`tree-view.range`)**: `Shift+Arrow` from an unselected focused row anchored on the destination row instead of the starting row, and `Shift+Click` with `defaultValue` and no prior anchor ignored `selected.at(-1)`. Updated `anchorFor` / `extendTo` in all four frameworks to fall back to `selected.at(-1)` and then the starting row.
3. **Tab entry selection order (`tree-view.entry`)**: `active` took `selected.find(visible)` (array order without checking `disabled`) instead of the first visible enabled selected node in tree order (`visible`/`enabled.find(selectedSet.has)`). Fixed across all four frameworks.
4. **Space during active typeahead (`tree-view.type`)**: pressing `Space` within the 500ms prefix-search timeout toggled selection before typeahead could consume it. Routed non-Shift `Space` through active typeahead first (`useTypeahead.active()` in React `behaviors.ts` + `tree.tsx`; active buffer check in Vue, Svelte, and Angular).
5. **Disabled sibling branches on `*` (`tree-view.expand`)**: pressing `*` expanded disabled sibling branches. Filtered `*` targets with `!isDisabled(entry)` across all four frameworks.

## Decisions

- **`tree-view.select` (multiple mode plain click vs modifier-click)**: In Werewolf (`behaviors-selection.ts` and `components/tree.spec.json`), `selectionMode="multiple"` toggles on both plain click/`Space` and `Ctrl`/`Cmd`+click, while `Shift`+click selects a range and `Shift`+`Ctrl`/`Cmd`+click merges the range into the existing selection; `selectionMode="single"` replaces on plain click. Kept this documented contract intact.
- **`tree-view.expand-all`**: `Tree` does not expose a built-in expand-all/collapse-all button; `tree-view.expand-all` is verified via controlled `expanded` updates leaving selection unchanged.
- **`tree-view.all` with `checkboxes`**: `Ctrl+A` / `Cmd+A` selects visible enabled nodes in `selectionMode="multiple"` without `checkboxes`; in `checkboxes` mode, branch selection cascades to hidden leaves, so `Ctrl+A` is disabled there.
- **`tree-view.rename`**: Inline node renaming (`F2`) is not part of `components/tree.spec.json`; excluded.

## Automated DOM (`verify: dom`)

Environment: `jsdom` via Vitest (`apps/docs/test/tree-scenarios.test.tsx`, `packages/vue/test/tree-scenarios.test.ts`, `packages/svelte/test/tree-scenarios.test.ts`, `packages/angular/test/tree-scenarios.test.ts`). Note: `stubTreeDirection` mirrors Chromium `getComputedStyle(el).direction` from `[dir]` for the RTL test in jsdom.

| ID | Scenarios | Baseline (R / V / S / A) | Final (R / V / S / A) | Evidence |
| --- | --- | --- | --- | --- |
| `tree-view.range` | Shift+Click, Shift+Arrow reversal, no-anchor fallback, Shift+Cmd+Click (5) | 4/5 / 4/5 / 4/5 / 4/5 | 5/5 / 5/5 / 5/5 / 5/5 | `tree-scenarios.test.*` |
| `tree-view.all` | `Ctrl+A` and `Cmd+A` select only eligible visible nodes after collapse (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tree-scenarios.test.*` |
| `tree-view.expand` | Horizontal arrows, `*` sibling expand, disabled branch skip, RTL (3) | 2/3 / 2/3 / 2/3 / 2/3 | 3/3 / 3/3 / 3/3 / 3/3 | `tree-scenarios.test.*` |
| `tree-view.anchor` | Single and multi-level collapsed anchor substitution (2) | 0/2 / 0/2 / 0/2 / 0/2 | 2/2 / 2/2 / 2/2 / 2/2 | `tree-scenarios.test.*` |
| `tree-view.replace-hidden` | `Shift+Arrow` onto collapsed branch replaces hidden selected node (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tree-scenarios.test.*` |
| `tree-view.navigate` | Vertical arrows, `Home`, `End`, disabled skip, edge clamping (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tree-scenarios.test.*` |
| `tree-view.select` | Single replace, toggle button no-select, multiple toggles (2) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tree-scenarios.test.*` |
| `tree-view.expand-all` | Controlled expand/collapse all preserves selection (1) | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tree-scenarios.test.*` |
| Local Tree contracts | Checkboxes cascade/mixed, `selectionMode="none"` + `onAction`, controlled `hold`/`accept` (4) | 4/4 / 4/4 / 4/4 / 2/2 (2 Excl.) | 4/4 / 4/4 / 4/4 / 2/2 (2 Excl.) | `tree-scenarios.test.*` |

## Automated Browser (`verify: browser`)

Environment: Headless Chromium via Playwright (`node .claude/skills/verify/playground/examples/tree.mjs` with `.claude/skills/verify/playground/examples/tree.{tsx,vue,svelte}`).

| ID | Scenarios | Baseline (R / V / S) | Final (R / V / S) | Evidence |
| --- | --- | --- | --- | --- |
| `tree-view.entry` | `Tab` focuses first enabled node or first selected node in visible tree order (2) | 1/2 / 1/2 / 1/2 | 2/2 / 2/2 / 2/2 | `tree.mjs` |
| `tree-view.type` | `Space` extends active typeahead query before timeout and selects after timeout (1) | Fail / Fail / Fail | Pass / Pass / Pass | `tree.mjs` |
| All other 20 scenarios | Real pointer modifiers, keyboard navigation, RTL, checkboxes, controlled `hold` (20) | 16/20 / 16/20 / 16/20 | 20/20 / 20/20 / 20/20 | `tree.mjs` |

## Unverified

- **Screen readers (`screen-reader`)**: Real assistive technology announcements for `role="tree"`, `aria-level`, `aria-setsize`, `aria-posinset`, `aria-expanded`, `aria-selected`, `aria-checked`, and `inert` closing branches were not run (ARIA attributes verified in DOM and Chromium).
- **Physical touch (`touch`)**: Tap selection and toggle hit targets on physical touch hardware were not run.
- **Real OS IME (`ime`)**: Dead-key and IME typeahead interactions were not run.
- **Angular in a real browser**: Angular has no playground Chromium runner in this repo; all 21 non-`hold` scenarios ran in jsdom via `@werewolf-ui/angular`.

## Excluded

- **`tree-view.rename`**: `Tree` in Werewolf does not support inline node renaming (`F2` / editable node labels).
