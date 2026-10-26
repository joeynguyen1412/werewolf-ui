# material-clear and liquid glass optics: design

Date: 2026-10-26. Status: asked by Joey (2026-10-26), pending review. Builds on [2026-10-09-material-design.md](2026-10-09-material-design.md).

## Goal

Joey asked for Werewolf glass to look like liquid glass. Three things hold it back today:

1. Transparency. The levels are solved so secondary text keeps 4.5:1 over pure black and pure white, which makes them 85 to 90% opaque. Little of the backdrop shows through.
2. Optics. The edge was an inner 1px line drawn with inset shadows.
3. Refraction. `material-refract` reads `--werewolf-refract-filter`, but nothing built the map, so it never bent anything.

## 1. New level: material-clear

| Level | Use for | Blur | Saturation | Tint | Opacity light / dark (default seed) |
| --- | --- | --- | --- | --- | --- |
| `material-clear` | See-through showcase glass over Werewolf colors: a floating tab bar, a hero or comparison card, a media control over an effect or hue fills | 6px | 2 | `color-background-raised` | 0.20 / 0.50 |

Contrast guarantee: `color-text-primary` keeps 4.5:1 over every page background (page, surface, raised, sunken), every hue (`color-<hue>` and `color-background-<hue>`) and every 50/50 sRGB mix of two of them. Mixes count because blur averages neighbouring colors and an average can be darker than both (luminance is not linear in sRGB). The alpha is the lowest such value on the 0.05 grid, solved in `theme.mjs` and checked in `theme.test.mjs` for every sample seed and gray-tint. A saturation of 2 was checked by hand against the same set (lowest ratio 4.80:1 light, 4.84:1 dark).

What it does not promise: anything over black, white, photos, video or user content. So:

- Primary text and icons only. No secondary or tertiary text.
- Never over images, video, maps or user content. Those use `material-thin` or `material-thick`.
- Same placement rules as the other levels: floating layers only, at most two glass layers on a screen.

## 2. Optics on every level

- ~~Specular rim and inner glow~~ (replaced the same day at Joey's review: the inner highlight did not look good). The edge is now a real 1px border around the element in `color-border-material-edge`, its top side in `color-overlay-highlight-on-material`. No inset highlight or glow. Fainter in light at Joey's review: edge white at 35%, top side 50% (was 60% and 80%). Dark stays at 12% and 16%. Earlier draft: a 135deg gradient in the transparent border, `color-overlay-highlight-on-material` at the top-left and bottom-right corners fading to `color-border-material-edge` and a faint middle. The fill is a padding-box image so the rim shows only in the border.
- Saturation: thin 1.6, thick 1.8, refract 2, clear 2 (was 1.2, 1.4, 1.8). Saturation leaves black, white and grays as they are, so the black and white guarantee of thin and thick holds.
- The solid fallbacks hide the border (`border-color: transparent`) and hand the edge back to `shadow-*`; forced colors paint it `CanvasText`.

## 3. Refraction

`refractMaterial(element, { bezel?, strength? })` in `registry/werewolf/lib/material.ts`:

- Builds a displacement map for the element's size and corner radius: inside a bezel (default a third of the shorter side, at most 32px) the backdrop is pulled inward along the edge normal, growing toward the edge (`t^1.5`); the flat middle stays still.
- Writes it to an `feImage` + `feDisplacementMap` SVG filter and sets `url(#id)` on `--werewolf-refract-filter`, which `material-refract` and `material-clear` add to their backdrop filter under `[data-material-refract]`.
- Rebuilds on resize (ResizeObserver, one frame), returns a cleanup, and does nothing outside Chromium-based engines or on the server.

## Out of scope

- Native outputs get the new tokens; how SwiftUI and Compose draw glass stays up to the platform.
- Components keep their current levels. Moving a component to `material-clear` is a separate change.
