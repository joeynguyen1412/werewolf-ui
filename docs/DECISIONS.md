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
  - `color-<hue>` is a solid for chart series, status dots, avatars. Never put text on it. Badges and banners use `color-background-<hue>` + `color-text-<hue>` (4.5:1).
  - danger / success / warning are reference aliases to red / green / yellow.
- Non-color tokens: `border-width`, `radius-none/inner/element/container/full`, `size-element-sm/md/lg`, `duration-fast`, `ease-standard`, `shadow-low/med/high`, `font-size-*`, `font-weight-*`, `font-family-*`, grouped type roles like `heading-1-size/weight/leading`.
- Style: dark by default, monochrome base, sparing accent, 1px borders, `radius-element` 8px (pill is a `radius-base` preset), 4px grid, Geist + Geist Mono. Learn the spirit of xAI / Grok / Cursor, use none of their logos, fonts or assets.
- Accent generator: one seed in, 7 accent tokens out per mode. `color-accent` keeps the chosen color, lightness adjusted only to meet contrast. `color-text-accent` meets 4.5:1 on surface.
- `wolf lint`: errors on hardcoded hex and unknown token names; suggests the nearest alias, `--fix` replaces.
- Validation: run an Astryx-style token naming vibe test (5 agents, 10 prompts, 3 blind judges) plus `wolf lint --json` metrics.
- Investtal design system is company property: reference structure and naming only, copy no code.

## Open
- "Commercial" meaning: paid license/subscription (needs auth + billing in v1) or public portfolio product.
- Docs language: English primary? (Writer's question)
- Reserve npm org `@werewolf-ui` (Joey must sign in to npm himself).
