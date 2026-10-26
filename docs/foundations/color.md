# Color

Werewolf colors are role tokens. Pick the token by what the color does, not by how it looks. Never write a hex, rgb or oklch value in a component. If no token fits, stop and ask instead of hardcoding; `npx werewolf-ui lint` will flag it.

## Core tokens

| Role | Tokens | Use for |
| --- | --- | --- |
| Background | `color-background-page`, `-surface`, `-raised`, `-sunken`, `-inverse` | App canvas, cards, popovers, menus and form fields, wells, inverted blocks |
| Background (states) | `color-background-disabled`, `color-background-material-thin`, `-thick`, `-refract`, `-clear` | Disabled controls, and the see-through fills of the material levels, used only through the material-* utilities |
| Text | `color-text-primary`, `-secondary`, `-tertiary`, `-disabled`, `-inverse` | Body and headings, supporting text, hints, disabled labels, text on inverse |
| Icon | `color-icon-primary`, `color-icon-secondary`, `color-icon-disabled` | Icons next to primary or secondary text, icons in disabled controls |
| Border | `color-border`, `color-border-strong`, `color-border-control`, `color-border-material-edge`, `color-focus-ring` | Dividers and outlines, emphasized outlines and resting form field edges, form field edges on hover (3:1), the material edge highlight, keyboard focus |
| Overlay | `color-overlay-hover`, `color-overlay-pressed`, `color-overlay-scrim` | Hover and pressed states on neutral fills, dimming behind dialogs |
| Overlay on solids | `color-overlay-hover-on-accent`, `color-overlay-pressed-on-accent`, and the same for `danger`, `success`, `warning`, `info` | Hover and pressed on those solids |
| Gloss on solids | `color-overlay-highlight-on-accent`, `color-overlay-shade-on-accent`, and the same for `danger` | The sheen and inner edges of the glossy Button variants |
| Glass highlight | `color-overlay-highlight-on-material` | The lighter top side of the material border |
| Accent | `color-accent`, `color-accent-muted`, `color-text-accent`, `color-icon-accent`, `color-text-on-accent`, `color-icon-on-accent`, `color-text-on-muted` | Primary actions, selected states, links |

`color-accent` always reaches at least 3:1 against the page and surface backgrounds, because focus rings and button outlines use it. If the chosen seed is too light or too dark for a mode, the theme generator adjusts its lightness in that mode only and reports the change.

Gray and near-black accents work differently. If the seed is achromatic (OKLCH chroma below 0.02, which includes grays tinted by `gray-tint`) and it is below 3:1 against the page in a mode, the generator inverts it instead of adjusting its lightness. In that mode `color-accent` takes the exact value of `color-text-primary`, so it follows `gray-tint`, and `color-text-on-accent` and `color-icon-on-accent` become whichever of white or `#0a0a0a` contrasts more with it. A `#111111` seed stays `#111111` with white labels in light mode and becomes a near-white button with `#0a0a0a` labels in dark mode, instead of a muddy mid-gray. The generator reports which path it took for each mode as `exact`, `lightness-adjusted` or `inverted`. Chromatic seeds are not affected.

When the accent is inverted, `color-text-accent` is close to or the same as `color-text-primary`, so links cannot be told apart from body text by color. Always underline links and other inline accent text, and don't use color alone to show that something is a link or is selected.

Hover and pressed have no colors of their own. Layer `color-overlay-hover` or `color-overlay-pressed` on top of the element's normal background. On `color-accent`, `color-danger`, `color-success`, `color-warning` and `color-info`, layer that solid's own `color-overlay-hover-on-<solid>` or `color-overlay-pressed-on-<solid>` instead: the generic layers barely show on a near-white or near-black solid. The generator picks white or black for each one so the change is visible and the label keeps 4.5:1.

The glossy Button variants put a sheen on `color-accent` or `color-danger`: `color-overlay-highlight-on-<solid>` at the top and `color-overlay-shade-on-<solid>` at the bottom. The generator keeps the label at 4.5:1 across the sheen, so a layer can be fully transparent. Use them only through the Button variants (on web, the `gloss-on-<solid>` utility), never as a fill.

Disabled controls use `color-background-disabled` with `color-text-disabled` and `color-icon-disabled`, for every variant. They must also be non-interactive.

Glass layers use the material levels, always through one utility: `material-thin` for bars (header, nav bar, tab bar), `material-thick` for sheets, popovers, dialogs and menus, `material-refract` for fixed-size elements only, `material-clear` for see-through showcase glass over Werewolf colors. The utility draws the fill, the backdrop blur and saturation, the edge and top highlights, and the solid fallbacks. Each fill's alpha is the lowest, rounded up to 0.05, at which `color-text-primary` and `color-text-secondary` keep 4.5:1 over a pure black and a pure white backdrop, blur not counted. Use only primary and secondary text on glass. `material-clear` is solved over the page backgrounds, every hue and their mixes instead, so it carries primary text only and never sits on photos, video or user content. Don't put text on a fully transparent blurred layer.

## Hue palette

Nine hues: gray, red, orange, yellow, green, teal, blue, purple, pink. Each hue has exactly five tokens:

| Token | What it is |
| --- | --- |
| `color-<hue>` | Solid fill for status dots and avatars |
| `color-background-<hue>` | Soft background for badges, banners and tags |
| `color-border-<hue>` | Border for the same badges, banners and tags. 3:1 on every background |
| `color-text-<hue>` | Text and icons on `color-background-<hue>` |
| `color-text-on-<hue>` | Text on `color-<hue>`, for the solid Avatar fallback. White or near-black, 4.5:1 |

`danger`, `success`, `warning` and `info` come from red, green, yellow and blue. Their soft background, text and border are aliases of the hue: `color-text-danger` and `color-text-red` give the same value, so use whichever name reads better in context. The solids `color-success` and `color-warning` are aliases of `color-green` and `color-yellow`. The solids `color-danger` and `color-info` are red and blue darkened just enough for white text, so they are a little darker than `color-red` and `color-blue`.

## Chart colors

`color-chart-1` through `color-chart-8` name the chart series by role. Each value follows the hue at the same position in `chartPalette`, so the public chart names stay stable when the palette order changes. Use `chartPalette` to read the full series order. The chart aliases reuse hue values; they do not generate an independent set of colors. Series 1 reaches 3:1 against page and surface in both modes. Gray stays outside the series palette for "Other" and "No data".

## Status solids with text

The four status solids are the only solid colors besides the accent that take text or icons, and only with their own foreground token:

| Solid | Text | Icon |
| --- | --- | --- |
| `color-danger` | `color-text-on-danger` | `color-icon-on-danger` |
| `color-success` | `color-text-on-success` | `color-icon-on-success` |
| `color-warning` | `color-text-on-warning` | `color-icon-on-warning` |
| `color-info` | `color-text-on-info` | `color-icon-on-info` |

Each foreground is white or `#0a0a0a`, whichever has the higher contrast on that solid in that mode, the same rule as `color-text-on-accent`. The build fails if it is below 4.5:1. On `color-danger` and `color-info` it is always white: the generator darkens those solids (lightness only, the hue stays) to the lightest step where white reaches 4.5:1, and the build fails if it isn't white. Icon and text tokens have the same value. Use them for buttons filled with a status solid, such as a Delete button. Badges and banners still use `color-background-<hue>` with `color-text-<hue>`.

## Do

- Build a badge or banner from `color-background-<hue>` with `color-text-<hue>` and, if it needs an outline, `color-border-<hue>`. This pair is guaranteed to reach 4.5:1.
- Use `color-text-<hue>` for icons in a hue. There is no separate icon token per hue.
- Use `color-text-on-accent` for labels on an accent button, and `color-text-on-muted` for strong text on `color-accent-muted`.
- Use `color-text-on-danger` and `color-icon-on-danger` for the label and icon of a button filled with `color-danger`. Same for success, warning and info.
- Color charts with `chartPalette`, which returns `color-chart-1` through `color-chart-8` in the order teal, yellow, red, purple, green, orange, blue, pink. The chart role tokens follow the hue values in that order and skip gray.
- Use gray for "Other" and "No data" in charts.

## Don't

- Don't put text on `color-<hue>` unless it is `color-text-on-<hue>`, and don't put icons on a hue solid (no `color-icon-on-<hue>` exists). An avatar with initials uses `color-background-<hue>` with `color-text-<hue>` (soft), or `color-<hue>` with `color-text-on-<hue>` (solid, inside a Token or on a photo or gradient). `color-danger`, `color-success`, `color-warning` and `color-info` take their own `color-text-on-*` and `color-icon-on-*` tokens.
- Don't pair an on-status token with anything else: not with `color-red`, `color-green`, `color-yellow` or `color-blue`, not with another status solid, and not with `color-background-<status>`.
- Don't reorder `chartPalette` or pick chart colors by hand. The order keeps red and green apart and is checked for color blindness.
- Don't rely on color alone in a chart with more than 4 series. The first 4 colors stay distinguishable for all common types of color blindness. From the 5th series on they don't, so add direct labels or patterns.
- Don't create new color tokens or lighten and darken existing ones. If a design needs a color that isn't here, raise it instead.
