# Tactile controls (group B) and style drift fixes: implementation plan

Owner: Joey. Written 2026-11-15 from a style audit of all 78 registry components. Executor: a fresh agent session with no prior context. Read [AGENTS.md](../../AGENTS.md) and [DESIGN.md](../../DESIGN.md) first; every hard rule there still applies.

## Goal

1. Fix the components that drift from the shared form (Part 1).
2. Introduce a tactile look for knobs, rails and keys, from Joey's reference: a dark recessed rail, a raised knob with a bevel and three grip lines, tick marks with labels under the rail (Part 2 tokens, Part 3 components).

## Decisions already made by Joey (2026-11-15)

- The active indicator (selected tick, selected label, slider range) uses `color-accent`. No red, no new indicator token.
- No uppercase or letter-spaced mono labels. Text stays Geist at the existing sizes.
- The tactile look replaces the default look of the group B components. No new `variant="tactile"` prop.

Record these three in `docs/DECISIONS.md` under `## 2026-11-15: Tactile controls` (append, never rewrite older entries), together with the new token names below, marked pending review.

## Out of scope (do not touch)

- Form field wells (Input, Select, Textarea, ...) stay raised. Making them recessed is group C, a later decision.
- Checkbox, RadioGroup, Counter, NumberInput stepper buttons, SortableList grip, ScrollArea thumb, Carousel dots. They have no knob or rail, or they sit inside raised fields; changing them now would create a new drift.
- `size` props for Checkbox, RadioGroup, Slider, Pagination, Command input, and `xl` for Rating.
- `material-thick` on popovers and menus (needs a Joey decision).
- 12px icons in Field, Token, MessageBubble, NumberInput: they use the documented `size-icon-sm` step (DESIGN.md 9.1, next to `font-size-xs` text). Not a drift.
- Pushing, opening a PR, merging.

## Setup

You start in a tool-managed worktree. Stay there.

```bash
git fetch origin
git branch -m feat/tactile-controls
git reset --hard origin/main   # only if the worktree has no commits of its own yet
npm ci
npm run build:cli
npm test   # record the baseline pass count
```

Copy this plan into your branch at `docs/plans/2026-11-15-tactile-controls-plan.md` (the source file lives in another worktree; read it from the absolute path you were given) and commit it first: `docs(plans): tactile controls and style drift plan`.

## Working rules for this task

- One commit per task below, Conventional Commits (`fix(registry): ...`, `feat(tokens): ...`, `feat(slider): ...`).
- Write no new code comments. Name things so the code explains itself. Never put `/*` or `*/` inside a `//` comment. The pre-push hook runs `node scripts/deslop-comments.mjs --diff origin/main --check`; run it yourself before reporting.
- No raw colors, no numeric padding/margin/gap classes, no numeric z-index, no `transition-colors`/`transition-all` on focusable elements, no `dark:`. Numeric size classes (`w-6`, `h-8`, `w-px`) are allowed for sizes.
- Every class you add must come from a token. If a token is missing, stop and report it instead of inlining a value.
- Every changed component: update its spec `components/<name>.spec.json` (token bindings, guidelines text), its EN copy (in the spec), its VI copy `apps/docs/lib/dictionaries/vi-copy/specs/<name>.json`, and its test in `apps/docs/test/<name>.test.tsx`.
- No em dash in any file you write (`rg -n "\x{2014}" <files>` prints nothing).

---

## Part 1: drift fixes

### Task 1.1: one shared field surface recipe

Problem: the same field box classes are copied into 13 files (input, select, textarea, command, date-picker, time-picker, counter, number-input, tokenizer, composer, rich-text-editor, color-picker, otp-input). Only Combobox reuses `inputGroupVariants` from `ui/input.tsx`.

Do:
- Create `registry/werewolf/lib/field-surface.ts` exporting string constants, for example `fieldSurfaceClassName` (`border border-border-strong bg-background-raised shadow-low`), `fieldHoverClassName` (`hover:border-border-control`), `fieldDisabledClassName(prefix)` or one constant per disabled selector form actually in use (`disabled:`, `data-disabled:`, `has-disabled:`, `in-data-disabled:`), and the focus halo per selector form (`focus-visible:`, `has-focus-visible:`, `has-[input:focus-visible]:`, `has-[textarea:focus-visible]:`). Tailwind scans source files for full class strings, so every class must appear as a complete literal in this file: no string building from fragments.
- Register it in `registry.json` as a `registry:lib` item and add it to `registryDependencies` of every consumer.
- Replace the copied strings in the 13 components. Radius stays in each component (`rounded-element` single line, `rounded-container` multi line).
- Check `apps/docs/test/dependency-counts.test.tsx`: the ceiling is 8 npm packages and 9 registry items per component and it only moves down. If a component would exceed 9 registry items, keep its literal classes and report it.
- Rendered HTML must not change: before editing, snapshot `renderToStaticMarkup` class sets in the existing tests; they must still pass unchanged.

### Task 1.2: DatePicker and TimePicker take `size`

Problem: both hard-code `h-element-md` while Select and Input offer `sm | md | lg | xl`.

Do: add `size?: "sm" | "md" | "lg" | "xl"` (default `md`) to both triggers, with the same height, padding, text and icon steps as the Select trigger (read `select.tsx` size variants and copy the steps, not the code). Update both specs (`props.size`, `variants.size` bindings), docs examples (add a size example), VI copy and tests (`date-picker.test.tsx`, `time-picker.test.tsx`: each size renders its `h-element-*` class).

### Task 1.3: OtpInput disabled follows the field language

Problem: a disabled OTP slot uses `border-transparent bg-background-disabled`; every other field uses a dashed border on a transparent fill.

Do: disabled slots use `border-dashed border-border-strong bg-transparent shadow-none text-text-disabled` (from Task 1.1 constants if they fit). Update spec states and `otp-input.test.tsx`.

### Task 1.4: one disabled interaction rule for fields

Problem: Textarea, Composer and RichTextEditor use `cursor-not-allowed`; about 22 other components use `pointer-events-none`. Composer's disabled state also lacks `text-text-disabled`.

Do: switch the three to the `pointer-events-none` form used by Input, and add `text-text-disabled` to Composer's disabled state. Update tests that assert `cursor-not-allowed`.

### Task 1.5: Toggle `outline` is a raised key like Button `secondary`

Problem: Toggle `outline` is a flat `border-border bg-background-surface`; Button `secondary` is `border-border bg-background-raised shadow-low`. Side by side in a toolbar they read as two systems.

Do: Toggle `outline` becomes `border-border bg-background-raised shadow-low`, and its disabled state drops the shadow (`disabled:shadow-none`). Part 3 adds the bevel to both in the same way. Update `toggle.spec.json`, `toggle.test.tsx`, `toggle-group.test.tsx` if it asserts the outline classes. Native: Toggle has generated SwiftUI and Compose; see "Native" below.

---

## Part 2: tokens and utilities

Token changes are design decisions: update `tokens/alias.json`, DESIGN.md (catalogue tables and the rules named below), AGENTS.md (Tailwind section and token counts) and `docs/DECISIONS.md` in the same commit.

### Task 2.1: `shadow-inset` (a recessed rail)

- `packages/tokens/src/derive.mjs`: add an `inset` level that is not part of `SHADOW_DROP`/`SHADOW_EDGE`. Starting values (tune from screenshots, report the final ones):
  - light: `inset 0 1px 2px #00000033`
  - dark: `inset 0 1px 3px #000000b3`
  It must never receive the dark edge layer.
- `tokens/alias.json`: `shadow.inset` referencing `{_derived.shadow.inset}`.
- `packages/tokens/src/tailwind.mjs`: `shadowLayers` and the `shadow-*` utility treat every `/^shadow-[a-z]+$/` token as a drop level and treat inset layers as the edge, and they throw when levels disagree on the edge. Exclude `shadow-inset` from that logic explicitly, and emit `@utility shadow-inset` that sets `--tw-inset-shadow: var(--werewolf-shadow-inset)` and writes the same `box-shadow` composition as the other shadow utilities, so `shadow-inset` can sit with a ring or focus gap. Emit `--werewolf-shadow-inset` per mode next to the other `--werewolf-shadow-*` variables.
- Check the native token outputs (`ios/*.swift`, `android/*.kt`) still build; if the shadow writer cannot express an all-inset value, skip `shadow-inset` there and say so in DECISIONS.
- `registry/werewolf/lib/utils.ts`: add `inset` to the `shadow` class group so `cn` merges it.
- Tests: `packages/tokens/test/tailwind.test.mjs` (utility exists, sets `--tw-inset-shadow`, no edge), `tokens.test.mjs`, `apps/docs/test/elevation.test.ts`, `utils.test.ts`.
- DESIGN.md: elevation table (`shadow-inset`: rails and tracks of tactile controls only, never on cards or fields).

### Task 2.2: `bevel-raised` (a raised knob or key)

- `packages/tokens/src/theme.mjs`: add `overlay-highlight-on-raised` and `overlay-shade-on-raised`, solved over `color-background-raised` in each mode the same way the accent/danger gloss pair is solved, and add a delta-L check like the existing gloss check (`GLOSS_MIN_DELTA_L`) so the bevel stays visible in both modes. Starting point: light highlight white at full alpha, light shade black around 8 to 10%; dark highlight white around 12%, dark shade black around 35%.
- `tokens/alias.json`: `color-overlay-highlight-on-raised`, `color-overlay-shade-on-raised`. The color count per mode goes from 134 to 136: update `packages/tokens/test/tokens.test.mjs` and the counts in AGENTS.md and DESIGN.md.
- `packages/tokens/src/tailwind.mjs`: `glossSolid` currently turns every `color-overlay-highlight-on-<x>` into a `gloss-on-<x>` utility with fixed white edges. Exclude `raised` there (like `material`), and emit instead:

  ```css
  @utility bevel-raised {
    --werewolf-gloss: linear-gradient(var(--color-overlay-highlight-on-raised), transparent 45%, var(--color-overlay-shade-on-raised));
    --tw-inset-shadow: inset 0 var(--border-width) 0 var(--color-overlay-highlight-on-raised), inset 0 calc(var(--border-width) * -1) 0 var(--color-overlay-shade-on-raised);
    --werewolf-shadow-edge: 0 0 #0000;
    background-image: linear-gradient(var(--werewolf-overlay), var(--werewolf-overlay)), var(--werewolf-gloss);
  }
  ```

  Reusing `--werewolf-gloss` keeps hover and pressed overlays painting over the bevel (the overlay utilities already read `var(--werewolf-gloss, none)`). Make the generated CSS use the same variable and helper style as the surrounding code rather than this literal if they differ.
- `registry/werewolf/lib/utils.ts`: add `bevel-raised` to the `gloss` group (one surface treatment per element).
- Specs bind it with the existing deferred binding properties: `"gloss-highlight": "color-overlay-highlight-on-raised"`, `"gloss-shade": "color-overlay-shade-on-raised"` (see `components/button.spec.json` glossy variants). For the rail, add a binding property `inset-shadow` to `components/binding-properties.json` with `{ "role": "elevation", "native": "deferred" }`, and update `apps/docs/test/binding-properties.test.ts` (the deferred list grows by one).
- Disabled stays flat: wherever `bevel-raised` is used, the disabled state adds `bg-none` and `shadow-none` (Button already does this for gloss).
- DESIGN.md: update rule 15.20 neighbourhood and the gloss text in 7.x: `gloss-on-<solid>` stays Button-only; `bevel-raised` is allowed only on knobs, thumbs, selected segments and neutral keys (Button `secondary`, Toggle `outline`). AGENTS.md Tailwind section: add one line for `bevel-raised` and one for `shadow-inset`.

### Task 2.3: the grip

No token. Three 1px lines, drawn as `<span aria-hidden="true">` with three children `w-px h-3 bg-current`, parent `flex gap-2xs text-icon-secondary pointer-events-none`. Ticks use the same `bg-current text-icon-secondary` trick. There is no `border-accent` or `bg-border-*` class; for an accent line use `bg-accent`. Keep the grip markup inline in each component that uses it (Slider, ResizablePanels); do not create a registry item for it.

Run `npm run build:tokens && npm run build:cli && npm test` after Part 2 before touching components.

---

## Part 3: group B components

Shared language:
- Rail or track: its current fill plus `shadow-inset`.
- Knob, thumb, selected segment, neutral key: `border border-border bg-background-raised bevel-raised shadow-low`.
- Active indicator: `color-accent`.
- Motion stays: `transition-control duration-fast ease-standard`, `motion-safe:active:scale-pressed` on pressable knobs and keys.

### Task 3.1: Slider (largest change)

File `registry/werewolf/ui/slider.tsx`, spec `components/slider.spec.json`, test `apps/docs/test/slider.test.tsx`, VI copy `apps/docs/lib/dictionaries/vi-copy/specs/slider.json`.

- Thumb: from a 4px by 32px accent bar drawn on `::after` to a real knob on the thumb element: horizontal `w-6 h-8` (vertical `w-8 h-6`), `rounded-inner`, the knob classes above, the grip inside, centered on the track. Remove the hover grow and the pressing thin-down; use `motion-safe:active:scale-pressed` instead. Keep the `::before` hit area (`size-target-min`), `focus-visible:focus-ring`, and the disabled look (`bg-none shadow-none`, `text-icon-disabled` grip).
- Track: keep the 12px height. Drop the split around the handle (`--slider-gap` and the parts that compute it) and the end stop dots: the knob now covers the track. The range before the thumb (or between two thumbs) stays `bg-accent`, the remainder `bg-background-gray`, both with `shadow-inset`, fully rounded ends.
- `variant="steps"`: the stops move from dots on the track to ticks under it: `w-px h-1.5` lines, `spacing-xs` below the track, `bg-current text-icon-secondary`, the tick at the current value `bg-accent`.
- New prop `marks?: { value: number; label: string }[]`: a tick and a label under the track at each mark, in either variant. Label `text-sm text-text-secondary tabular-nums`, the mark equal to the current value `text-text-primary font-medium` and its tick `bg-accent`. Labels are `aria-hidden` (screen readers read `aria-valuetext` from `formatValue`); document that in the spec guidelines. Vertical orientation puts ticks and labels to the right. The playground and docs get a `marks` example matching the reference (three marks: Lo, Mid, Hi).
- Progress reuses Slider's track look: keep them in sync (Task 3.2).
- Tests: thumb has the knob classes and the grip; no `--slider-gap`; steps render ticks under the track; `marks` render labels with the active one emphasised; disabled knob is flat; keyboard and pointer behavior tests unchanged.

### Task 3.2: Progress (bar only)

`registry/werewolf/ui/progress.tsx`: the bar track and fill add `shadow-inset`. Circle and half circle are SVG; leave them. If Progress shares the split-gap logic with Slider, follow whatever Task 3.1 did to the gap only for the bar if Joey's earlier Progress decision (DECISIONS, "Progress as a bar, a circle and a half circle") still holds; if unsure, keep the gap and report it. Spec, VI copy, test. Native: see below.

### Task 3.3: Switch

`registry/werewolf/ui/switch.tsx`: track adds `shadow-inset`; thumb becomes `bg-background-raised bevel-raised shadow-low` (keep its size math), disabled thumb `bg-none shadow-none`. Spec bindings: thumb `gloss-highlight` / `gloss-shade`, root `inset-shadow: shadow-inset`. `switch.test.tsx`, `packages/core/test/switch-equivalence.test.mjs`, native Switch goldens.

### Task 3.4: Tabs `segmented`

`registry/werewolf/ui/tabs.tsx`: the sunken track (`bg-background-sunken`) adds `shadow-inset`; the selected segment (and the sliding indicator, if that is the element that draws the raised segment) adds `bevel-raised`. Spec, test, native Tabs goldens.

### Task 3.5: Button `secondary` and Toggle `outline`

- `button.tsx` `secondary`: add `bevel-raised`. Disabled already drops `bg-none` and shadow; confirm with the existing "disabled is flat on every variant" test and extend it to `secondary`.
- `toggle.tsx` `outline` (after Task 1.5): add `bevel-raised`. `data-[state=on]` keeps `bg-accent-muted`; make sure the bevel does not tint it oddly (if it does, `data-[state=on]:bg-none`).
- ButtonGroup passes `variant` to Buttons: check `button-group.test.tsx` attached groups still look right (inner edges at shared borders).
- Specs, tests, native goldens for Button, Toggle, ToggleGroup.

### Task 3.6: ResizablePanels handle

`registry/werewolf/ui/resizable-panels.tsx`: the visible handle (`withHandle` or equivalent) becomes a small knob (`rounded-inner`, knob classes, the grip turned to match the orientation). The separator line itself is unchanged. Spec, test.

---

## Native (SwiftUI and Compose)

Button, Switch, Progress, Tabs, Toggle and ToggleGroup are generated from specs. `gloss-highlight`, `gloss-shade` and the new `inset-shadow` are `native: "deferred"`, so native output should only change where a spec binding you touched is not deferred (for example Toggle `outline` getting `shadow-low` and `background-raised` in Task 1.5). Run:

```bash
npm test -w @werewolf-ui/core
```

If golden files differ, read the diff. Only when every change is one you intended, regenerate with `UPDATE_GOLDEN=1 npm test -w @werewolf-ui/core` and commit the goldens with the component change. Never regenerate to silence an unexplained diff.

## Verification (all must pass before reporting)

```bash
npm run build:tokens
npm run build:cli
npm test
npm run typecheck -w @werewolf-ui/docs
node scripts/deslop-comments.mjs --diff origin/main --check
```

Record pass counts (baseline and final).

Screenshots: start the docs (`npm run dev`, http://localhost:3100) and run

```bash
npm run check:render -w @werewolf-ui/docs -- http://localhost:3100/components/slider http://localhost:3100/components/switch http://localhost:3100/components/progress http://localhost:3100/components/tabs http://localhost:3100/components/button http://localhost:3100/components/toggle http://localhost:3100/components/toggle-group http://localhost:3100/components/resizable-panels http://localhost:3100/components/date-picker http://localhost:3100/components/time-picker http://localhost:3100/components/otp-input http://localhost:3100/components/textarea
```

It captures desktop and phone in both themes. Fix every named finding it reports. Also view the Slider with `marks` in both themes in the browser and compare against the reference: dark recessed rail, raised knob with grip, ticks and labels under the rail, the active label emphasised.

## Done means

- All tasks committed locally on `feat/tactile-controls`, one commit per task, tests and typecheck green, deslop check clean.
- Nothing pushed. No PR opened.
- A report to Joey with: the commit list, the final pass counts, the final `shadow-inset` and bevel color values per mode, screenshot paths for every page above in both themes, anything skipped and why (dependency ceiling, Progress gap, native writer limits), and open questions.
