# @werewolf-ui/tokens

Builds Werewolf tokens from two DTCG files:

- `tokens/seed.json`: the user's choices (`accent`, `gray-tint`, `radius-base`, `density`). `wolf theme` writes only this file.
- `tokens/alias.json`: the public role names. Every value is a reference, never a raw value.

Pipeline: seed -> `_derived` (internal, per mode, computed in OKLCH by `src/derive.mjs`) -> alias -> outputs. `_derived` never ships.

```bash
npm run build:tokens                      # uses tokens/seed.json (fails while accent is TBD)
node packages/tokens/src/build.mjs --seed tokens/fixtures/seed.violet.json --out dist/tokens
npm test
```

Outputs in `dist/tokens/`:

| Path | What |
| --- | --- |
| `web/werewolf.css` | CSS variables. Dark on `:root`, light under `[data-theme="light"]` |
| `json/<mode>.json` | Flat `name -> value` map plus `chartPalette` (for CLI, MCP, docs) |
| `ios/Werewolf<Mode>.swift` | SwiftUI `Color` / `CGFloat` constants plus `chartPalette` |
| `android/Werewolf<Mode>.kt` | Compose `Color` / `dp` / `sp` constants plus `chartPalette` |

Naming: path segments joined with `-`, `DEFAULT` dropped (`color.border.DEFAULT` -> `color-border`). Native names are camelCase (`colorBorder`).

## Status
- The color math in `derive.mjs` is a stub so the pipeline runs end to end. The Designer's theme generator replaces `deriveColors` with the same input and output shape.
- `radius-base` takes a preset (`sharp`, `default`, `pill`) or a px value. Preset steps are drafts.
- Non-color values (radius steps, sizes, type scale, shadows) are drafts on a 4px grid, pending Designer sign-off.
- `tokens/chart-palette.json` order is a draft pending the colorblind / deltaE check.
- Shadows and easing are web only in v1. Colors are sRGB; Display P3 output is not done yet.
