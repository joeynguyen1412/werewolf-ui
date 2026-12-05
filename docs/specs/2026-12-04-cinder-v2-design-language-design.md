# Werewolf v2 Design Language — Tactile Obsidian & Matte Ceramic

Date: 2026-12-04  
Owner: Joey (product designer)  
Status: **Implemented — pending PR review** (specimen approved by Joey on 2026-12-04)

---

## 1. Purpose & Core Direction

Werewolf v2 transitions the design system from flat bordered minimal monochrome to a **tactile precision-instrument design language**, engineered to work across **Dark and Light modes**, **mobile apps and dense desktop SaaS**, and **Web, SwiftUI, and Jetpack Compose**.

### Design Tenets (Locked Decisions)

1. **Preserve every existing public semantic token name.** All v1 tokens (`color-background-page`, `color-text-primary`, `color-accent`, `rounded-element`, `shadow-low`, etc.) remain valid. v2 adds new semantic roles (`color-accent-hot`, `color-accent-deep`, `color-background-seat-*`, `color-background-well`, `color-background-track`, `color-background-knob`, `shadow-panel`, `shadow-seat`, `shadow-glow-accent`, `letter-spacing-*`, etc.) rather than breaking existing names.
2. **Single Primary Button on `color-accent`.** `Button` `variant="solid"` stays unified on `color-accent` + `color-text-on-accent` (warm alabaster/obsidian under the neutral `#111111` default seed, or the user's chosen brand accent), alongside `glossy`, sculpted `secondary` (`surface-seat`), and `glass` (`material-chrome`).
2. **Dual-Mode Parity: Tactile Obsidian (Dark) ↔ Matte Ceramic Stone (Light).** Dark mode is the flagship near-black obsidian instrument; Light mode is an equally crafted warm Matte Ceramic Stone surface with obsidian ink and deep pigment signals (no washed-out glow on light).
3. **Neutral default seed (`#111111`).** `tokens/seed.json` remains neutral by default so users choose their own brand accent via `npx werewolf-ui theme --accent "<hex>"`. The engine automatically derives a coherent 3-step signal spectrum (`accent-hot`, `accent`, `accent-deep`) for both neutral and any chromatic seed.
4. **Proportional Concentric Geometry.** Desktop SaaS retains Werewolf's `size-element-sm/md/lg/xl` density ladder (`28/32/36/44px` mouse; `28/36/44/48px` touch) while adopting strict concentric radii ($R_{\text{inner}} = R_{\text{outer}} - \text{padding}$) and deeper capsule/shell curves for cards, sheets, and mobile screens.
5. **Reference-faithful subtle unchecked controls.** Unchecked control outlines and inactive rails (`Input`, `Radio`, `Switch`) follow Cinder's ultra-subtle machined look rather than bright 3:1 borders, while keeping `border-transparent` on borderless panels so Windows `forced-colors: active` preserves every boundary, and keeping full WCAG AA/AAA text contrast on readable copy.
6. **Core System vs. Atmosphere separation.** Procedural canvases, eclipse textures (`mix-blend-mode: screen`), and ambient page heat washes belong exclusively to docs showcases or `werewolf-pro` effects—never inside core MIT primitives.

---

## 2. Color System v2

### 2.1 Dual-Temperature Neutrals

Instead of purely achromatic grey ramps, v2 separates **shell temperature** from **ink/action temperature** when `seed.gray-tint === 0` (when `gray-tint > 0` with a chromatic seed, the seed hue blends into shells as before, clamped to `C <= 0.02`):

- **Dark — Tactile Obsidian:** Cool obsidian shells (`H = 286°`, `C = 0.003–0.004`) paired with warm alabaster text and porcelain primary actions (`H = 72–82°`, `C = 0.005–0.008`).
- **Light — Matte Ceramic Stone:** Warm stone canvas & alabaster cards (`H = 82°`, `C = 0.002–0.009`) paired with cool obsidian ink and primary actions (`H = 286°`, `C = 0.004`).

| Public Token | Dark (Obsidian) | Light (Matte Ceramic Stone) | Role |
| --- | --- | --- | --- |
| `color-background-page` | `#09090a` `oklch(0.140 0.003 286)` | `#f4f1ec` `oklch(0.960 0.008 82)` | App canvas |
| `color-background-surface` | `#141416` `oklch(0.192 0.003 286)` | `#fcfbf8` `oklch(0.988 0.004 82)` | Borderless sculpted panels & cards |
| `color-background-raised` | `#1f1f22` `oklch(0.242 0.004 286)` | `#fffefd` `oklch(0.998 0.002 82)` | Popovers, menus, knobs, thumbs |
| `color-background-sunken` | `#050506` `oklch(0.118 0.003 286)` | `#ebe8e2` `oklch(0.932 0.009 82)` | Recessed rails, switch tracks, code blocks |
| `color-background-seat-top` *(new)* | `#2c2c2e` `oklch(0.294 0.004 286)` | `#fbfaf7` `oklch(0.985 0.004 82)` | Top stop of selected row/segment metallic seat |
| `color-background-seat-bottom` *(new)* | `#222224` `oklch(0.253 0.004 286)` | `#f2f0eb` `oklch(0.955 0.007 82)` | Bottom stop of selected row/segment seat |
| `color-background-well` *(new)* | `#ffffff0f` `oklch(1 0 0 / 0.06)` | `#0000000d` `oklch(0 0 0 / 0.05)` | Circular icon wells & inset pill badges |
| `color-text-primary` | `#f4f1ec` `oklch(0.959 0.007 78)` | `#111113` `oklch(0.180 0.004 286)` | Primary copy (`16.33:1` dark / `18.17:1` light on surface) |
| `color-text-secondary` | `#969390` `oklch(0.665 0.006 72)` | `#5a5854` `oklch(0.460 0.006 75)` | Supporting copy (`6.02:1` on surface, `4.56:1` on dark `seat-top`) |
| `color-text-tertiary` | `#72706d` `oklch(0.545 0.005 68)` | `#7c7a76` `oklch(0.580 0.006 75)` | Captions, metadata (`>= 3.7:1` on surface) |

> **Contrast note on `color-text-secondary`:** Pure Cinder `#8c8985` drops to `4.00:1` at the top edge of the selected metallic seat (`#2c2c2e`). Lifting `L` by `+0.035` (`#969390`, `oklch(0.665 0.006 72)`) stays visually indistinguishable while passing WCAG AA (`4.56:1`) across both `surface` and `seat-top`.

### 2.2 Borders & Unchecked Controls (Reference-Faithful)

Following locked decision #5, dividers and unchecked control edges use translucent hairlines matching the Cinder reference instead of bright 3:1 strokes:

| Public Token | Dark | Light | Role |
| --- | --- | --- | --- |
| `color-border` | `#ffffff0f` (`1 0 0 / 0.06`) | `#0000000f` (`0 0 0 / 0.06`) | Inset row dividers, subtle hairlines |
| `color-border-strong` | `#ffffff1c` (`1 0 0 / 0.11`) | `#0000001c` (`0 0 0 / 0.11`) | Secondary button / ghost outline |
| `color-border-control` | `#ffffff29` (`1 0 0 / 0.16`) | `#00000026` (`0 0 0 / 0.15`) | Unchecked Radio/Checkbox rings, default Input border |

- `theme.mjs` removes the forced `3:1` WCAG 1.4.11 walk on `border-control` (keeping `3:1` checks for `focus-ring`, `border-<hue>`, `accent`, and all text tokens).
- Every borderless sculpted surface (`surface-panel`, `surface-seat`) includes `border border-transparent` (or equivalent forced-colors rule) so boundaries remain visible under `@media (forced-colors: active)`.

### 2.3 Separation of `color-action` (Primary CTA) vs. `color-accent` (Pilot Light / Signal)

v1 overloaded `color-accent` for both Primary CTA buttons and active indicators. v2 separates them permanently:

#### A. Primary Action Role (`color-action`) — Always High-Contrast Neutral
| Public Token *(new)* | Dark | Light | Contrast |
| --- | --- | --- | --- |
| `color-action` | `#f9f6f1` `oklch(0.974 0.008 82)` | `#111113` `oklch(0.180 0.004 286)` | `18.46:1` / `16.70:1` vs page |
| `color-text-on-action` | `#0a0a0b` `oklch(0.145 0.003 286)` | `#f4f1ed` `oklch(0.960 0.007 78)` | `18.35:1` / `16.71:1` on action |
| `color-icon-on-action` | Alias of `color-text-on-action` | Alias of `color-text-on-action` | Same |
| `color-overlay-hover-on-action` | Solved via `solidOverlays` | Solved via `solidOverlays` | `ΔL >= 0.05`, text `>= 4.5:1` |
| `color-overlay-pressed-on-action` | Solved via `solidOverlays` | Solved via `solidOverlays` | `ΔL >= 0.10`, text `>= 4.5:1` |

- `Button` `variant="solid"` (default primary CTA) uses `bg-action text-text-on-action`.
- Adding `action: 'text-on-action'` to `CONTENT_SOLIDS` in [theme.mjs](file:///Users/nguyen/Documents/GitHub/werewolf-ui/packages/tokens/src/theme.mjs#L189) automatically enables `WW_SOLID_PAIR` lint enforcement with zero special-case rules.

#### B. 3-Step Signal Spectrum (`color-accent-hot`, `color-accent`, `color-accent-deep`)
Derived automatically from `seed.accent` in `theme.mjs`, preserving the exact hue `H` (zero hue drift):

- **Neutral default seed (`#111111`, achromatic `C < 0.02`):**
  - **Dark:** `accent-hot = #fdfaf4` (`0.985 0.008 82`), `accent = #f4f1ec` (`0.959 0.007 78`), `accent-deep = #323335` (`0.320 0.004 286`).
  - **Light:** `accent-hot = #38383a` (`0.340 0.005 286`), `accent = #111113` (`0.180 0.004 286`), `accent-deep = #060607` (`0.120 0.003 286`).
- **Chromatic seed (e.g., Ember `#ee6f2d`, Violet `#7c5cff`, Blue `#2563eb`, Green `#16a34a`, Rose `#e11d48`):**
  - `accent`: existing `solveSolid(seedBase, page)` (`>= 3:1` vs page, `on-accent >= 4.5:1`).
  - **Dark (Incandescent Pilot Light):**
    - `accent-hot`: `make(clamp(L + 0.19, 0.84, 0.90), min(C * 0.44, 0.085), H)` — hot luminous core (radio dot center, progress needle head, active LED pip, input caret).
    - `accent-deep`: `make(clamp(L - 0.30, 0.28, 0.42), min(C * 0.72, 0.13), H)` — deep ember tail (left stop of Switch ON track gradient).
  - **Light (Matte Ceramic Pigment):**
    - `accent-hot`: `make(clamp(L + 0.04, 0.56, 0.70), min(C * 0.95, 0.22), H)` — crisp saturated highlight stop.
    - `accent-deep`: `make(clamp(L - 0.24, 0.30, 0.42), min(C * 0.80, 0.15), H)` — ink-rich pigment anchor.

| Seed Example | Dark (`hot` / `base` / `deep`) | Light (`hot` / `base` / `deep`) |
| --- | --- | --- |
| Default Neutral `#111111` | `#fdfaf4` / `#f4f1ec` / `#323335` | `#38383a` / `#111113` / `#060607` |
| Ember `#ee6f2d` (fixture) | `#ffc8af` / `#ee6f2d` / `#712b00` | `#f0773c` / `#c65000` / `#803100` |
| Violet `#7c5cff` (fixture) | `#c5c3ff` / `#8167ff` / `#2c1a6a` | `#8670ff` / `#6740e3` / `#3b2686` |
| Blue `#2563eb` | `#afcbff` / `#3f7dff` / `#022067` | `#3572f3` / `#0b48cf` / `#012379` |

**Glow Restraint Rule:** Glow (`shadow-glow-accent`) is permitted **only** on small active indicators (radio dot, switch ON track, progress needle head, active LED pip, focused input ring). Never apply glow to cards, panels, or large containers. In Light mode, `shadow-glow-accent` becomes a tight crisp contact tint rather than a fuzzy halo.

---

## 3. Surfaces, Elevation, Shadows & Glass

### 3.1 Shadows & Specular Edges (Web + Native Unified)

Every sculpted edge and pilot-light glow is expressed as a standard DTCG `$type: "shadow"` token so **all 69 stable SwiftUI/Compose components inherit them automatically** via `WerewolfShadowLayer` (`spread` + `inset` already supported in [native-theme.mjs](file:///Users/nguyen/Documents/GitHub/werewolf-ui/packages/tokens/src/native-theme.mjs#L55-L56)):

| Shadow Token | Dark Layers | Light Layers | Usage |
| --- | --- | --- | --- |
| `shadow-panel` *(new)* | `inset 0 1px 0 0 #ffffff0c`, `0 1px 2px 0 #00000040` | `0 1px 2px 0 #0000000a`, `0 4px 12px -2px #00000008` | Borderless sculpted cards & grouped lists |
| `shadow-seat` *(new)* | `inset 0 1px 0 0 #ffffff1a`, `0 8px 20px -8px #00000080` | `inset 0 1px 0 0 #ffffffcc`, `0 4px 12px -4px #00000014` | Selected RadioGroup row, active Tabs capsule, selected segment |
| `shadow-glow-accent` *(new)* | `0 0 0 1px color-accent-hot/40`, `0 0 10px 0 color-accent/70`, `0 0 20px 2px color-accent/35` | `0 0 0 1px color-accent/30`, `0 2px 6px 0 color-accent/25` | Active pilot-light dot, progress needle head, switch ON track |
| `shadow-low / med / high` | Preserved (recalibrated for Obsidian `#09090a`) | Preserved (warm contact shadows on Matte Stone) | Knobs, popovers, dialogs/sheets |
| `shadow-inset` | `inset 0 1px 3px 0 #000000cc` | `inset 0 1px 2px 0 #00000024` | Recessed Switch off track, Slider rail |

### 3.2 Three `tailwind.mjs` Generator Upgrades Required

1. **`dropShadowFilter()`** ([tailwind.mjs](file:///Users/nguyen/Documents/GitHub/werewolf-ui/packages/tokens/src/tailwind.mjs#L154-L160)): Only apply SVG `drop-shadow(...)` to elevation tokens without spread (`low`, `med`, `high`), or ignore the spread component when generating `--werewolf-drop-*` so negative/positive spread in `shadow-seat` and `shadow-glow-accent` builds cleanly.
2. **`shadowLayers()`** ([tailwind.mjs](file:///Users/nguyen/Documents/GitHub/werewolf-ui/packages/tokens/src/tailwind.mjs#L167-L178)): Relax the "single shared edge across all shadow levels" assertion so `shadow-panel` (`0.045` specular) and `shadow-seat` (`0.10` specular) each emit their own `--werewolf-shadow-edge-<level>` variable while keeping `shadow-low/med/high` backward-compatible.
3. **Composable `background-image` stack** ([tailwind.mjs](file:///Users/nguyen/Documents/GitHub/werewolf-ui/packages/tokens/src/tailwind.mjs#L237-L250)): Extend `overlayLayers` to:
   ```css
   linear-gradient(var(--werewolf-overlay), var(--werewolf-overlay)),
   var(--werewolf-gloss, none),
   var(--werewolf-surface-gradient, none)
   ```
   so `surface-seat` (metallic vertical gradient) and `surface-heat-track` (3-stop switch gradient) compose seamlessly under `hover:overlay-hover` and `active:overlay-pressed` without overwriting each other.

### 3.3 High-Craft Liquid Glass (`material-*`)

- **`material-thin` / `material-thick`**: Retain any-backdrop WCAG contrast guarantees (safe over arbitrary photography/video).
- **`material-clear` (recalibrated) / `material-chrome` *(new)***: Solved exclusively against Werewolf neutral UI surfaces (`page`, `surface`, `raised`, `sunken`) instead of pure white/all vivid hues. This unlocks deep translucent dark glass (**`~12–20%` veil** + `blur(20px)` + `saturate(1.8)` + dual specular inner rim) that passes `theme.mjs` contrast checks automatically.
- **Cross-browser architecture:** CSS High-Craft Glass renders consistently on Safari, Firefox, and Chromium; [material.ts](file:///Users/nguyen/Documents/GitHub/werewolf-ui/registry/werewolf/lib/material.ts) adds Snell's-Law SVG displacement refraction (`ior`, `bezel`, `depth`, `curve`) as progressive enhancement on Chromium. Full fallbacks for `prefers-reduced-transparency` and `forced-colors` remain mandatory.

### 3.4 New Composed Utilities

| Utility | Behavior |
| --- | --- |
| `surface-panel` | `bg-background-surface shadow-panel border border-transparent` |
| `surface-seat` | `--werewolf-surface-gradient: linear-gradient(180deg, var(--color-background-seat-top), var(--color-background-seat-bottom))`, `shadow-seat`, `border border-transparent` |
| `surface-well` | `bg-background-well` (circular icon container) |
| `surface-heat-track` | `--werewolf-surface-gradient: linear-gradient(90deg, var(--color-accent-deep), var(--color-accent), var(--color-accent-hot))` + `shadow-glow-accent` |
| `glow-accent` | `shadow-glow-accent` |
| `mask-scroll-y` | Soft vertical edge fade (`mask-image: linear-gradient(to bottom, transparent, black 20px, black calc(100% - 20px), transparent)`) |

---

## 4. Typography v2 — Precision Instrument Type

Font families stay **Geist** (`font-family-sans`) and **JetBrains Mono** (`font-family-mono`).

### New & Updated Tokens
- **Font weights:** Add `font-weight-light: 300` alongside `regular: 400`, `medium: 500`, `semibold: 600`.
- **Letter spacing (`letter-spacing-*` → Tailwind `tracking-*`):**
  - `letter-spacing-display`: `-0.035em`
  - `letter-spacing-heading`: `-0.025em`
  - `letter-spacing-body`: `-0.012em`
  - `letter-spacing-normal`: `0em`
  - `letter-spacing-wide`: `0.06em` (micro uppercase labels / eyebrows)
- **Type roles:**
  - `display` *(new)*: `40px` / weight `300` / leading `44px` / tracking `-0.035em` (hero KPI, onboarding headline, calibration readout)
  - `heading-1`: `32px` / weight `300` / leading `38px` / tracking `-0.03em`
  - `heading-2`: `24px` / weight `400` / leading `30px` / tracking `-0.025em`
  - `heading-3`: `18px` / weight `500` / leading `24px` / tracking `-0.015em`
  - `body`: `14px` / weight `400` / leading `20px` / tracking `-0.012em`
- **Numeric discipline:** All counters, durations, KPIs, table numbers, and slider readouts enforce `tabular-nums`.

---

## 5. Geometry & Proportional Concentric Radii

Keep `size-element-sm/md/lg/xl` (`28/32/36/44px` mouse → `28/36/44/48px` touch) and `size-target-min` (`24px` mouse → `44px` touch with `::before` hit-area extension) so desktop SaaS stays tight and touch screens stay ergonomic.

### Radius Scale Update (`packages/tokens/src/radius.mjs`)
- Add `radius-shell` *(new)* for deep mobile panels/dialogs/cards without inflating compact desktop containers, and compute `radius-item` concentrically from `radius-container`:

| Preset | `inner` | `item` (`container - inset`) | `element` | `container` | `page` | `shell` *(new)* | `corner-smoothing` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `sharp` | `2px` | `2px` | `4px` | `6px` | `8px` | `12px` | `0` |
| `default` *(v2)* | `6px` | `14px` *(20 − 6)* | `14px` | `20px` | `28px` | `36px` | `0.6` |
| `round` | `6px` | `18px` *(24 − 6)* | `24px` | `24px` | `32px` | `44px` | `0.6` |
| `pill` | `6px` | `18px` *(24 − 6)* | `24px` | `24px` | `32px` | `44px` | `0` |

- Concentric invariant: any row/option inside a `rounded-container` (`p-xs` / `6px` visual inset) uses `rounded-item`; any inset card inside a `rounded-shell` (`p-sm` = `8px`) uses `rounded-[calc(var(--radius-shell)-var(--spacing-sm))]` (or `rounded-page`, `36 - 8 = 28px`, `44 - 8 = 36px` — exact concentric match!).

---

## 6. Motion v2 — Weighted Tactile Curves

Keep all existing durations & easings (`fast: 160ms`, `medium: 250ms`, `slow: 400ms`, `spring: 650ms`; `standard`, `enter`, `exit`, `spring`) and add two v2 instrument curves:

| Token *(new)* | Value | Role |
| --- | --- | --- |
| `duration-tactile` | `320ms` | Switch thumb travel, toggle pip activation |
| `duration-seat` | `380ms` | Sliding metallic seat (RadioGroup, Tabs, BottomNav) |
| `ease-tactile` | `[0.3, 1.35, 0.5, 1]` | Controlled overshoot for physical toggle/switch thumb |
| `ease-seat` | `[0.2, 0.9, 0.25, 1]` | Weighted deceleration for sliding active capsule |

- **Delayed pilot-light cue:** On RadioGroup selection, the sliding metallic seat starts immediately (`duration-seat ease-seat`) while the pilot-light dot ignites with a `55ms` delay so the eye feels the mechanical click settle before the LED lights up.
- **Reduced motion:** Under `prefers-reduced-motion: reduce`, `ease-tactile` and `ease-seat` collapse to instant/opacity fades with zero overshoot or translation.

---

## 7. Guard, Linter & Tooling Updates (Phase 2 Checklist)

- [registry/werewolf/lib/utils.ts](file:///Users/nguyen/Documents/GitHub/werewolf-ui/registry/werewolf/lib/utils.ts): Register `surface-*`, `glow-*`, `mask-scroll-y`, `tracking-*`, `bg-action`, `text-text-on-action`, `bg-accent-hot/deep`, `rounded-shell`, `duration-tactile/seat`, `ease-tactile/seat` in `cn`.
- [packages/core/src/lint/rules.mjs](file:///Users/nguyen/Documents/GitHub/werewolf-ui/packages/core/src/lint/rules.mjs):
  - Extend `PUBLIC_PREFIX` with `letter-spacing-` and `display-`.
  - Allow `color-accent-*` in `compatibleTokens('background-image')` for `surface-heat-track`.
  - Keep `WW_SOLID_PAIR` protecting `action` + `on-action` automatically.
- [packages/cli/src/render-check.mjs](file:///Users/nguyen/Documents/GitHub/werewolf-ui/packages/cli/src/render-check.mjs): Update `near-tangent` heuristic so borderless sculpted panels (`background-color !== page` or `box-shadow !== none`) are checked alongside bordered boxes.
- [packages/tokens/test/foundations.test.mjs](file:///Users/nguyen/Documents/GitHub/werewolf-ui/packages/tokens/test/foundations.test.mjs): Add assertions for Dual-Temperature Dark/Light, `color-action` contrast, 3-step `accent-{hot,DEFAULT,deep}` across neutral + Ember + Violet + Blue seeds, `material-chrome` contrast over neutral surfaces, and `shadow-panel`/`shadow-seat`/`shadow-glow-accent` generation.
- Add `tokens/fixtures/seed.ember.json` (`#ee6f2d`, `gray-tint: 0`, `radius-base: "round"`) alongside `seed.violet.json` so Cinder Ember is a first-class tested theme variant while `tokens/seed.json` stays neutral `#111111`.

---

## 8. Phase 3 Visual Gate — "Golden 10" Vertical Slice Specification

Before migrating the remaining 76 web components and 69 native components, we build and visually verify:

1. **Shared surface leverage:** Update [registry/werewolf/lib/field-surface.ts](file:///Users/nguyen/Documents/GitHub/werewolf-ui/registry/werewolf/lib/field-surface.ts) (immediately updates 13 form components to sculpted dark/ceramic wells with subtle `border-border-control` and crisp focus halo).
2. **Golden 10 components:**
   - `Button`: Porcelain/Obsidian `solid` (`bg-action`), sculpted `secondary` (`surface-panel`), `glass` (`material-chrome`), `signal` (`bg-accent`), `ghost`, `destructive`, `shape="circle"`.
   - `Card` + `List` / `ListItem`: `surface-panel` + `rounded-container`/`rounded-shell`, concentric `rounded-item` rows, circular `surface-well` icons, inset `border-border` dividers.
   - `RadioGroup`: Sliding `surface-seat` active row + glowing `accent-hot`/`accent` pilot-light dot (`55ms` delay).
   - `Switch`: Recessed `shadow-inset` off track → `surface-heat-track` ON + spring overshoot `ease-tactile` porcelain thumb.
   - `Input`: Via `field-surface.ts` + glass capsule search style, `caret-accent-hot`.
   - `Slider` + `Progress`: Ticked precision rail + glowing `accent-hot` needle head.
   - `Tabs` + `BottomNav`: Floating `material-chrome` capsule bar + sliding `surface-seat` indicator.
   - `Toggle` + `ToggleGroup`: Circular tactile key + pilot-light LED pip (day-picker pattern), preserving `44px` touch hit area.
   - `Dialog` + `Sheet`: Deep-radius `surface-panel` / `material-thick` shell + `mask-scroll-y` scroll body.
   - `DataTrend` + `Badge`: Display light `300` `tabular-nums` KPIs + warm alabaster/obsidian hierarchy.
3. **Specimen Review Page:** Render both a **Mobile Calibration Flow (Cinder showcase)** and a **Desktop SaaS Dashboard (Sidebar + Table + Form + Chart)** in **Dark & Light**, across both **Neutral default** and **Ember `#ee6f2d`** seeds, and verify with `npx werewolf-ui check`.
