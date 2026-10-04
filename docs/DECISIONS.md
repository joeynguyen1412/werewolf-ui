# Decisions log

## 2026-10-04
- Name: **Werewolf**. npm package `werewolf-ui` (plain `werewolf` and scope `@werewolf` are taken). Never document `npx wolf`: an unrelated `wolf` package exists on npm.
- Base: shadcn. Native (Swift/Kotlin) in v1 gets tokens and theme only; SwiftUI/Compose component codegen from specs is v2.
- Token naming: role aliases, property first, inspired by Astryx (naming only, no code or docs copied). No public `accent-1..12` ramps.
- Tokens: two DTCG layers, `seed.json` (accent, gray-tint, radius-base, density) and `alias.json`. Colors computed in OKLCH at build time by a custom Style Dictionary transform.
- Core color tokens (25 per mode):
  - background: `page`, `surface`, `raised`, `sunken`, `inverse`
  - text: `primary`, `secondary`, `tertiary`, `disabled`, `inverse`
  - icon: `primary`, `secondary`
  - border: `color-border`, `color-border-strong`, `color-focus-ring`
  - overlay: `hover`, `pressed`, `scrim` (light: black 4% / 8% / 40%; dark: white 6% / 10%, scrim black 60%)
  - accent: `color-accent`, `color-accent-muted`, `color-text-accent`, `color-icon-accent`, `color-text-on-accent`, `color-icon-on-accent`, `color-text-on-muted`
- Hue palette (8 hues x 4 tokens = 32): gray, red, orange, yellow, green, teal, blue, purple. Each hue: `color-<hue>`, `color-background-<hue>`, `color-border-<hue>`, `color-text-<hue>`. Icons use `color-text-<hue>`.
  - No separate data-viz tokens. Charts use `color-<hue>` via an exported `chartPalette` (7 hues, gray reserved for "other" / no data, red and green never adjacent).
  - `color-<hue>` is a solid for chart series, status dots, avatars. Never put text on it (the one exception is the status solids with their on-status tokens, see below). Badges and banners use `color-background-<hue>` + `color-text-<hue>` (4.5:1).
  - danger / success / warning are reference aliases to red / green / yellow.
- Non-color tokens: `border-width`, `radius-none/inner/element/container/page/full`, `size-element-sm/md/lg`, `size-target-min`, `font-size-input`, `duration-fast`, `ease-standard`, `shadow-low/med/high`, `font-size-*`, `font-weight-*`, `font-family-*`, grouped type roles like `heading-1-size/weight/leading`.
- Style: dark by default, monochrome base, sparing accent, 1px borders, `radius-element` 8px (pill is a `radius-base` preset), 4px grid, Geist + JetBrains Mono. Learn the spirit of xAI / Grok / Cursor, use none of their logos, fonts or assets.
- Accent generator: one seed in, 7 accent tokens out per mode. `color-accent` keeps the chosen color, lightness adjusted only to meet contrast. `color-text-accent` meets 4.5:1 on surface.
- `wolf lint`: errors on hardcoded hex and unknown token names; suggests the nearest alias, `--fix` replaces.
- Validation: run an Astryx-style token naming vibe test (5 agents, 10 prompts, 3 blind judges) plus `wolf lint --json` metrics.
- Investtal design system is company property: reference structure and naming only, copy no code.
- `gray-tint` is a 0..1 scale: grey chroma = `gray-tint` x 0.02 (0 = pure neutral; old raw chroma 0.005 = 0.25). `npx werewolf-ui theme`, the token build and the docs all use this scale.
- Accent rule: the seed stays exact unless it fails 3:1 against `color-background-page` (WCAG 1.4.11 non-text contrast, because `color-focus-ring` and button boundaries use the accent), or neither white nor `#0a0a0a` reaches 4.5:1 as `color-text-on-accent`. In either case only lightness is adjusted (hue kept, chroma clamped to sRGB).
- Charts: `chartPalette` order is red, blue, yellow, teal, green, orange, purple. The first 4 series have min dE2000 11.4 under protan / deutan / tritan simulation in both modes. Charts with more than 4 series must use direct labels or patterns.
- APCA: `apca-w3` is not used because of its license (W3/WCAG web use only, AGPL otherwise). `colorjs.io` (MIT) is used instead and gives identical Lc values.
- Docs language: English (Joey, 2026-10-04).
- Default `seed.accent` is `#111111` (Joey, 2026-10-04, PRs #9 and #11). Light keeps it exact with white text; dark inverts it to `color-text-primary` with `#0a0a0a` text (achromatic rule). Links must be underlined because dark text-accent equals text-primary. `#0091ce` is dropped.
- Business model (Joey, 2026-10-04): free core (tokens, CLI, MCP server). Pro sold as a one-time license key via a pre-sale landing page, $9 for the first 100 keys. If pre-sale demand misses the target within 30 days, stop building Pro.
- On-status foreground tokens (Chief of Staff + Designer, 2026-10-04): vibe test round 1 showed agents putting text on the danger solid for a Delete button in 5 of 5 naming variants, because no foreground token existed for it. Added `color-text-on-danger`, `color-icon-on-danger`, `color-text-on-success`, `color-icon-on-success`, `color-text-on-warning`, `color-icon-on-warning` per mode. Each is white or `#0a0a0a`, whichever contrasts more with its solid (same rule as `color-text-on-accent`), must reach 4.5:1, and icon equals text. Computed in `theme.mjs`, exposed as `_derived.status.<status>.on-solid`. The rule "never put text or icons on `color-<hue>`" stays for all 8 hues; the only exception is `color-danger`, `color-success` or `color-warning` paired with its own on-token. Color tokens per mode: 57 + 12 status aliases + 6 on-status = 75.
- Icons and fonts (Joey, 2026-10-04): the only icon pack is Phosphor Icons (MIT; React package `@phosphor-icons/react`). Fonts are Geist for UI text and JetBrains Mono for code and technical text, replacing Geist Mono. Both fonts are SIL OFL 1.1: commercial use, embedding and bundling are allowed; the font files may not be sold on their own, and the OFL text must ship with any bundled font files. Phosphor's MIT notice must ship with any copied icon code.
- Icon weight and size (Joey + Designer, 2026-10-04): Phosphor `regular` by default, `fill` only for selected or on states; no `thin`, `light`, `bold` or `duotone`. 16px in inputs and `sm`/`md` controls, 20px in `lg` controls and navigation, same across densities. Details in `DESIGN.md` 9.1.
- Desktop and mobile sizes (Joey + Chief of Staff + Designer, 2026-10-04): one size set for every screen, no per-breakpoint sizes. Touch (`@media (pointer: coarse)`) raises `size-element-md` to 44px and `size-element-lg` to 48px for every density and both themes; `sm` keeps its look and extends its hit area to the new `size-target-min` (24px mouse, 44px touch). New `font-size-input` (14px mouse, 16px touch) stops iOS Safari zooming on focus. Breakpoints only change layout and use Tailwind's defaults 640 / 768 / 1024px. In `werewolf.css` non-color tokens sit in one `:root` block so theme blocks cannot undo the touch values. Details in `DESIGN.md` 9.

## Open
- Pro pre-sale demand target for the 30-day check (Joey to set).
