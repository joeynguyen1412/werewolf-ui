# material (glass) tokens: design

Date: 2026-10-09. Status: approved by Chief of Staff (2026-10-09) with the answers in section 7; implemented in `feat/material`, pending review. Changes made at approval are marked "(approved 2026-10-09)".

## Goal

A `material` token group for floating layers that let the content behind them show through, blurred: bars, sheets, popovers, dialogs, menus and a few fixed-size controls. Three levels, named by the role they serve, each with a contrast guarantee that holds over any content behind it, a solid fallback, and an optional edge refraction (glass that bends the background at its edges) on fixed-size elements only.

This glass is deliberately less transparent than decorative glass, so text on it stays readable. The surface opacity of every level is the lowest value at which primary and secondary text keep 4.5:1 over a pure black and a pure white backdrop, rounded up. Blur is never counted as help.

## Scope

In (this PR):
- This spec.
- One entry in `docs/DECISIONS.md`.

Out (implementation PR, after approval):
- New tokens in `tokens/alias.json`, the solve in `packages/tokens/src/theme.mjs` and `derive.mjs`, the Tailwind utilities in `packages/tokens/src/tailwind.mjs`, token tests.
- The usage rules below in `DESIGN.md` (sections 5.8, 7.2, 12 and 15) and in `skills/werewolf-design/SKILL.md`.
- Component changes (Sheet, Popover, Dialog, DropdownMenu, a nav bar, a tab bar, a floating action button) and docs pages.

## 1. Levels

| Level | Use for | Backdrop blur | Saturation boost | Tint (surface token) | Surface opacity light / dark |
| --- | --- | --- | --- | --- | --- |
| `material-thin` | Header, nav bar, tab bar | 12px | 1.4 | `color-background-surface` | 0.90 / 0.85 |
| `material-thick` | Sheet, popover, dialog surfaces, menus | 20px | 1.6 | `color-background-raised` | 0.85 / 0.90 |
| `material-refract` | Fixed-size elements only: tab bar, floating action button, nav bar | 20px | 1.8 | `color-background-raised` | 0.85 / 0.90 |

- Blur has a hard cap of 20px. No level and no later variant goes above it: past 20px the cost on slower devices rises with little visible change. The thin blur is the same 12px as `blur-md`, so its token refers to `blur-md`.
- Saturation boost is a backdrop `saturate()` factor. It keeps the colors behind the glass alive after the tint has washed them out. It rises with the level because the thicker levels cover more of the backdrop. It does not change black, white or grays, so it never changes the contrast numbers below.
- Tint: the thin level is a bar that belongs to the page, so it takes `color-background-surface`. The thick and refract levels are floating layers and take `color-background-raised`, the same fill Sheet, Popover, Dialog and DropdownMenu use today. The refract level shares the thick tint because it renders exactly as `material-thick` wherever refraction is off.
- Every level has a 1px edge highlight, drawn as an inner border, and a subtle top highlight, a 1px lighter line along the top inner edge. Both are shared by all three levels (section 6 lists the tokens):
  - Edge highlight: white at 12% in dark (the value of the old glass edge), white at 60% in light.
  - Top highlight: white at 16% in dark, white at 80% in light.
  - Both sit inside the element, so they never add to its size. Neither carries text, so neither enters the contrast check.
- A level that casts a shadow (thick and refract, as floating layers) keeps the shadow rule: `shadow-med` for popovers and menus, `shadow-high` for sheets and dialogs, and `ring-1 ring-border` as the outer edge (DESIGN.md 15, rule 9). (approved 2026-10-09: `color-border-glass` is removed with the old glass recipe, so the ring is the plain one every shadowed layer uses.) The thin level is a bar and gets no shadow (rule 12).

## 2. Contrast guarantee

Glass sits over content nobody controls. For each level and theme the surface opacity is the minimum alpha of the tint at which both `color-text-primary` and `color-text-secondary` reach 4.5:1 against the tint composited over the worst-case backdrop. Both pure `#000000` and pure `#ffffff` are tested, and the opacity must pass both. Blur does not count as help: a blurred backdrop can still be a solid black or white area.

Testing only black and white is enough. Compositing is a weighted average per sRGB channel, and relative luminance rises with every channel, so the luminance of the composite over any backdrop lies between the black and white cases. At the opacities below, that whole range stays on one side of the text's luminance (darker than the text in dark, lighter in light), so the lowest ratio is always at one of the two ends.

Method: composite in sRGB from the token hex values, as a browser does, round each channel to 8 bits, take the WCAG 2 ratio, and step the alpha by 0.0001 until both texts pass over both backdrops. The opacity token is that minimum rounded UP to the next 0.05. Computed with the default seed (`tokens/seed.json`, accent `#111111`) from the built `dist/tokens/json/<mode>.json` on `origin/main` at `cdfe2c4`. The violet test seed (`tokens/fixtures/seed.violet.json`) gives the same rounded opacities.

| Theme | Level | Tint | Primary / secondary text | Exact minimum | Opacity | Primary over black / white | Secondary over black / white |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Light | `material-thin` | `color-background-surface` `#fafafa` | `#171717` / `#5d5d5d` | 0.8540 | **0.90** | 13.71 / 17.32 | 5.04 / 6.36 |
| Light | `material-thick` | `color-background-raised` `#ffffff` | `#171717` / `#5d5d5d` | 0.8373 | **0.85** | 12.70 / 17.93 | 4.66 / 6.58 |
| Light | `material-refract` | `color-background-raised` `#ffffff` | `#171717` / `#5d5d5d` | 0.8373 | **0.85** | 12.70 / 17.93 | 4.66 / 6.58 |
| Dark | `material-thin` | `color-background-surface` `#111111` | `#f5f5f5` / `#a4a4a4` | 0.8257 | **0.85** | 17.71 / 11.25 | 7.74 / 4.92 |
| Dark | `material-thick` | `color-background-raised` `#181818` | `#f5f5f5` / `#a4a4a4` | 0.8507 | **0.90** | 16.60 / 12.28 | 7.26 / 5.37 |
| Dark | `material-refract` | `color-background-raised` `#181818` | `#f5f5f5` / `#a4a4a4` | 0.8507 | **0.90** | 16.60 / 12.28 | 7.26 / 5.37 |

Ratios in the last two columns are at the rounded opacity. Secondary text is the binding pair everywhere: over black in light, over white in dark.

- The guarantee covers `color-text-primary` and `color-text-secondary` only. `color-text-tertiary` is a 3:1 role (DESIGN.md 13) and is not for text a user must read on glass.
- The opacities depend on the seed (`gray-tint` moves the greys). The implementation solves them at build time in `theme.mjs` (`solveMaterial`, which replaced the old glass solver), rounds up to 0.05, and checks them in `theme.test.mjs` for every sample seed, so a seed can never ship glass below 4.5:1.
- Saturation and refraction never lower these numbers: saturation leaves black and white as they are, and refraction only moves backdrop pixels around, so the backdrop is still somewhere between black and white.

## 3. Fallbacks

Each fallback swaps the glass for the level's solid surface token at full opacity: `color-background-surface` for thin, `color-background-raised` for thick and refract. The edge and top highlights are dropped with it.

```css
/* No backdrop blur in this browser: go solid. */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .material-thin { background-color: var(--color-background-surface); }
  .material-thick, .material-refract { background-color: var(--color-background-raised); }
}

/* An extra, not the main fallback: some browsers do not support this query at all. */
@media (prefers-reduced-transparency: reduce) {
  /* same solid fills, backdrop-filter: none */
}

/* Forced colors: solid system colors and a system border. */
@media (forced-colors: active) {
  .material-thin, .material-thick, .material-refract {
    background-color: Canvas;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    border: 1px solid CanvasText;
    box-shadow: none;
  }
}
```

- `@supports` is the real fallback. The `backdrop-filter` and `-webkit-backdrop-filter` forms are both tested and both written on every level, because one engine still needs the prefix.
- `prefers-reduced-transparency: reduce` also goes solid, but it is only an extra: Safari, including on iPhone, does not support the query, so nothing may rely on it.
- Forced colors: solid `Canvas` fill and a 1px `CanvasText` border, no blur, no highlights, no shadow. (approved 2026-10-09) The utilities always carry a transparent 1px border, so forced colors have an edge to paint.

## 4. Refraction

`material-refract` adds glass that bends the background at its edges. It is drawn with an SVG displacement filter (`feDisplacementMap` fed by a displacement map image) referenced from `backdrop-filter` with `url(#id)`, together with the level's blur and saturation.

Support: Chromium-based browsers only. Safari, including on iPhone, does not render an SVG filter in `backdrop-filter`. Firefox does not render it either, but can still report `@supports` as true for `url()` in `backdrop-filter`, which would leave a transparent hole with no blur and no tint.

So refraction is never switched on through `@supports`:
- Default rendering, in every browser: exactly the `material-thick` visuals (20px blur, its tint and opacity) plus the edge highlight. The `material-refract` utility on its own draws only this.
- On: a small runtime check in JavaScript confirms a Chromium engine (`navigator.userAgentData` exists and its `brands` list a Chromium entry) and that `CSS.supports('backdrop-filter', 'blur(1px)')` is true, then sets `data-material-refract` on the root element. Only `[data-material-refract] .material-refract` adds the displacement filter. If the check fails, throws or has not run yet, nothing changes and the element stays at the thick visuals.
- Off again under forced colors and `prefers-reduced-transparency: reduce`, where the element goes solid as in section 3.
- It is progressive enhancement: no layout, text or contrast depends on it, and the contrast table above already holds with it on.

Fixed-size elements only. The displacement map must match the element's size and corner radius, so refraction goes only on elements with a fixed size and radius: a tab bar, a floating action button (`size-element-lg`), a nav bar. Never on an element that resizes, reflows with its content or animates its size; a mismatched map warps the edge in the wrong place. Those elements use `material-thick` instead.

Performance: before the implementation PR merges, the material levels must be checked for scroll and animation smoothness on an older iPhone. (approved 2026-10-09) Before refraction is used in any component, a manual check of scrolling and animation on an older iPhone and on a low-end Android phone is required; the tokens PR ships the refraction switch but no component uses it yet.

## 5. Usage rules

These go into `DESIGN.md` and `skills/werewolf-design/SKILL.md` in the implementation PR:

1. At most 2 glass layers visible on a screen at once.
2. Never glass inside long scrolling lists or on list rows.
3. Glass only on floating and overlay layers (bars, sheets, popovers, dialogs, menus, a floating action button). Never on the page background or on cards.
4. No glass on glass for surfaces that carry text beyond the 2-layer cap.
5. Users who ask for reduced motion get no animated highlight: any moving highlight sits behind `motion-safe:`; the static edge and top highlights stay.
6. Refraction only on fixed-size elements (section 4). Anything that resizes or animates its size uses `material-thick`.
7. Text on glass uses `color-text-primary` or `color-text-secondary` only (section 2).

## 6. Token names (proposal)

Property first, then the role, then the variant (DESIGN.md 12), so the user-facing words `material-thin` and the others come after the property prefix, the way `blur-lg` reads. One new property prefix is needed: `saturate-`. (approved 2026-10-09: no `opacity-material-*` tokens ship; the alpha is solved at build time and baked into the `color-background-material-*` colors, so it follows the palette.)

| Token | Type | Light | Dark | Notes |
| --- | --- | --- | --- | --- |
| `blur-material-thin` | dimension | 12px | 12px | Refers to `blur-md` |
| `blur-material-thick` | dimension | 20px | 20px | New value, under the 20px cap |
| `blur-material-refract` | dimension | 20px | 20px | Refers to `blur-material-thick` |
| `saturate-material-thin` | number | 1.4 | 1.4 | New prefix `saturate-` |
| `saturate-material-thick` | number | 1.6 | 1.6 | |
| `saturate-material-refract` | number | 1.8 | 1.8 | |
| `color-background-material-thin` | color | `#fafafae6` | `#111111d9` | `color-background-surface` at the solved alpha |
| `color-background-material-thick` | color | `#ffffffd9` | `#181818e6` | `color-background-raised` at the solved alpha |
| `color-background-material-refract` | color | `#ffffffd9` | `#181818e6` | Refers to `color-background-material-thick` |
| `color-border-material-edge` | color | `#ffffff99` | `#ffffff1f` | 1px inner edge highlight, all levels |
| `color-overlay-highlight-on-material` | color | `#ffffffcc` | `#ffffff29` | Top highlight, all levels; named like `color-overlay-highlight-on-accent` |

Light and dark hex values are the default seed. The fallback solids are the existing `color-background-surface` and `color-background-raised`; no new token.

Tailwind utilities, one class per level that draws the whole recipe, like `gloss-on-accent` does today:
- `material-thin`, `material-thick`, `material-refract`: the tinted fill, `backdrop-filter` and `-webkit-backdrop-filter` with the level's blur and saturation, the inner edge highlight and the top highlight as inset shadows, and the fallbacks of section 3.
- `material-refract` adds the displacement filter only under `[data-material-refract]` (section 4).
- Native: SwiftUI and Compose get the tokens (colors, blur as a dimension, saturation as a number). How each platform renders blur is up to the platform, as for `blur-*` today. Refraction is web only.

Color tokens per mode would grow by 5 (3 backgrounds, 1 border, 1 overlay).

## 7. Answers (Chief of Staff, 2026-10-09)

1. `material-thick` replaces the old glass recipe. `color-background-glass` and `color-border-glass` are removed, every consumer moves to the `material-*` utilities, and `blur-lg` stays only for the blurred Image placeholder.
2. Saturation stays 1.4 / 1.6 / 1.8.
3. The manual performance check before refraction is used in components covers an older iPhone and a low-end Android phone.
4. No `opacity-material-*` tokens. Only the color tokens ship, with the alpha baked in and solved at build time in `theme.mjs`.
