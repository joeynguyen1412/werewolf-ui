# Shared behaviors, keyboard test helpers, backlog and agent bridge proposal

Date: 2026-11-14. Requested by Joey. Status: approved scope, implementation pending review.

## Why

The overlay primitive dependency covers menus, Select, Tabs, Dialog and the other overlay primitives. Every other interactive registry component writes its own keyboard code, and the same logic is repeated: arrow keys move a highlight, Home and End jump to the ends, the index wraps or stops, horizontal lists flip under RTL, one item keeps the Tab stop. Today this lives separately in:

| Component | Pattern | Where |
| --- | --- | --- |
| Command | highlighted option (active descendant), Up/Down, Home/End, loop | `registry/werewolf/ui/command.tsx` around line 170 |
| Combobox | highlighted option, Up/Down, Enter, Escape, Tab | `combobox.tsx` around line 264 |
| TimePicker | highlighted option per column, Up/Down, Home/End | `time-picker.tsx` around line 92 |
| EmojiPicker | 2D grid roving focus, four arrows, Home/End | `emoji-picker.tsx` around line 189 |
| RichTextEditor toolbar | roving focus, Left/Right with wrap, Home/End, Escape | `rich-text-editor.tsx` around line 494 |
| Carousel | index step, RTL-aware forward/back, Home/End | `carousel.tsx` around line 119 |
| ResizablePanels | value step, RTL-aware, Home/End to min/max | `resizable-panels.tsx` around line 176 |
| SortableList | index step for keyboard reorder, Home/End | `sortable-list.tsx` around line 183 |

The goal is one small, tested set of behaviors that these components share. They then behave the same way, and a new component (Toolbar, Tree) is built from them instead of from scratch. We write this ourselves: no new npm dependency (the ceiling is `DEPENDENCY_CEILING` in `packages/core/src/dependency-count.mjs`, npm 8 and registry 9, and it only moves down).

Out of scope: replacing the overlay primitive dependency in any component, changing any visible style, any token change, OTP input (already shipped as `otp-input.tsx`).

## Rules that apply to every step

- Follow AGENTS.md and DESIGN.md. In particular: no hardcoded colors, no invented tokens, no em dash, English only, no names of other libraries or products anywhere (`apps/docs/test/no-references.test.ts` scans every tracked file).
- No narrative code comments (the pre-push hook runs `node scripts/deslop-comments.mjs --diff origin/main --check`).
- **Behavior must not change.** Existing tests for a migrated component must pass without edits. If a test needs editing, stop and report why instead of editing it.
- One step, one commit (Conventional Commits). Run `npm run build:cli`, `npm test` and `npm run typecheck -w @werewolf-ui/docs` after each step. Do not start the next step while the current one is red.
- Do not push and do not open a PR. Joey approves before every push.

## Step 1: behaviors module

New registry file `registry/werewolf/lib/behaviors.ts`, registered as one registry item `behaviors` in `registry.json` (type `registry:lib`, no npm dependencies). It is one item so that a component that adopts it adds at most one registry item to its count.

Contents (names are the contract; signatures may be refined while implementing):

- `moveIndex(current, count, key, options)` is pure. `options`: `orientation` (`"vertical" | "horizontal" | "both"`), `loop` (default `false`), `dir` (`"ltr" | "rtl"`), `disabled?: (index) => boolean`, `pageSize?`. Handles ArrowUp/Down/Left/Right per orientation and RTL, Home, End, PageUp, PageDown, and skips disabled indexes. Returns the next index, or `null` when the key is not handled (so the caller does not `preventDefault`).
- `moveGridIndex(current, count, columns, key, options)` is pure. 2D movement for grids (EmojiPicker): Left/Right in a row, Up/Down by `columns`, Home/End, the last row may be short.
- `stepValue(value, key, { min, max, step, largeStep, dir, orientation })` is pure. For sliders, resizable handles and number fields: arrows step, PageUp/PageDown take `largeStep`, Home/End go to min/max, clamped.
- `useRovingFocus({ count, orientation, loop, dir, disabled })` is a hook. It keeps one active index and returns `getItemProps(index)` with `tabIndex` (0 for active, -1 otherwise), `onKeyDown`, `onFocus` and a ref callback that moves DOM focus when the index changes from the keyboard.
- `useListNavigation({ items, highlighted, onHighlight, loop, orientation })` is a hook for the active-descendant model (focus stays in the input or list, highlight moves). It returns `onKeyDown` and `getOptionProps(value)` with `id`, `aria-selected` and `data-highlighted`, plus the `aria-activedescendant` value.
- `useTypeahead({ getLabel, count, onMatch, timeout = 500 })` is a hook. It collects printable keys typed within the timeout, matches labels case-insensitively by prefix starting after the current index, and repeats one letter to cycle.

Tests: `apps/docs/test/behaviors.test.ts(x)` covers every key, loop vs no loop, RTL flip, disabled skipping, short last grid row, clamp, and typeahead buffer reset and cycling.

Commit: `feat(registry): add shared keyboard behaviors`.

## Step 2: migrate components onto behaviors

Order, one commit per group so a regression is easy to bisect:

1. `useListNavigation`: Command, Combobox, TimePicker.
2. `useRovingFocus` / `moveGridIndex`: RichTextEditor toolbar, EmojiPicker grid.
3. `moveIndex` / `stepValue`: Carousel, SortableList keyboard reorder, ResizablePanels handle.

Each migrated component adds `behaviors` to its `registryDependencies` in `registry.json`. Check the dependency count test (`packages/core/test/dependency-count.test.mjs`) after each group. If a component would go over the registry ceiling of 9, leave that component as it is and note it in the report.

Every existing test for these components must pass unchanged. Update the component's spec in `components/<name>.spec.json` only if a keyboard entry there was wrong.

Commits: `refactor(registry): ...` per group.

## Step 3: keyboard test helpers

New file `apps/docs/test/helpers/keyboard.ts`, built on the testing library the docs tests already use:

- `expectRovingFocus(items, { orientation, loop, dir })`: exactly one item has `tabIndex=0`, and arrows, Home and End move focus as expected.
- `expectListNavigation(input, options, { loop })`: arrows move `aria-activedescendant` and `data-highlighted`, Enter selects.
- `expectEscapeRestoresFocus(trigger, openAction)`: opening, then Escape, closes the layer and focus returns to the trigger.
- `expectTypeahead(container, items, labels)`: typing a prefix moves to the match, and repeating a letter cycles.

Add one call of the matching helper to the test file of every component migrated in step 2 (add tests, never remove any). Also use `expectEscapeRestoresFocus` in the Combobox, Popover and DropdownMenu tests.

Commit: `test(docs): add shared keyboard test helpers`.

## Step 4: backlog entries

Add to `docs/component-backlog.md`, in the existing table format, with priorities and props (no code):

- **Toolbar** (P2): a `role="toolbar"` row of Toggle, Button and ToggleGroup with one Tab stop (`useRovingFocus`), `orientation`, `aria-label` required, separators. RichTextEditor's toolbar moves onto it later.
- **Tree** (P2): `role="tree"` with expandable items, arrow keys (Right opens or goes to first child, Left closes or goes to parent), typeahead (`useTypeahead`), single or multiple selection, optional checkboxes, file tree example.
- **Virtualized list** (P3): a behavior `useVirtualList({ count, estimateSize, overscan })` for long lists (Table, ConversationList, MessageList, Command with many results). It is a behavior, not a component.

OTP input is already shipped; do not add it.

Commit: `docs(backlog): add Toolbar, Tree and virtualized list`.

## Step 5: agent bridge proposal (docs only)

New file `docs/proposals/agent-bridge.md`, status "Proposed, pending Joey". No code. It covers:

- **Problem**: today an agent working on a Werewolf UI reads the page through screenshots or the accessibility tree and clicks. That is slow, costs tokens and is fragile.
- **Idea**: interactive components register themselves with an optional page-level bridge (`WerewolfAgentBridge` provider): a stable name (from the accessible label), the component kind, the current state (value, checked, open, selected) and the named actions it accepts (`setValue`, `toggle`, `open`, `select`). `snapshot()` returns that list as JSON. `invoke(name, action, args)` runs the action through the component's normal change handler, so controlled state, validation and `onValueChange` all run.
- **Safety**: the app passes `allow(request)` to approve or refuse each action; change handlers receive `source: "agent"` and can cancel; nothing is exposed unless the provider is mounted; never expose password or payment fields.
- **Surfaces**: a new MCP tool in `packages/mcp` that reads the snapshot of a page on loopback (like `check_page`), and the option to register the same tools with the browser's agent API when that standard settles.
- **Cost**: per-component work (which components first: Input, Textarea, Select, Switch, Checkbox, RadioGroup, Slider, Tabs, Combobox, DatePicker), bundle size when the provider is absent (must be zero beyond a context read), tests.
- **Open questions for Joey**: free core or Pro, which components first, whether the MCP tool ships in the next beta.

Commit: `docs(proposals): agent bridge for components`.

## Done when

- Steps 1 to 5 are committed in order on one branch, each green on `npm run build:cli`, `npm test` and `npm run typecheck -w @werewolf-ui/docs`.
- No existing test was edited or removed. The pass count went up.
- `rg -n "\x{2014}"` over changed files prints nothing; the deslop check passes.
- A short report lists the pass count per step, any component left unmigrated and why, and anything that needed Joey.
