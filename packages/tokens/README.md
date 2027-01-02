# @werewolf-ui/tokens

Builds Werewolf tokens from two DTCG files:

- `tokens/seed.json`: the user's choices (`accent`, `gray-tint`, `radius-base`). `npx werewolf-ui theme` (local alpha, shipped in PR #124) persists requested consumer seed values and the configured stylesheet together. `density` was removed on 2026-10-10: `build()` throws if a seed still sets it, since control height now comes from each component's `size` prop.
- `tokens/alias.json`: the public role names. Every value is a reference, never a raw value.

Pipeline: seed -> `_derived` (internal, per mode, computed in OKLCH by `src/derive.mjs`) -> alias -> outputs. `_derived` never ships.

```bash
npm run build:tokens                      # uses tokens/seed.json
node packages/tokens/src/build.mjs --seed tokens/fixtures/seed.violet.json --out dist/tokens
npm test
```

Outputs in `dist/tokens/`:

| Path | What |
| --- | --- |
| `web/werewolf.css` | CSS variables. Dark on `:root`, light under `[data-theme="light"]` |
| `web/tailwind.css` | Tailwind v4: the same variables plus `@theme` utilities that point at them, with the same `:root` / theme / `pointer: coarse` split as `werewolf.css` (`src/tailwind.mjs`) |
| `json/*.tokens.json`, `json/werewolf.resolver.json` | Design Tokens 2025.10 export (`base.tokens.json`, `light.tokens.json`, `dark.tokens.json`, `touch.tokens.json`) and resolver (`werewolf.resolver.json`) read by `readBuiltTokens` (for CLI, MCP, docs) |
| `ios/Werewolf<Mode>.swift` | SwiftUI `Color` / `CGFloat` constants plus `chartPalette` of `colorChartN` values |
| `android/Werewolf<Mode>.kt` | Compose `Color` / `dp` / `sp` constants plus `chartPalette` of `colorChartN` values |

Naming: path segments joined with `-`, `$root` dropped (`color.border.$root` -> `color-border`). Native names are camelCase (`colorBorder`).

## Portable writer (A3, shipped in PR #119)

`writeTokens({seed,alias,out,platforms})` is exported through the private
workspace's `./write` entry point. It consumes a validated plain seed and
parsed alias data supplied by the caller; chart order comes from
`alias.color.chart`. It has no default paths
into the repository. `platforms` must be a non-empty unique subset of `web`,
`ios`, `android`; `out` is an explicit directory path. The result is
`{out,files}`, with sorted relative artifact paths. All five DTCG JSON export
files are included for every platform selection. It does not remove existing
files from unselected platforms.

The writer validates data and formats both modes before writing. Malformed data
or failed engine checks create no output; filesystem failures during writing
can leave partial output. The existing repository `build({seedPath,out})`
wrapper retains its defaults, all-platform output and return value. Output
hashes for the default and violet seeds are captured from main at `388d6b1` and
checked for all ten files, restoring only the five approved E1 native touch
constants before comparing native snapshots. All other bytes remain identical.
E1 renderTokens({seed,alias,platforms}) (shipped in #134) returns sorted
{path,content} artifacts without writing. Core renderTokens validates seed
choices against the selected manifest. The CLI stages these artifacts through
its existing root-confined transaction.

## Status
- Color math: `src/theme.mjs` (the Designer's theme generator) feeds `deriveColors` in `src/derive.mjs`, which has the same input and output shape as the old stub. Rules:
  - All math is in OKLCH and every color stays inside sRGB. `gray-tint` is 0..1 and grey chroma = `gray-tint x 0.02`.
  - Text must reach 7:1 / 4.5:1 / 3:1 on surface (primary / secondary / tertiary).
  - `color-accent` keeps the seed when the seed is >= 3:1 on the page and white or `#0a0a0a` reaches 4.5:1 on it (the higher ratio wins). Otherwise only lightness changes.
  - Exception: an achromatic seed (OKLCH chroma < 0.02, which includes `gray-tint` greys) that is below 3:1 on a mode's page is inverted instead. `color-accent` becomes that mode's `color-text-primary` and on-accent takes the higher of white / `#0a0a0a`. `generateTheme().accentInfo[mode].strategy` reports `exact`, `lightness-adjusted` or `inverted`. When inverted, `color-text-accent` matches `color-text-primary`, so links need an underline.
  - `color-text-accent` and `color-text-<hue>` need >= 4.5:1 and APCA Lc >= 60 on surface and on their muted / background color. `color-text-on-muted` needs >= 7:1.
  - Hue solids follow the accent rule (fixed hues: red 25, orange 50, yellow 85, green 150, teal 190, blue 255, purple 300).
  - Only the status solids get a foreground: `color-text-on-danger|success|warning` and `color-icon-on-*` (same value) are white or `#0a0a0a`, whichever contrasts more with `color-danger|success|warning`, and must reach 4.5:1. The 8 hue solids still take no text.
  - Color tokens per mode: 26 core + 45 hue (9 hues x 5) = 71, plus 12 status aliases and 6 on-status tokens = 89, plus 12 for disabled, glass and the hover/pressed overlays on accent and status solids = 101, plus 4 gloss layers (highlight and shade on accent and danger) = 105, plus the info set = 113. The 2 glass colors were replaced by 5 material colors on 2026-10-09: 116. Eight chart role aliases, eight matching soft background aliases and the white chart marker border bring the current total to 133.
  - Solid overlays: white or black at the lowest alpha that moves the solid by OKLCH L 0.05 (hover) / 0.10 (pressed) with its on-color still at 4.5:1. Glass (material levels): surface (thin) or raised (thick, refract) at the lowest alpha, rounded up to 0.05, where primary and secondary text keep 4.5:1 over black and white. No opacity tokens; the alpha lives in the colors.
  - Gloss layers (glossy Button): white highlight and black shade on accent and danger, each at the highest alpha up to 0.2 where the on-color keeps 4.5:1, also under that solid's hover and pressed; 0 when none does. Top and bottom must differ by OKLCH L >= 0.05; when they don't at 0.2, the cap rises up to 0.3.
  - APCA comes from `colorjs.io` (MIT).
  - `deriveColors` throws if any check fails.
- `radius-base` takes a preset (`sharp`, `default`, `round`, `pill`, square to round) or a px value. Preset steps (inner / element / container / page, px): `sharp` 2/4/6/8, `default` 6/12/16/20, `round` and `pill` 6/24/20/28; `full` is 9999. `round` and `pill` differ only in corner smoothing: `round` eases its corners (`corner-smoothing` 0.6), `pill` keeps them circular (`corner-smoothing` 0), and so does `sharp`. Their element step is half the tallest element (`size-element-xl`, 48px on touch), so every element is fully round and a taller box keeps a finite corner. `radius-inner` is capped at 6px for every seed. `radius-item` is derived from the container step: `max(container - 5, 0)` (`sharp` 1, `default` 11, `round` and `pill` 15), for rows inside a `p-xs` container with a 1px border.
- Non-color values (radius steps, sizes, type scale, shadows) are drafts on a 4px grid, pending Designer sign-off.
- Element sizes are one ladder for every seed (`deriveScales` and `TOUCH` in `src/derive.mjs`). The touch values are emitted as one `@media (pointer: coarse)` block at the end of `werewolf.css`, `dark.css`, `light.css` and `tailwind.css`:

  | Token | Mouse | Touch |
  | --- | --- | --- |
  | `size-element-sm` | 28px | 28px (hit area via `size-target-min`) |
  | `size-element-md` | 32px | 36px |
  | `size-element-lg` | 36px | 44px |
  | `size-element-xl` | 44px | 48px |
  | `size-target-min` | 24px | 44px |
  | `font-size-input` | 14px | 16px |

  E1 (shipped in #134) uses the touch column for Swift and Compose, including
  font-size-input 16, as Joey decides on 2026-10-13. Native dimensions keep
  points in Swift, dp for controls/targets and sp for input text in Compose.
  JSON retains the mouse base maps; web CSS also carries the touch overrides.
  Native components are generated from the specs and installed with
  `init --platform` and `add --platform`. See the CLI README for platform
  export, seed preservation and conflict/rollback behavior.
- `color.chart` order (`color.chart.1` through `color.chart.8`) comes from the CVD / CIEDE2000 analysis in `theme.mjs`: orange, blue, green, pink, yellow, teal, purple, then red reserved for series 8 (Joey, 2026-10-16). Pink participates in the greedy pool. `color-chart-1` through `color-chart-8` are public aliases for those ordered hue solids; `chartPalette` returns the role names in the same order. Series 1 is never red (`CHART_NOT_FIRST`) and must reach WCAG 3:1 on the page and surface backgrounds in both modes (`CHART_FIRST_MIN_CONTRAST`), so teal, green and orange take a lower light-mode lightness (`HUES_LIGHT_L`) and yellow is never series 1. The first 4 series reach dE00 >= 10.1 under protan, deutan and tritan simulation in both modes (tested >= 10). Series 5-8 fall to 4.57 / 4.42 / 1.45 / 4.72, so charts with more than 4 series need labels or patterns.
- Native token files carry shadow layers and easing curves. Colors are sRGB; Display P3 output is not done yet.
