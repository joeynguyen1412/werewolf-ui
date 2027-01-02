# DESIGN.md

The design source of truth for Werewolf. It says what each token is for, how values are generated, and which rules every component and every agent must follow. Operational rules for agents (commands, workflow, status) are in [AGENTS.md](AGENTS.md). The dated decision log is kept privately by the maintainer.

Owner: Joey (product designer). Checked against `main` at `3bc731b` (2026-10-04).

How to read values in this file:
- **Shipped** values come from the code on `main` (`packages/tokens/src/theme.mjs`, `derive.mjs`) and the built output.
- **Draft** values are on `main` but still waiting for designer sign-off. Use them, but do not treat them as final.
- **Pending** or **Planned** items are not on `main`.
- Example colors are built from the test fixture `tokens/fixtures/seed.violet.json` (accent `#7c5cff`, gray-tint 0.25, radius 8px) unless a section says otherwise. They are examples of the generator's output, not fixed brand values. Your theme comes from your own seed.

## 1. Principles

1. **Role over look.** Pick a token by what the color or size does (`color-text-secondary`), never by how it looks (`gray-500`). There are no public numeric ramps.
2. **Agents first.** Names must be guessable by an agent that has never seen the system. A missing or unclear token makes agents hardcode values, so naming is tested (vibe test) and gaps are treated as bugs.
3. **One seed, full theme.** Three choices (accent, gray tint, radius) generate every value for dark and light mode. Users theme by changing the seed, not by overriding tokens one by one.
4. **Contrast is built in.** The generator checks every text and boundary pair and refuses to build a theme that fails. Accessibility is not a manual review step.
5. **Neutral JSON is the source.** DTCG token files (and later component specs) drive web, iOS, Android, docs and the playground. No platform owns the truth.
6. **Restraint.** One accent, used sparingly. Structure comes from borders and spacing, not from color, gradients or heavy shadows. One exception (approved 2026-10-14): the glossy Button variants (5.6) may raise the one main action of a view with a sheen and a shadow. A tactile exception (2026-11-15, pending review): knobs, thumbs, selected segments and neutral keys take a bevel, and their rails a recessed inner shadow (5.6, 7.1). A second exception (2026-10-21): the docs homepage may show decorative effects loaded from the Pro zone, under the Pro effects rules, and the docs site footer may sit on the Pro aurora on every page.

## 2. Visual direction

Minimal and modern.

- **Dark-first here, the app's choice elsewhere.** This site is dark first; each app picks light, dark or system for `:root` and gets both modes. Dark page is near black (`#0a0a0a` at gray-tint 0; OKLCH L 0.145). Light page is white.
- **Monochrome base.** Greys carry the interface. `gray-tint` can add a little of the accent hue to the greys (0 = pure neutral).
- **Single restrained accent.** For primary actions, selection, links and focus. Not for decoration or large fills.
- **1px borders** (`border-width`) define structure. Prefer a border over a shadow.
- **No or minimal shadows.** Shadows are only for floating layers (menus, popovers, dialogs). Cards on the page use a border.
- **Moderate radius by default** (`radius-element` 12px, eased corners). Pill is an opt-in preset, not the default look.
- **Type:** Geist for UI text and Kbd shortcut hints, JetBrains Mono for code, technical labels and numbers in tables. The docs site display titles use Werewolf Dot, the system's own dot-matrix face drawn on the logo grid (2026-12-05, replacing the 2026-10-22 face; docs site only, not a token; see 10). Geist and JetBrains Mono are SIL OFL 1.1; Werewolf Dot is MIT. Kbd uses compact 12px UI text, 16px (`sm`) or 20px (`md`) height and minimum width, horizontal `spacing-xs` padding and no block padding. These static hints use the numeric size scale, like Badge, rather than control heights.
- **Icons:** Tabler Icons (MIT) in the docs and registry. The system does not depend on any one icon set: consumers can use any icon set or icon font.
- **4px grid** for sizes and spacing.

## 3. Theming with the seed

`tokens/seed.json` holds the only user choices. The local alpha command `npx werewolf-ui theme --accent "<hex>"` (B4, shipped in #124) changes only requested consumer seed values and regenerates the configured stylesheet. Both files commit together with rollback on failure; seed metadata and omitted choices survive. It does not change the repository default seed.

| Seed | Type | Allowed values | What it changes | Value on `main` |
| --- | --- | --- | --- | --- |
| `accent` | color | DTCG sRGB color object (`components`, `hex` matching `components`); CLI and MCP take a 3 or 6 digit hex | All 7 accent tokens, `color-focus-ring`, and the hue of the greys when `gray-tint` > 0 | `#111111` |
| `gray-tint` | number | 0 to 1. Grey chroma = `gray-tint` x 0.02 | Chroma of every neutral background, text, icon and border, and of the gray hue | `0` |
| `radius-base` | dimension | `{ value, unit: "px" }` with preset in `$extensions["dev.werewolf-ui"].preset`; CLI and MCP take `sharp`, `default`, `round`, `pill`, or a plain decimal px string like `"6px"` | The radius scale (section 8) | `default` (`14px`) |

`density` was removed from the seed on 2026-10-10: control height comes from each component's `size` prop (9). The build throws on a seed that still sets `density`.

Default accent: `#111111` (Joey, 2026-10-04, PRs #9 and #11). Not `#000000`, not a Tailwind v3 default. `#0091ce` was an earlier candidate and is dropped.

Black is achromatic (OKLCH chroma below 0.02), so the achromatic rule applies: in any mode where the seed fails 3:1 on the page, the accent becomes that mode's `color-text-primary` and text on it is white or `#0a0a0a`, whichever contrasts more. Light keeps `#111111` exact. Dark inverts to near white. Generated values (gray-tint 0):

| Token | Dark | Light |
| --- | --- | --- |
| `color-accent` | `#f5f5f5` (18.15:1 on page) | `#111111` (18.88:1 on page) |
| `color-accent-muted` | `#222222` | `#eeeeee` |
| `color-text-accent` | `#f5f5f5` | `#111111` |
| `color-text-on-accent` | `#0a0a0a` | `#ffffff` |
| `color-text-on-muted` | `#f5f5f5` | `#111111` |
| `color-focus-ring` | `#f5f5f5` | `#111111` |

Because `color-text-accent` equals `color-text-primary` in dark, links must be underlined. Color alone does not mark them.

## 4. Token architecture

- Format: DTCG (`$type`, `$value`, `$description`).
- Two public layers:
  - `tokens/seed.json`: user choices (section 3).
  - `tokens/alias.json`: the public role names. Every value is a reference. A test fails if any raw value appears.
- One internal layer: `_derived`, computed per mode at build time by `packages/tokens/src/derive.mjs` (colors come from `theme.mjs`, all math in OKLCH). `_derived` never ships.
- Build: Style Dictionary 5 with a custom name transform (`packages/tokens/src/build.mjs`).
- Name flattening: path segments joined with `-`, `$root` dropped. `color.border.$root` becomes `color-border`; `color.text.on-accent` becomes `color-text-on-accent`.
  - CSS: `--color-border`. Dark on `:root, [data-theme="dark"]`, light on `[data-theme="light"]`.
  - SwiftUI and Compose: camelCase, `colorBorder`, one type per mode (`WerewolfDark`, `WerewolfLight`).
  - Tailwind v4 (class naming approved by Joey, 2026-10-05): `web/tailwind.css` declares the same CSS variables (with the same `:root` / theme / `pointer: coarse` split as `werewolf.css`, so touch sizes hold in both themes) and registers utilities that point at them. A color class is the utility plus the token name without `color-` (`bg-background-surface`, `text-text-on-accent`, `border-border`), and each utility only knows the tokens made for its property. Tailwind's default palette and scales are cleared. Hover and pressed are the `overlay-hover` and `overlay-pressed` utilities, layered on the fill. Full rules: AGENTS.md, "Tailwind classes and components".
- Colors are sRGB hex in all outputs. Alpha colors are 8 digit hex on web, `opacity` in Swift, ARGB in Kotlin.
- CSS outputs include shadows and easing; the native token files carry them too.

## 5. Color

### 5.1 Core tokens (34 per mode)

Example values: violet fixture, dark / light.

| Token | Use for | Dark | Light |
| --- | --- | --- | --- |
| `color-background-page` | App canvas, the bottom layer | `#09090b` | `#f3f3f7` |
| `color-background-surface` | Cards, panels, table rows | `#141416` | `#fbfbff` |
| `color-background-raised` | Popovers, menus, dropdowns, toasts | `#1f1f22` | `#fefeff` |
| `color-background-sunken` | Wells, code blocks, the segmented Tabs track | `#050507` | `#e8e8ec` |
| `color-background-inverse` | Inverted surfaces such as tooltips | `#f1f1f5` | `#111114` |
| `color-text-primary` | Body text and headings | `#f1f1f5` | `#111114` |
| `color-text-secondary` | Supporting text, descriptions | `#939397` | `#58585b` |
| `color-text-tertiary` | Hints, metadata, placeholders (see 13) | `#707073` | `#7a7a7d` |
| `color-text-disabled` | Disabled labels only | `#47474a` | `#aaaaae` |
| `color-text-inverse` | Text on `color-background-inverse` | `#111114` | `#f1f1f5` |
| `color-icon-primary` | Icons next to primary text | `#f1f1f5` | `#111114` |
| `color-icon-secondary` | Icons next to secondary text | `#939397` | `#58585b` |
| `color-border` | Dividers, card and input outlines | `#222224` | `#ebebef` |
| `color-border-strong` | Emphasized outlines; the resting edge of form fields, checkboxes and radios (2026-10-20) | `#2e2e31` | `#dedee2` |
| `color-border-control` | Edge that identifies a control: Checkbox and Radio rings, the Slider thumb, the hover edge of form fields. 3:1 on page, surface, raised and sunken | `#6a6a6d` | `#858588` |
| `color-focus-ring` | Keyboard focus outline. Accent hue, adjusted in lightness if needed for 3:1 against every offset surface | `#7c5cff` | `#7c5cff` |
| `color-accent` | Primary buttons, selected states, checked controls | `#7c5cff` | `#7c5cff` |
| `color-accent-muted` | Subtle accent fill: selected row, active nav item | `#201d38` | `#edecff` |
| `color-text-accent` | Links and accent text on surface or accent-muted | `#b2adff` | `#704def` |
| `color-icon-accent` | Accent icons. Same value as `color-text-accent` | `#b2adff` | `#704def` |
| `color-text-on-accent` | Labels on `color-accent` | `#0a0a0a` | `#0a0a0a` |
| `color-icon-on-accent` | Icons on `color-accent` | `#0a0a0a` | `#0a0a0a` |
| `color-text-on-muted` | Strong text on `color-accent-muted` | `#cccaff` | `#5726cc` |
| `color-overlay-hover` | Layer over any fill on hover | `#ffffff0f` | `#0000000a` |
| `color-overlay-pressed` | Layer over any fill when pressed | `#ffffff1a` | `#00000014` |
| `color-overlay-scrim` | Dimming behind dialogs and sheets | `#00000099` | `#00000066` |
| `color-overlay-scrim-sheet` | Dimming behind a bottom Sheet, the lighter dim of the iOS system sheet. Web only | `#00000033` | `#00000033` |
| `color-background-well` | Form field fill, circular icon wells. Translucent, so it reads on any parent | `#ffffff0f` | `#0000000d` |
| `color-background-track` | Rail of Switch, Slider, Progress and segmented Tabs, with `shadow-inset`. Translucent, one step down from any parent | `#ffffff14` | `#00000012` |
| `color-background-knob` | Knob of Switch and Slider. 3:1 on `color-accent`; the Slider thumb adds a `color-border-control` ring | `#f6f6fa` | `#ffffff` |
| `color-background-seat-top` | Top stop of `surface-seat`, a lifted key (Button `secondary`) or selected segment. Near white in light, never pure white: native tells a seat from a white surface by its color | `#2c2c2f` | `#fefeff` |
| `color-background-seat-bottom` | Bottom stop of `surface-seat` | `#222225` | `#fafafd` |
| `color-background-picked-top` | Top stop of `surface-picked`, the picked row of a panel (List, RadioGroup card). Equals the seat in dark | `#2c2c2f` | `#f0f0f3` |
| `color-background-picked-bottom` | Bottom stop of `surface-picked`. Equals its top stop in light, so the row is flat | `#222225` | `#f0f0f3` |
| `color-accent-hot` | Bright core of an accent signal: the RadioGroup dot, the Slider pip, the field caret | `#c5c3ff` | `#8670ff` |
| `color-accent-deep` | Dark start of `surface-heat-track` (Switch on, Slider range, Progress fill) | `#2c1a6a` | `#3b2686` |

Do:
- Stack backgrounds in order: page, then surface, then raised for floating layers. Form fields sit on `color-background-well` with a `color-border-strong` edge, so they read inside a Card too; use sunken for code blocks.
- Stack layers with the z-index tokens only (Joey, 2026-10-15): `z-index-base` 0, `z-index-sticky` 10 (sticky headers, sidebar bars, BottomNav), `z-index-overlay` 20 (scrim and content of Dialog, AlertDialog, Sheet), `z-index-popover` 30 (Popover, DropdownMenu, Select, HoverCard, ContextMenu), `z-index-toast` 40, `z-index-tooltip` 50 (Tooltip and the focused skip link). Classes `z-sticky`, `z-overlay`, `z-popover`, `z-toast`, `z-tooltip`; never `z-50`. A layer that opens from inside another sits above it. The Tabs indicator (`-z-1` under its label) is the one local exception. Web only, not in Swift or Kotlin.
- Cards are borderless `surface-panel`; inputs keep a `color-border-strong` edge. A floating layer keeps its border (and `shadow-med` or `shadow-high`): in light mode `raised` sits a hair above the page.
- Use `color-text-on-accent` and `color-icon-on-accent` on accent buttons. Never assume white.
- Use `color-focus-ring` for every keyboard focus outline.

Don't:
- Don't use `color-accent` as a large background or for decoration.
- Don't put `color-text-accent` on `color-accent` (use `color-text-on-accent`).
- Don't use `color-text-disabled` for anything that is not disabled.
- Don't mix layers out of order (raised inside sunken, surface on raised).

### 5.2 Hue palette (9 hues x 5 tokens = 45 per mode)

Hues: gray, red, orange, yellow, green, teal, blue, purple, pink. Each hue has exactly five tokens. Icons use `color-text-<hue>`; there is no `color-icon-<hue>`.

| Token | What it is | Use for |
| --- | --- | --- |
| `color-<hue>` | Solid fill | Status dots, solid avatars, source value for its chart role alias |
| `color-text-on-<hue>` | Text on the solid | Initials on a solid avatar (Token, photo or gradient behind) |
| `color-background-<hue>` | Soft fill | Badges, banners, tags, initial avatars |
| `color-border-<hue>` | Border | Outline of the same badges, banners, tags |
| `color-text-<hue>` | Text and icons | On `color-background-<hue>` or on surface |

Values (dark / light). Hue values do not depend on the accent (any seed gives the same values). Gray depends on `gray-tint` and the accent hue; the gray row below is the violet fixture (gray-tint 0.25).

| Hue | `color-<hue>` | `color-background-<hue>` | `color-border-<hue>` | `color-text-<hue>` |
| --- | --- | --- | --- | --- |
| gray | `#747477` / `#747477` | `#212122` / `#eeeeef` | `#646466` / `#8d8d8e` | `#b5b5b9` / `#606063` |
| red | `#e72c35` / `#e72c35` | `#361715` / `#ffe9e6` | `#9a4f4a` / `#c77871` | `#ff9992` / `#c3001f` |
| orange | `#ec6f00` / `#e26a00` | `#341a0b` / `#ffeade` | `#925531` / `#be7e59` | `#ff9d64` / `#9d4800` |
| yellow | `#edb417` / `#bc8d00` | `#2a2009` / `#fbedd1` | `#7a6129` / `#a48a53` | `#edb417` / `#7b5c00` |
| green | `#17a750` / `#06a24b` | `#112716` / `#dbf7e0` | `#3c7048` / `#64996f` | `#4dcd73` / `#007132` |
| teal | `#00a59e` / `#009d97` | `#0e2625` / `#d9f5f3` | `#356e6a` / `#5e9793` | `#35c9c2` / `#006d69` |
| blue | `#127eee` / `#127eee` | `#112238` / `#e4f0ff` | `#3d669a` / `#658fc6` | `#82b9ff` / `#0060bb` |
| purple | `#914de6` / `#914de6` | `#251c36` / `#f1ebff` | `#715998` / `#9982c4` | `#c6a5ff` / `#7f37d0` |
| pink | `#e652a3` / `#e652a3` | `#331725` / `#ffe7f1` | `#934f71` / `#c0779a` | `#ff92c8` / `#b31a77` |

`color-text-on-<hue>` (text on the solid, used by the solid Avatar fallback) is white or `#0a0a0a`, whichever contrasts more: `#0a0a0a` for red, orange, yellow, green, teal, blue and pink; white for gray and purple. Lowest ratio 4.53 (red), tested >= 4.5 in both modes. There is no `color-icon-on-<hue>`.

Total color tokens per mode: 26 core + 45 hue (9 hues x 5) = 71. Status tokens (5.3) add 16 names (4 statuses x 4 properties). The 8 on-status tokens (5.3) bring the total to 95; the solid overlays (5.6) and the disabled tokens (5.8) add 12 more, 107; the gloss layers (5.6) add 4, 111; the material colors (5.8) add 6, 117; chart series aliases add 8 and their soft background aliases add 8, 133. The chart marker border adds one, 134; the raised bevel (5.6) adds two, 136 in all.

Do:
- Badge or banner: `color-background-<hue>` + `color-text-<hue>`, plus `color-border-<hue>` if it needs an outline. This pair always reaches 4.5:1.
- BottomNav count exception (Joey, 2026-10-16; pending review): the compact notification counter uses a solid `color-danger` fill with `color-text-on-danger` and `radius-full`. Standalone Badge variants keep their soft fills.
- Initial avatar: `color-background-<hue>` + `color-text-<hue>` (soft, default), or `color-<hue>` + `color-text-on-<hue>` (solid, inside a Token or on a photo or gradient).
- Status dot next to a label: `color-<hue>` for the dot, a neutral text token for the label.

Don't:
- Put text on `color-<hue>` only with `color-text-on-<hue>`; any other text token on a solid is not contrast-checked. No icons on hue solids (there is no `color-icon-on-<hue>`). Status solids take their own on-status tokens (5.3).
- Use `color-chart-1` through `color-chart-8` for chart series, not `color-<hue>` directly. The chart role aliases intentionally follow the hues in the approved palette order.
- Don't use `color-text-<hue>` for body text. It is for short status labels and icons.
- Don't lighten, darken or mix hue values. Raise a missing need instead.

### 5.3 Status tokens

`danger`, `success`, `warning` and `info` come from red, green, yellow and blue. They exist for all four properties: `color-danger`, `color-background-danger`, `color-border-danger`, `color-text-danger` (same for success, warning and info). The soft fill, text and border are reference aliases of the hue: `color-text-danger` and `color-text-red` have the same value, and so do `color-text-info` and `color-text-blue`. Use the status name when the meaning is status, the hue name when it is just a color (a tag, a chart).

The solids differ in one way. `color-success` and `color-warning` are aliases of `color-green` and `color-yellow`. `color-danger` and `color-info` are generated: the hue with OKLCH L stepped down (0.0025 steps, hue and chroma kept) to the lightest value where white reaches 4.5:1, so labels and icons on them are white in every theme. Neither red nor blue reaches that at its base (white on `color-red` is 4.36:1, on `color-blue` 4.00:1), and darkening the hues themselves would also change charts, avatars and tags. Result: `color-danger` is `#e42732` (red is `#e72c35`), `color-info` is `#0075e2` (blue is `#127eee`), both modes, every seed. The build fails if one step lighter would still pass (the solid must not overshoot) or if white falls under 4.5:1.

#### On-status tokens

The status solids are the only hue-based solids that take text and icons, and only with their own token. Each value is white or `#0a0a0a`, whichever has the higher contrast on that solid (same rule as `color-text-on-accent`), and must reach 4.5:1. Danger and info are solved for white (above), so the rule picks white for them. Icon and text have the same value. Values below: violet fixture, dark / light (status solids do not depend on the seed).

| Token | Use for | Dark | Light |
| --- | --- | --- | --- |
| `color-text-on-danger`, `color-icon-on-danger` | Label and icon on `color-danger` (`#e42732` / `#e42732`), 4.53:1 | `#ffffff` | `#ffffff` |
| `color-text-on-success`, `color-icon-on-success` | Label and icon on `color-success` (`#17a750` / `#06a24b`), 6.30:1 / 5.90:1 | `#0a0a0a` | `#0a0a0a` |
| `color-text-on-warning`, `color-icon-on-warning` | Label and icon on `color-warning` (`#edb417` / `#bc8d00`), 10.48:1 / 6.54:1 | `#0a0a0a` | `#0a0a0a` |
| `color-text-on-info`, `color-icon-on-info` | Label and icon on `color-info` (`#0075e2` / `#0075e2`), 4.52:1 | `#ffffff` | `#ffffff` |

Don't pair an on-status token with `color-red`, `color-green`, `color-yellow`, `color-blue`, another status solid or a `color-background-<status>`. White on `color-red` or `color-blue` fails 4.5:1; use `color-danger` or `color-info` when a solid carries white text.

### 5.4 How colors are generated

All math is in OKLCH (culori), every color is clamped to sRGB, and every check runs on both the OKLCH value and its hex fallback (the worse result counts). `generateTheme` in `theme.mjs` produces both modes; `deriveColors` throws if any check fails, so a failing seed cannot build.

**Neutrals.** Hue = accent hue, chroma = `gray-tint` x 0.02 (0 if the accent is achromatic). Fixed lightness:

| Token | Dark L | Light L |
| --- | --- | --- |
| background page / surface / raised / sunken / inverse | 0.145 / 0.178 / 0.21 / 0.12 / 0.97 | 1 / 0.985 / 1 / 0.967 / 0.205 |
| border / border-strong | 0.269 / 0.371 | 0.922 / 0.87 |
| border-control | solved: 3:1 on page, surface, raised, sunken | solved, same rule |
| text-disabled | 0.40 | 0.78 |

Text tokens are solved, not fixed: start at a preferred lightness and step L (0.0025) toward more contrast until the target passes on `color-background-surface`.

| Token | Start L dark / light | Target |
| --- | --- | --- |
| `color-text-primary` | 0.97 / 0.205 | 7:1 on surface |
| `color-text-secondary` | 0.72 / 0.48 | 4.5:1 on surface |
| `color-text-tertiary` | 0.56 / 0.62 | 3:1 on surface |
| `color-text-inverse` | 0.205 / 0.985 | 7:1 on inverse |

**Accent rule.** The seed stays exact unless one of these fails in a mode:
1. The seed reaches 3:1 against `color-background-page` (WCAG 1.4.11 non-text contrast, because button edges use the accent).
2. White or `#0a0a0a` reaches 4.5:1 as `color-text-on-accent`.

If either fails, only OKLCH lightness moves (nearest passing L, either direction). Hue is kept and chroma is clamped to sRGB. The generator reports the change as a warning. `color-text-on-accent` is white or `#0a0a0a`, whichever passes with the higher ratio.

Examples from the tests: `#7c5cff` and `#f54e00` stay exact in both modes with `#0a0a0a` text. `#0ea5e9` is 2.77:1 on white, so its light-mode accent moves in lightness; dark stays exact.

**Accent derivatives.**
- `color-accent-muted`: L 0.25 dark / 0.95 light, chroma = min(seed chroma x 0.25, 0.05), accent hue.
- `color-text-accent` (and `color-icon-accent`): solved from the accent L to reach 4.5:1 and APCA Lc 60 on both surface and accent-muted.
- `color-text-on-muted`: solved from the text-accent L to reach 7:1 and APCA Lc 75 on accent-muted.
- `color-focus-ring` keeps `color-accent` when it reaches 3:1 against page, surface, raised and sunken; otherwise only its lightness adjusts.

**Hues.** Base OKLCH per hue (gray uses L 0.56 with the neutral chroma and accent hue):

| Hue | L | C | H |
| --- | --- | --- | --- |
| red | 0.60 | 0.22 | 25 |
| orange | 0.68 | 0.19 | 50 |
| yellow | 0.80 | 0.16 | 85 |
| green | 0.64 | 0.17 | 150 |
| teal | 0.65 | 0.12 | 190 |
| blue | 0.60 | 0.19 | 255 |
| purple | 0.58 | 0.22 | 300 |
| pink | 0.66 | 0.20 | 350 |

- `color-<hue>`: the base, run through the same rule as the accent (3:1 on page, white or `#0a0a0a` reaches 4.5:1 on it). On `main` this moves red slightly (L 0.6025, both modes) and yellow in light mode (L 0.80 to 0.67, `#bc8d00`).
- `color-background-<hue>`: L 0.25 dark / 0.95 light, chroma = min(C x 0.25, 0.05).
- `color-border-<hue>`: chroma = min(C x 0.5, 0.1); L starts at 0.40 dark / 0.85 light and steps toward more contrast until 3:1 on page, surface, raised and sunken. Gray lands on the same value as `color-border-control`.
- `color-text-on-<hue>`: white or `#0a0a0a`, whichever has the higher WCAG ratio on `color-<hue>` (same rule as on-accent).
- `color-text-<hue>`: solved from the solid's L to reach 4.5:1 and APCA Lc 60 on surface and on its background, and (approved 2026-10-14) 4.5:1 on its background with `color-overlay-pressed` on it, so soft buttons and clickable tags stay readable while hovered or pressed. This only moves the light-mode values (for example red `#d71127` to `#c3001f`); dark-mode values are unchanged.

**Overlays.** Fixed values, see 5.6.

### 5.5 Contrast thresholds

Every row is a check in `theme.mjs` (both modes) and most are repeated on the built output in `packages/tokens/test/`.

| Foreground | On | Minimum |
| --- | --- | --- |
| `color-text-primary` | `color-background-surface` | 7:1 |
| `color-text-secondary` | `color-background-surface` | 4.5:1 |
| `color-text-tertiary` | `color-background-surface` | 3:1 |
| `color-text-inverse` | `color-background-inverse` | 7:1 |
| `color-accent` | `color-background-page` | 3:1 |
| `color-focus-ring` | Page, surface, raised, sunken | 3:1 |
| `color-text-on-accent`, `color-icon-on-accent` | `color-accent` | 4.5:1 |
| `color-text-on-<status>`, `color-icon-on-<status>` (danger, success, warning, info) | `color-<status>` | 4.5:1 |
| White (`color-text-on-danger`, `color-text-on-info`) | `color-danger`, `color-info` at rest, hover and pressed (and both gloss ends on danger) | 4.5:1 |
| `color-text-accent` | `color-background-surface` and `color-accent-muted` | 4.5:1 and APCA Lc 60 |
| `color-text-on-muted` | `color-accent-muted` | 7:1 (generator also targets APCA Lc 75) |
| `color-<hue>` (and danger, success, warning, info) | `color-background-page` | 3:1 |
| `color-border-control`, `color-border-<hue>` (and status borders) | page, surface, raised and sunken | 3:1 |
| `color-text-on-<hue>` | `color-<hue>` | 4.5:1 |
| `color-text-<hue>` (and status text) | `color-background-surface` and `color-background-<hue>` | 4.5:1 and APCA Lc 60 |
| `color-text-disabled` | none | No minimum (WCAG exempts disabled controls) |
| On-color of accent, danger, success, warning, info | that solid with its hover or pressed overlay | 4.5:1, plus OKLCH L change of 0.05 (hover) / 0.10 (pressed) |
| `color-text-<hue>` (and status text) | `color-background-<hue>` with `color-overlay-hover` or `-pressed` on it | 4.5:1 |
| `color-text-primary` / `color-text-secondary` | `color-background-material-thin`, `-thick`, `-refract` over pure black and over pure white | 4.5:1 / 4.5:1 |
| `color-text-primary` | `color-background-material-clear` over every page background, every hue (solid and soft) and every 50/50 mix of two of them | 4.5:1 |
| Every token | sRGB gamut | Must be displayable |

APCA comes from `colorjs.io` (MIT, APCA 0.0.98G). `apca-w3` is not used because of its license.

### 5.6 Overlays

Hover and pressed have no colors of their own. Layer the overlay on top of the element's normal fill (on web, a pseudo-element or a second background layer).

One exception (Joey, 2026-11-30; pending review): a BottomNav item has no overlay. Hover recolors the label to `color-text-primary` and the icon to `color-icon-primary` on an item that is not selected, with a fine pointer only (on iOS and Android, a trackpad or a mouse); the selected item does not change. Press keeps the scale (`scale-pressed`) and adds no layer. An overlay under the sliding selection indicator flashed on every tap.

| Token | Light | Dark |
| --- | --- | --- |
| `color-overlay-hover` | black 4% (`#0000000a`) | white 6% (`#ffffff0f`) |
| `color-overlay-pressed` | black 8% (`#00000014`) | white 10% (`#ffffff1a`) |
| `color-overlay-scrim` | black 40% (`#00000066`) | black 60% (`#00000099`) |
| `color-overlay-scrim-sheet` | black 20% (`#00000033`) | black 20% (`#00000033`) |

**Overlays on solids.** The generic hover and pressed layers are tuned for neutral fills. On a near-white or near-black solid they vanish: with the default `#111111` seed, hover on `color-accent` changed it by about 1.01:1 in both modes. So each solid that carries content gets its own pair, generated per seed and mode:

| Token | Layer on | Violet fixture, dark / light |
| --- | --- | --- |
| `color-overlay-hover-on-accent`, `color-overlay-pressed-on-accent` | `color-accent` | `#ffffff24`, `#ffffff45` / same |
| `color-overlay-hover-on-danger`, `color-overlay-pressed-on-danger` | `color-danger` | `#0000001f`, `#0000003b` / same |
| `color-overlay-hover-on-success`, `color-overlay-pressed-on-success` | `color-success` | `#ffffff2b`, `#ffffff52` / same |
| `color-overlay-hover-on-warning`, `color-overlay-pressed-on-warning` | `color-warning` | `#00000017`, `#0000002b` / `#ffffff29`, `#ffffff52` |
| `color-overlay-hover-on-info`, `color-overlay-pressed-on-info` | `color-info` | `#0000001f`, `#0000003d` / same |

How they are generated (`solidOverlays` in `theme.mjs`): the layer is white or black with an alpha. For each, find the lowest alpha where the composited fill moves at least OKLCH L 0.05 (hover) or 0.10 (pressed) from the solid **and** the solid's own on-color still reaches 4.5:1 on the result. Keep the color that needs the lower pressed alpha. The build fails if neither works. With the default seed this darkens the near-white dark accent (`#f5f5f5` to `#e4e4e4` / `#d2d2d2`) and lightens the near-black light accent (`#111111` to `#1d1d1d` / `#292929`). Danger and info can only darken, because their white text sits at 4.53:1 and 4.52:1 on them.

Use the `-on-<solid>` pair on that solid only. Use `color-overlay-hover` / `-pressed` on everything else (surfaces, secondary buttons, rows).

**Gloss on solids.** The glossy Button variants (`glossy` on `color-accent`, `destructive-glossy` on `color-danger`) raise the solid off the page like a glass key: a flat face that turns lighter toward the bottom, a light 1px rim all the way round (brightest along the top and the bottom), and `shadow-med` (`shadow-low` when pressed). This is the one exception to principle 6. Two layers per solid, generated per seed and mode:

| Token | Layer on | Default seed, dark / light | Violet fixture, dark / light |
| --- | --- | --- | --- |
| `color-overlay-highlight-on-accent`, `color-overlay-shade-on-accent` | `color-accent` | `#ffffff33`, `#00000033` / same | `#ffffff33`, `#00000000` / same |
| `color-overlay-highlight-on-danger`, `color-overlay-shade-on-danger` | `color-danger` | `#ffffff00`, `#00000033` / same | same |

How they are generated (`glossLayers` in `theme.mjs`): the highlight is white and the shade black. Each takes the highest alpha up to 0.2 at which the solid's on-color keeps 4.5:1 on its end of the sheen, at rest and under that solid's hover and pressed overlays. A layer that can't keep it at any alpha is fully transparent: on a mid-tone solid with `#0a0a0a` text (the violet accent) darkening lowers the contrast, so only the highlight shows; on a solid that sits right at 4.5:1 with white text (danger) lightening lowers it, so only the shade shows. The top of the sheen must be at least OKLCH L 0.05 lighter than the bottom. When 0.2 doesn't get there, the cap rises in 0.01 steps up to 0.3, so the layer contrast doesn't hold back makes up for the other (an `#fb6e00` accent's highlight in dark mode). The build fails if 0.3 isn't enough; across 1,512 sampled seeds it always was (lowest change 0.051). Danger, the same in every theme, lands at 0.090 (shade only).

On web, one utility draws both layers: `gloss-on-accent` / `gloss-on-danger` paints the sheen as a background image and the edges as inset shadows that show through the element's `shadow-*` class. On web the solved layers are not drawn: the look is measured from a reference key, which has no sheen at the top and gets lighter, not darker, toward the bottom. It is fixed white, the same in every theme (`GLOSS_EDGE` in `tailwind.mjs`): a lift from 55% of the height to 0.14 at the bottom (about 0.05 under the label's lowest line), a 1px rim at 0.14, a 1px line at 0.28 along the top with a soft 1px fade inward, and a 1px line at 0.3 along the bottom with a glow (0.22) about 3px in, still below the label (tuned by Joey, 2026-10-31). The glossy variants have no border (`border-0`): inset shadows stop at the padding box, so a transparent border would leave an unlit 1px line outside the rim. The hover and pressed overlays paint over the sheen instead of replacing it. Don't use the gloss layers as fills on their own, and don't put gloss on anything but these two Button variants.

**Bevel on raised keys (paused, Joey, 2026-11-16).** No component uses `bevel-raised` for now: Button `secondary`, Toggle `outline`, segmented Tabs, the Slider knob, the Switch thumb and the ResizablePanels handle are back to a plain raised fill with `shadow-low`. The utility and its two tokens stay in the build, and the text below describes them as built. Knobs, thumbs, selected segments and neutral keys (Button `secondary`, Toggle `outline`) get a lighter sibling of the gloss (Joey, 2026-11-15, pending review): `bevel-raised`. It sits on `color-background-raised`, never on a solid, and is drawn from two fixed layers per mode that are solved against the page text:

| Token | Layer on | Dark | Light |
| --- | --- | --- | --- |
| `color-overlay-highlight-on-raised` | `color-background-raised` | `#ffffff0a` | `#ffffff` |
| `color-overlay-shade-on-raised` | `color-background-raised` | `#0000001c` | `#00000012` |

The highlight is white at 4% in dark and fully opaque in light (raised is white there, so the face has nothing to lift off); the shade is black at 11% in dark and 7% in light. Kept light on purpose (Joey, 2026-11-15: the first values, 12% and 35%, read too glossy, a second pass at 6% and 20% was still heavy, and a third pass narrowed the gradient). The layer alphas cannot go lower: the top must stay 0.05 OKLCH L lighter than the bottom. So the gradient is flat through the middle (transparent from 25% to 75% of the height, so it only tints the outer quarter at each end) and the two inner edge lines draw at 35% of the layer alpha. `theme.mjs` (`BEVEL_RAISED`) checks that `color-text-primary` keeps 4.5:1 over both ends and that the top is at least OKLCH L 0.05 lighter than the bottom, the same delta check the gloss has. The utility paints a face gradient from the highlight, through transparent from 25% to 75%, to the shade, plus a 1px highlight line along the top and a 1px shade line along the bottom as inset shadows, and replaces the dark shadow edge (`--werewolf-shadow-edge`) like `gloss-on-*` does. Always pair it with `bg-background-raised` and a `shadow-*` class: the inset lines show through the element's box shadow. Hover and pressed overlays paint over the bevel. A disabled element lies flat: `bg-none`, `shadow-none` and `inset-shadow-none`. `gloss-on-<solid>` stays Button-only; `bevel-raised` is allowed only on knobs, thumbs, selected segments and neutral keys.

Native: the overlays ship as alpha colors today. A blend helper for SwiftUI and Compose (overlay composited on a fill) is **planned**, not built.

### 5.7 Charts

- Use `chartPalette` in its order: orange, blue, green, pink, yellow, teal, purple, red. It returns `color-chart-1` through `color-chart-8`; each role alias follows the hue at that position in `tokens/alias.json` (`color.chart.1` through `color.chart.8`). Use these chart roles instead of UI hue names. Red is reserved for series 8 (Joey, 2026-10-16). Series 1 is never red (a single-series chart would read as danger) and must reach 3:1 on `color-background-page` and `color-background-surface` in both modes (teal, green and orange take a lower light-mode lightness so they reach 3:1 on the light surface; yellow stays under it and is never series 1); the generator picks the start that keeps the best floor over the first 4. JSON exports the role names with their values; Swift and Kotlin export the matching `colorChartN` values.
- `color-background-chart-1` through `color-background-chart-8` reference the existing soft hue backgrounds in the same palette order (approved 2026-10-16). Use them for area fills, optionally fading to the surface with an opaque gradient. They add no independent color ramp. Chart SVG corners use `radius-inner`; stacked bars round only their outer perimeter.
- Chart visual language (canvas redesign, 2026-11-26, pending review). One hatch (1px lines at 135 degrees every 6px in `color-border`) means remaining, empty or no data, and a 1px `color-border` edge on any empty track, ring or arc; a hatched "Other" part carries the same edge, and funnel loss, which sits inside an edged track, has none. In a single-series chart the selected or largest mark is `color-accent` and the rest are `color-border`; hue only means series identity. Value pills are mono tabular figures on a raised capsule. The benchmark is a 1.5px dashed rule, in `color-chart-1` for one series and ink for several. Grids are dotted hairlines over a solid `color-border-strong` baseline. Inspection is a hatched band above fills and below lines. Three token groups were added for it: `color-background-chart-strong-1` through `-8` (one step stronger than the soft chart backgrounds, the top of an area fade), `color-chart-band-1` through `-4` (cohort bands; the fifth band is `color-chart-1`) and `color-text-on-chart-1` through `-8` (text on a series solid). The `hatch` utility draws the hatch for HTML elements.
- Joey requests outline-free data lines and bars on 2026-10-16. Inspected line and area points retain their series fill with a 2px `color-border-chart-marker` border, white in both themes, and `drop-shadow-low`. The same treatment keeps isolated observations visible. Keyboard inspection retains the plot focus frame and tooltip.
- The chart aliases keep a stable role name while their hue value follows the order in `tokens/alias.json` (`color.chart.1` through `color.chart.8`); they are not an independent color solver.
- Gray is not in the palette. It is reserved for "Other" and "No data".
- Red and green are never adjacent.
- Red is held last; pink joins the greedy pool. The remaining order is a greedy max-min of worst-case CIEDE2000 between solids under normal, protan, deutan and tritan simulation (Machado 2009, severity 1), both modes.
- First 4 series: min dE2000 10.52 on the OKLCH values and on the shipped hex. The test requires at least 10.
- Series 5, 6, 7, 8 drop to 8.56, 4.42, 1.45, 6.35. Light orange sits at OKLCH L 0.58 so yellow, darkened for the warm light page, stays apart from it under deutan vision. A chart with more than 4 series must use direct labels or patterns, not color alone.
- Don't reorder the palette or pick chart colors by hand. Don't put labels on top of series fills (text on a solid).

### 5.8 Disabled and material

| Token | Use for | Violet fixture, dark / light |
| --- | --- | --- |
| `color-background-disabled` | Fill of disabled controls (buttons, inputs, toggles) | `#1e1e20` / `#ececf0` |
| `color-icon-disabled` | Icons in disabled controls. Same value as `color-text-disabled` | `#47474a` / `#b7b7ba` |
| `color-background-material-thin` | Fill of `material-thin` (header, nav bar, tab bar) | `#111113d9` / `#fafafde6` |
| `color-background-material-thick` | Fill of `material-thick` (sheet, popover, dialog, menus) | `#18181be6` / `#ffffffd9` |
| `color-background-material-refract` | Fill of `material-refract`. Refers to `-thick` | `#18181be6` / `#ffffffd9` |
| `color-background-material-clear` | Fill of `material-clear`, the see-through showcase glass. Primary text only | `#18181880` / `#ffffff33` |
| `color-border-material-edge` | 1px border around every material level (sides and bottom), faint in light | `#ffffff1f` / `#ffffff59` |
| `color-overlay-highlight-on-material` | Top side of that border, a little lighter. Carries no text | `#ffffff29` / `#ffffff80` |

- Disabled: neutral fill at OKLCH L 0.235 dark / 0.945 light, between surface and border. No contrast minimum (WCAG exempts disabled controls), but it stays apart from page, surface and raised. Every variant uses the same disabled look.
- The material levels (glass, spec `docs/specs/2026-10-09-material-design.md`): `material-thin` tints with `color-background-surface`, `material-thick` and `material-refract` with `color-background-raised`. The alpha is solved at build time (`theme.mjs`): the lowest alpha, rounded up to 0.05, at which `color-text-primary` and `color-text-secondary` keep 4.5:1 over a pure black **and** a pure white backdrop. Blur is not counted as help. The glass is less see-through than decorative glass so text on it stays readable. Default seed, light / dark: thin 0.90 / 0.85, thick 0.85 / 0.90. `material-clear` (approved 2026-10-26, spec `docs/specs/2026-10-26-material-clear.md`) is the exception that looks like liquid glass: `color-background-raised` at the lowest alpha where `color-text-primary` keeps 4.5:1 over every page background, every hue (solid and soft) and every 50/50 mix of two of them, because blur mixes neighbours. Default seed, light / dark: 0.20 / 0.50. It promises nothing over black, white or photos, so it never sits on images, video or user content, and it carries primary text and icons only. There are no opacity tokens; the alpha lives in the colors and follows the palette.
- The material colors are drawn only through the `material-*` utilities (7.2). They have no `bg-*`, `border-*` or `ring-*` class.
- These replace `color-background-glass` and `color-border-glass` (removed 2026-10-09).

Color tokens per mode: 95 above plus these 17 (10 solid overlays, 7 here) = 112, plus the 4 gloss layers (5.6) = 116.

## 6. Border width and focus ring

`border-width`: 1px. All borders and dividers use it. Shipped.

Focus ring (approved by Joey, 2026-10-15): drawn as an outline so it never shifts layout.

| Token | Value | Use for |
| --- | --- | --- |
| `outline-width-focus-ring` | 2px | Width of the keyboard focus ring |
| `outline-offset-focus-ring` | 2px | Gap between the element and the ring |

The ring color is `color-focus-ring`. On web, `focus-visible:focus-ring` applies the outline and an offset-width gap shadow in `var(--ring-offset-color, var(--color-background-page))`. The gap composes with elevation and material highlights, never replaces them. Card sets the inherited offset color to `color-background-surface`; Popover, Dialog, Sheet and other raised panels set it to `color-background-raised`. Glass utilities use their opaque fallback surface for the gap, so a backdrop image cannot reduce its contrast. Forced colors keep only the outline. The ring reaches at least 3:1 against page, surface, raised and sunken in both modes for every accent.

## 7. Elevation and effects

### 7.1 Shadow

Elevation names, not context names. Dark values approved 2026-10-14; light values approved 2026-10-15. Web only in v1.

| Token | Light | Dark | Use for |
| --- | --- | --- | --- |
| `shadow-low` | `0px 1px 2px 0px #0000000f, 0px 1px 3px 0px #0000001a` | `0px 1px 3px 0px #00000066, inset 0px 1px 0px 0px #ffffff1a` | Rarely needed. Small lift, for example a dragged item or the selected segment of segmented Tabs |
| `shadow-med` | `0px 2px 4px 0px #0000000f, 0px 8px 16px 0px #0000001a` | `0px 4px 16px 0px #00000080, inset 0px 1px 0px 0px #ffffff1a` | Menus, popovers, dropdowns and toasts on `color-background-raised`, tooltips |
| `shadow-high` | `0px 4px 8px 0px #00000014, 0px 24px 48px 0px #00000029` | `0px 16px 40px 0px #00000099, inset 0px 1px 0px 0px #ffffff1a` | Dialogs and sheets above `color-overlay-scrim` |
| `shadow-panel` | Contact shadow + soft spread | 1px top sheen + contact shadow | Cards, grouped Lists, RadioGroup card shells (`surface-panel`) |
| `shadow-seat` | 1px hairline + short contact shadow | Top sheen + seated shadow | Button `secondary` (and its attached ButtonGroup), active segmented tab, on Toggle (`surface-seat`) |
| `shadow-picked` | None | Same as `shadow-seat` | Picked RadioGroup card, selected List row (`surface-picked`) |
| `shadow-glow-accent` | Soft accent halo (derived from `seed.accent`) | Accent halo (derived from `seed.accent`) | Switch on track, Progress fill, the RadioGroup dot, the accent Badge dot, the field focus halo (`glow-accent`) |

`shadow-panel`, `shadow-seat` and `shadow-glow-accent` are named for the surface they finish, not for an elevation step: they are the shadow half of `surface-panel`, `surface-seat` and `glow-accent`, never a level of their own (Joey, 2026-12-05, pending review). Use the utilities; the plain `shadow-panel` class exists for native parity and specs. `shadow-picked` follows the same rule for `surface-picked`.

**Seat and picked (Joey, 2026-12-22, pending review).** In dark both are one lit gradient, lighter than everything under it. In light they part. A key has to look lifted, so `surface-seat` is lighter than the page, the segmented rail and `color-background-disabled`, and its hairline keeps the top edge visible on a white card. The earlier gray gradient was darker than the page while its shadow said raised, and it read as disabled. A picked row sits inside a white panel, where a white seat would vanish, so `surface-picked` is a flat gray with no shadow. `packages/tokens/test/tokens.test.mjs` checks these relations for every test seed.

Elevation in dark comes from three things together, because a black shadow can barely darken a near-black page:

- **Surface lightness.** Each layer above the page is lighter: page, then surface, then raised (`#0a0a0a`, `#111111`, `#181818` with the default seed). Floating layers use `color-background-raised`. Text keeps its targets on raised as on surface (primary 7:1, secondary 4.5:1, tertiary 3:1); `packages/tokens/test/tokens.test.mjs` checks this for every test seed.
- **A darker shadow.** 40%, 50% and 60% black, with the existing dark blur values.
- **An edge.** Every dark level ends with the same layer, `inset 0px 1px 0px 0px #ffffff1a`: a 1px line of white at 10% along the inside of the top edge, as if lit from above. It is part of the token, so every component with a `shadow-*` class gets it with no change. It is inset, so it sits inside the layer's own border (or ring) and never draws a second outline beside it. Light has no edge: the border does that job there.

Light uses two layers at every level: tight contact and soft spread. Dark values are unchanged.

`shadow-inset` is not an elevation level: it is the recessed rail or track of a tactile control (Switch, segmented Tabs, Progress bar, and Slider channels, updated 2026-12-04). One inset layer paired with `color-background-track`. It never receives the dark edge, has no `drop-shadow-*` twin, and is never used on cards, fields or floating layers. The utility sets `--tw-inset-shadow`, so a ring or the focus gap on the same element still adds up.

The `drop-shadow-low/med/high` utilities apply the same role's outer shadow layers to an SVG silhouette. They omit inset edges and derive their filters from the existing shadow tokens; they add no public shadow roles.

The edge can be turned off on one element. In the Tailwind output the `shadow-*` utilities draw the mode's drop shadow plus `var(--werewolf-shadow-edge, <the mode's edge>)`. Setting `--werewolf-shadow-edge` on an element replaces that element's edge (it is not inherited, so a menu inside it keeps its own): `gloss-on-*` sets it to `0 0 #0000` because the glossy Button draws its own edges, and so do the `material-*` utilities (7.2), which draw their own edge and top highlights; their solid fallbacks drop those highlights and hand the edge back to `shadow-*`. Plain CSS that reads `var(--shadow-med)` gets the whole token, edge included.

Don't name shadows after components (`shadow-card`). Don't use shadows on cards that sit on the page; use `color-border`. A layer that has a shadow draws its edge with `ring-1 ring-border`, never `border` (15, rule 9). Shipped floating panels still draw `border border-border` (open in `docs/component-backlog.md`); keep that border, transparent if it must not show (Tooltip), never removed: forced-colors mode drops every shadow and paints borders in the system color, so the border is the panel's only outline there.

### 7.2 Blur and material

| Token | Value | Use for |
| --- | --- | --- |
| `blur-sm` | 4px | Light softening, for example behind a scrim |
| `blur-md` | 12px | Light backdrop blur |
| `blur-lg` | 24px | The blurred Image placeholder (a filter, see below) |
| `blur-material-thin` | 8px | Backdrop blur of `material-thin` |
| `blur-material-thick` | 16px | Backdrop blur of `material-thick` |
| `blur-material-refract` | 20px | Backdrop blur of `material-refract` |
| `blur-material-clear` | 6px | Backdrop blur of `material-clear`, low so the shapes behind stay visible |
| `saturate-material-thin` | 1.6 | Backdrop `saturate()` of `material-thin` |
| `saturate-material-thick` | 1.8 | Backdrop `saturate()` of `material-thick` |
| `saturate-material-refract` | 2 | Backdrop `saturate()` of `material-refract` |
| `saturate-material-clear` | 2 | Backdrop `saturate()` of `material-clear` |

Blur is a backdrop effect: it blurs what is behind the layer. One exception (approved 2026-10-14): Image blurs its own small placeholder with `blur-lg` as a filter, to smooth a few pixels scaled up to the frame; there is no text on it. Never put text on a fully transparent blurred layer: contrast is only guaranteed with a material fill. Shipped to native as dimensions and numbers; how SwiftUI and Compose render it is up to the platform.

Glass is three levels, one utility each, which draw the fill (5.8), the backdrop blur and saturation (with the `-webkit-` form), a real 1px border around the element (lighter on top), with no inner highlight:

| Utility | Use for |
| --- | --- |
| `material-thin` | Header, nav bar, tab bar |
| `material-thick` | Sheet, popover, dialog surfaces, menus. Add `ring-1 ring-border` and `shadow-med` (popovers, menus) or `shadow-high` (sheets, dialogs) |
| `material-refract` | Fixed-size elements only: floating action button, nav bar |
| `material-chrome` | Liquid glass for floating controls (BottomNav by default, Button `variant="glass"`, Card `variant="glass"`): 3px backdrop blur (`brightness(1.1)` gain in dark), a lit top and bottom rim that follows `corner-shape`, plus bezel refraction in Chromium. A fixed veil, not solved over any backdrop: text keeps its contrast only over the system's own surfaces (page, surface, raised, sunken, checked in `theme.mjs`). Over photos, video or user content use `material-thin` (BottomNav `material="thin"`) |
| `material-clear` | See-through showcase glass over Werewolf colors (effects, hue fills, the page): a floating tab bar, a hero card, a media control over a color backdrop. Primary text and icons only; never over photos, video or user content |

- The material blur is capped at 20px.
- Fallbacks, built into each utility: without backdrop blur (`@supports not`, with and without `-webkit-`) the fill turns into the solid `color-background-surface` (thin) or `color-background-raised` (thick, refract), with no highlights. `prefers-reduced-transparency: reduce` does the same, as an extra only, since some browsers never report it, and so does `prefers-contrast: more` (it also turns refraction off). Forced colors: `Canvas` fill, the utility's transparent 1px border painted `CanvasText`, no blur, no shadow. The border is always there (transparent) so forced colors have an edge to paint.
- The edge is a real 1px border around the element in `color-border-material-edge`, its top side in the lighter `color-overlay-highlight-on-material`, like light falling on glass (2026-10-26: replaces the inner edge and top highlights, Joey). It carries no text and never enters the contrast check; the solid fallbacks hide it and hand the edge back to `shadow-*`. A round control (a circle or a pill, such as the Carousel buttons and dots) adds `material-even-edge`, which paints the top side in the edge color too: on a curve the lighter top side reads as a crescent with hard ends where it meets the sides (2026-12-13).
- Refraction (glass that bends the background at its edges): `material-refract` and `material-clear` add an SVG displacement filter, sized to the element, to their backdrop filter. Only Chromium-based browsers draw it, and one other engine reports `@supports` for it and then draws a hole, so it is never switched on through `@supports`. `enableMaterialRefraction()` (registry item `material`, no framework dependency) checks for a Chromium engine at runtime and sets `data-material-refract` on the root; `refractMaterial(element)` then builds the map for one element (a curved lip along its rounded edge that pulls the backdrop inward, the flat middle still) and sets it on `--werewolf-refract-filter`, rebuilding it when the size or corner radius changes. Without both, the level keeps its own blur and saturation without displacement. Keep refraction on elements whose size rarely changes: each change rebuilds the map.
- Before a component uses refraction, check scrolling and animation by hand on an older iPhone and on a low-end Android phone.
- Usage (15, rule 20): at most 2 glass layers visible on a screen; never inside long scrolling lists or on list rows; only floating and overlay layers, never the page background or page cards (Card `variant="glass"` is a floating card over an effect or hue backdrop); no glass on glass beyond the 2-layer cap; reduced motion gets no animated highlight.

### 7.3 Opacity

Three tokens by role, the same in every theme and seed. There is no opacity scale: never write another step (`opacity-60`, `opacity-[.5]`) or an alpha on a color class (`text-text-primary/60`, `bg-accent/50`).

| Token | Value | Use for |
| --- | --- | --- |
| `opacity-pending` | 0.6 | Content kept on screen while the next content loads, with `aria-busy` (`pending` on TabsContent and Table, see 11). Only while pending |
| `opacity-disabled` | 0.4 | Non-text content in a disabled control whose color no token sets: a color swatch, an image, a photo avatar |
| `opacity-subtle` | 0.3 | Decorative imagery that should recede, such as a placeholder illustration. Never text, meaningful icons or controls |

Why these values:
- `opacity-pending` is the lowest 0.1 step at which `color-text-primary` under the dim still reaches 4.5:1 on page, surface, raised and sunken in both modes (default seed: 6.69:1 dark, 4.62:1 light on surface; 0.5 would give 3.37:1 in light). The waiting content stays readable, and the dim is as visible as it can be. It is the value the pending states already used, so nothing changes on screen. `color-text-secondary` drops to about 2.6:1 to 3.5:1 while pending; that is the cost of a visible dim, and it lasts only as long as the load.
- `opacity-disabled` is two steps under pending, so a disabled thing never reads as one that is loading. With the default seed, primary-contrast content at 0.4 lands at 3.6:1 dark / 2.5:1 light on surface, between `color-text-disabled` (2.1:1 / 1.9:1) and `color-text-tertiary` (4.0:1 / 3.5:1), so a swatch or picture still shows what it holds but reads as off.
- `opacity-subtle` is under disabled, so decoration never outweighs a control, even a disabled one, and still shows its shape.

Rules:
- **Never use opacity to make text lighter.** Secondary and supporting text use `color-text-secondary` or `color-text-tertiary`, which are solved for their contrast (5.5). Text at an opacity has no checked contrast: it changes with whatever is behind it.
- Disabled labels and icons use `color-text-disabled` and `color-icon-disabled`, not `opacity-disabled`. The token is for the parts of a disabled control that tokens can't recolor.
- A fade between hidden and shown uses `opacity-0` and `opacity-100` (an Image fading in, a Toast entering). Those hide or show a thing; they never dim it, so they are the only opacity classes besides the three tokens.
- `apps/docs/test/registry-classes.test.ts` fails on any other opacity class or color alpha in registry components and the docs site.

On web, `opacity-pending`, `opacity-disabled` and `opacity-subtle` are utilities, and Tailwind's own opacity theme is cleared. Native outputs carry `opacityPending`, `opacityDisabled` and `opacitySubtle` as numbers.

## 8. Radius

Set by `seed.radius-base`. `radius-none` is always 0 and `radius-full` is always 9999px.

Four presets from square to round: `sharp`, `default` (the default seed), `round`, `pill`. `round` and `pill` have the same radii. `round` eases its corners (`corner-smoothing` 0.6, 8.1), `pill` keeps them circular (`corner-smoothing` 0), so `pill` is the capsule. `sharp` is circular too. On 2026-11-21 (pending review) the old `default` (4/8/12/16) was removed, the old `round` (6/12/16/20) became `default`, and the old `pill` radii became `round` and `pill`.

| Token | Use for | sharp | default | round | pill | px value `N` |
| --- | --- | --- | --- | --- | --- | --- |
| `radius-none` | Tables, full-bleed blocks | 0 | 0 | 0 | 0 | 0 |
| `radius-inner` | Elements inside an element: checkbox, tag inside an input | 2 | 6 | 6 | 6 | min(max(N - 4, 0), 6) |
| `radius-item` | Rows inside a container with `p-xs` and a 1px border: menu item, select and combobox option | 2 | 14 | 18 | 18 | max(container - 6, inner) |
| `radius-element` | Buttons, inputs, badges | 4 | 14 | 24 | 24 | N |
| `radius-container` | Cards, menus, popovers, Textarea and Tokenizer boxes | 6 | 20 | 24 | 24 | N + 4 |
| `radius-page` | Dialogs, sheets, large panels | 8 | 28 | 32 | 32 | N + 12 |
| `radius-shell` | Outer tactile shells: Dialog/Sheet frames, Card shells, grouped RadioGroup panels | 12 | 36 | 44 | 44 | N + 20 |

The `default` preset is not the px formula at 14px (that gives 18/26/34 for container/page/shell): its steps are set by hand to the concentric ladder 14/20/28/36.
| `radius-full` | Avatars, status dots, toggles | 9999 | 9999 | 9999 | 9999 | 9999 |

Textarea and Tokenizer use `radius-container` for their multiline or wrapping boxes: 6/16/20/20px across sharp/default/round/pill. They keep the container corner when round and pill make every element fully round. Single-line Input and the Token pills keep their existing radius roles.

`radius-element` is for single-line controls only. Under `round` and `pill` it is 24px, half the tallest element (`size-element-xl`, 48px on touch), so every element is fully round. It was 9999px until 2026-11-18, which turned any box taller than one line that used it into a stadium; 24px keeps such a box finite, but it still reads rounder than the cards around it, so the rule stands. Boxes that hold several lines or scroll take `radius-container` (MessageList and EmojiPicker viewports, Image, the card RadioGroup tile, the rectangular Skeleton, code blocks in RichTextEditor); rows of a list take `radius-item` (ConversationList). Small square icon tiles may stay on `radius-element` and become circles under `round` and `pill`.

Values in px. `radius-inner` never passes 6px: at 10px the 20px checkbox becomes a circle and reads as a radio button. The preset set of 2026-11-21 waits for the same sign-off as the other presets (see 14). Nested corners must be concentric when the gap between the two edges is 8px or less: outer radius = inner radius + gap. With `default` the element, container and page steps are 4px apart, so `radius-element` inside `radius-container` and `radius-container` inside `radius-page` are concentric only with a 4px gap (`spacing-xs`). From `default` up, and for px values above 10px, the inner step stops at 6px, so `radius-inner` inside `radius-element` is not concentric there: a known exception, accepted. Where exact concentric corners matter, and for other gaps up to 8px, compute the inner radius (`max(outer - gap, 0)`); over 8px, use the next step down. Inside `radius-full`, use `radius-full`. See 15, rule 10. Wells inside a dialog (rule 27) sit 4px or 8px in from its edge and take `max(radius-page - gap, 0)`.

### 8.1 Corner smoothing

`corner-smoothing` is how far a rounded corner eases into the straight edge: 0 is a circular arc, 1 is the longest ease, and the value is 0.6, the continuous corner of iOS, for `default`, `round` and px radii, and 0 for `sharp` and `pill`. It follows `radius-base`; it is not a seed choice of its own. It does not change a radius, it changes the curve of every `radius-*` corner except `radius-full` (circles and capsules stay round). Pending review (2026-11-21).

- **SwiftUI** draws it with the system continuous style and **Compose** with `WerewolfCornerShape`, the same curve on both. On Compose a radius of half the shorter side stays a capsule, so under `round` its 24px elements are capsules and the difference from `pill` shows on containers and pages; the iOS system curve at that radius is not checked.
- **Web** approximates it with `corner-shape: superellipse(1 + smoothing)` where the browser supports it, and falls back to a circular `border-radius`. Only corners from the radius scale are smoothed (`rounded-element`, `rounded-t-page`, an arbitrary corner built from a `var(--radius-*)`); `rounded-full` and px corners never are, `rounded-[inherit]` takes its parent's corner shape, and `sharp` and `pill` (token 0) get no rule at all, keeping their full circular radius (at the same radius a CSS squircle reads about 30% smaller than a circle). Plain CSS reads `var(--corner-smoothing)`.
- Native outputs carry `cornerSmoothing` as a number. Never hardcode `corner-shape`, a superellipse exponent or `style: .continuous` in a component: they come from this token.

## 9. Size

**Draft.** Height of interactive elements (buttons, toggles, inputs, selects, tabs). One ladder of four steps, the same for every seed. Dense or roomy UI is chosen per region with the `size` prop (`sm`, `md`, `lg`, `xl`), not by a global setting.

**Desktop and mobile use one size set, not two breakpoints.** Size depends on the input, not the screen: an iPad with a keyboard and trackpad wants mouse sizes, a touchscreen laptop wants touch sizes. So `werewolf.css` (and `tailwind.css`) ends with one `@media (pointer: coarse)` block that raises the sizes on touch, for both themes:

| Token | Mouse (`pointer: fine`) | Touch (`pointer: coarse`) |
| --- | --- | --- |
| `size-element-sm` | 28px | 28px, unchanged; hit area via `size-target-min` |
| `size-element-md` | 32px (the default control) | 36px |
| `size-element-lg` | 36px | 44px (minimum touch target) |
| `size-element-xl` | 44px | 48px |
| `size-target-min` | 24px (WCAG 2.5.8 AA) | 44px |
| `font-size-input` | 14px | 16px |

On touch, `md`, `lg` and `xl` each move up the ladder and stay three distinct heights; `sm` keeps its look.

Each step is a bundle. A control of a given size takes its height and the text, icon, gap and padding of the same row:

| Step | Mouse | Touch | Text | Icon | Gap | Button and Toggle padding | Field padding (Input, Select, Textarea) | Typical use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sm` | 28px | 28px, hit area 44px | `text-sm` 14px | 16px | `gap-xs` | `px-md` | `px-md` | Toolbars, tables, dense menus |
| `md` (default) | 32px | 36px | `text-sm` 14px | 16px | `gap-sm` | `px-md` | `px-md` | Everywhere, by default, props panels included |
| `lg` | 36px | 44px | `text-sm` 14px | 16px | `gap-sm` | `px-lg` | `px-md` | Roomy forms and settings |
| `xl` | 44px | 48px | `text-md` 16px | 20px | `gap-sm` | `px-xl` | `px-lg` | The primary action, touch-first screens |

- **One step per region.** Do not mix two neighbouring steps in one row (an `md` Input next to an `lg` Button): a 4px difference with a mouse reads as a mistake, not a hierarchy. A toolbar is all `sm`; a form is all `md` or all `lg`.
- **Hit area:** a control shorter than 44px on touch (`sm` and `md` controls, checkboxes, icon buttons, close buttons) keeps its visual size and extends its hit area to `size-target-min` with a transparent `::before` (or padding). Leave at least `size-target-min` between the centers of neighbouring targets.
- **Inputs can't extend their hit area:** `<input>` and `<textarea>` are replaced elements and cannot paint `::before`. On touch, Input `sm` is 28px and `md` is 36px, both under 44px. On touch-first screens use Input `lg` (44px on touch) or `xl` (48px), or wrap the field in a padded `<label>`.
- **Input text:** inputs, selects and textareas use `font-size-input`. iOS Safari zooms the page when an input's font is under 16px, so it is 16px on touch.
- **Breakpoints are for layout only:** number of columns, sidebar to tab bar, page padding. Use Tailwind's defaults `sm` 640, `md` 768, `lg` 1024px and add no custom ones. Never change a component's size at a breakpoint.
- **Build:** non-color tokens live in one `:root` block in `werewolf.css`, theme blocks hold only colors, and the touch block comes last, so `[data-theme="light"]` can never re-declare a size and undo touch. Standalone `dark.css` and `light.css` get the same touch block with their own selector. `packages/tokens/test/touch.test.mjs` checks the ladder in both themes and that a seed with `density` fails the build.
- **Native (E1, shipped in #134):** Joey chooses the touch column for Swift and Compose on 2026-10-13: `sm` 28, `md` 36, `lg` 44, `xl` 48, `size-target-min` 44 and `font-size-input` 16. Dimensions keep points in Swift, `dp` for control sizes/targets and `sp` for input text in Compose. Web CSS and mode JSON keep their existing base values; JSON describes the mouse base, while web CSS also carries the coarse-pointer overrides. Native components are generated from the specs and use the same touch column.

Components whose `size` prop is a control height accept `sm`, `md`, `lg` and `xl`, with `md` as the default: Button, Toggle, ToggleGroup, Input, Select, Combobox, Tabs, Textarea, Tokenizer, Switch, ColorPicker and Skeleton (`shape="control"`; a circular `xl` equals the `lg` circle, because Avatar has no `xl`). Parts that read `size-element-md` themselves (table header, calendar navigation, Command, dropdown menu items, sidebar rail, accordion title) are 32px on mouse and 36px on touch.

In Tailwind, `h-element-*`, `w-element-*` and `size-element-*` read these tokens, so they follow touch. 12 classes:

| Step | Height | Width | Width and height | Mouse | Touch (`pointer: coarse`) |
| --- | --- | --- | --- | --- | --- |
| sm | `h-element-sm` | `w-element-sm` | `size-element-sm` | 28px | 28px, hit area via `size-target-min` |
| md | `h-element-md` | `w-element-md` | `size-element-md` | 32px | 36px |
| lg | `h-element-lg` | `w-element-lg` | `size-element-lg` | 36px | 44px |
| xl | `h-element-xl` | `w-element-xl` | `size-element-xl` | 44px | 48px |

Not valid: no `-xs` element size (`sm` is the smallest control), no `h-sm`, `w-sm` or `h-md` shorthand. Use these classes.

### 9.9 Inline sizes

Fixed heights for small, non-interactive marks that sit in a line of text or on a row: Badge, Kbd, Token, a count, a reaction chip, the small button inside an Input group (Joey, 2026-11-08; pending review). They are not control heights, so they do not follow touch and have no `sm`/`md`/`lg`/`xl` ladder. A control that takes a tap still extends its hit area to `size-target-min`.

| Token | Value | Use |
| --- | --- | --- |
| `size-inline-xs` | 16px | Kbd `sm` |
| `size-inline-sm` | 20px | Badge `sm`, Kbd `md`, Token, the ConversationList unread count |
| `size-inline-md` | 24px | Badge `md`, the MessageBubble reaction chip, the Input group button |

Classes: `h-inline-*`, `w-inline-*`, `size-inline-*`, `min-h-inline-*` and `min-w-inline-*` with `xs`, `sm` and `md`. Use them instead of `h-4`, `h-5`, `h-6` on these components. Inline sizes ship to Swift and Kotlin with the other sizes, with the same value on every platform and input.

### 9.1 Icon size and variant

The docs and registry use Tabler Icons (MIT), but the system has no icon dependency: any icon set or icon font works, because components take any SVG-capable React node. Tabler ships outline and filled variants; mixing looks unfinished, so only two are allowed.

| Variant | Use for |
| --- | --- |
| outline | Default for every icon |
| `*Filled` (e.g. `IconHomeFilled`) | Selected or on state only: active nav item, toggled icon button, filled star or bookmark. The off state uses the outline icon of the same shape |

Do not change the `stroke` width; pick a different icon instead.

| Where | Icon size | Token |
| --- | --- | --- |
| Badges (next to `font-size-xs` text) | 12px | `size-icon-sm` |
| Inputs, selects, `sm`, `md` and `lg` controls, menu items | 16px | `size-icon-md` |
| `xl` controls (inputs and selects too), navigation (sidebar, tab bar) | 20px | `size-icon-lg` |

The three icon sizes are public tokens (Joey, 2026-11-09; pending review), shared by both modes and the same on touch: the icon does not grow, its target does. Classes: `size-icon-*`, `h-icon-*` and `w-icon-*`. A component that sizes the icons inside it by CSS uses `[&_svg:not([class*='size-'])]:size-icon-md`, so an icon with its own `size-*` class keeps it. The numeric `size` prop below equals the token (12, 16, 20). Specs bind icon parts to the tokens, and the Swift and Kotlin files carry them with the other sizes.

Always pass `size` on every icon; do not rely on the default width and height, which follow the font size. Import the `Icon`-prefixed names (`IconHome`) from `@tabler/icons-react`, which works in both Server and client components. Color comes from `color-icon-*` (or `color-text-<hue>` for hue icons, `color-icon-on-*` on solids). Any other size (empty states, illustrations) needs a design decision and must be a multiple of 4px.

### 9.3 Panel widths

Fixed-width panels use role tokens (Joey, 2026-10-15), as `w-panel-*`, `max-w-panel-*` or `min-w-panel-*`. Dialog and AlertDialog keep container widths (`max-w-md`); page layout keeps `max-w-*` too.

| Token | Value | Use |
| --- | --- | --- |
| `size-panel-sidebar` | 256px | Sidebar |
| `size-panel-popover` | 288px | Popover, Sidebar as a sheet on mobile |
| `size-panel-sm` | 320px | Tooltip maximum, HoverCard, small Sheet, the docs Theme panel |
| `size-panel-md` | 384px | Toast viewport |
| `size-panel-lg` | 448px | Medium Sheet |
| `size-panel-xl` | 640px | Bottom Sheet maximum width on wide screens |

Panel widths ship to Swift and Kotlin with the other sizes.

### 9.2 Spacing

Padding, gaps and margins: a 2px compact step, then the 4px grid (approved by Joey, 2026-10-15). T-shirt steps, like `font-size-*` and `size-element-*`, not a numeric ramp. The padding and gap of each control size are in the bundle table (9).

| Token | Value | Typical use |
| --- | --- | --- |
| `spacing-2xs` | 2px | Tight optical gaps |
| `spacing-xs` | 4px | Icon to label inside an `sm` control |
| `spacing-sm` | 8px | Icon to label, items in a toolbar |
| `spacing-md` | 12px | Padding of `sm` and `md` controls and of `lg` fields, rows in a dense list |
| `spacing-lg` | 16px | Padding of `lg` buttons, `xl` fields and cards, gaps between fields |
| `spacing-xl` | 24px | Padding of `xl` buttons and dialogs, gaps between groups |
| `spacing-2xl` | 32px | Gaps between sections inside a page |
| `spacing-3xl` | 48px | Gaps between page sections |
| `spacing-4xl` | 64px | Page margins on wide screens |
| `spacing-5xl` | 96px | Large section separation |

In Tailwind: `p-md`, `px-lg`, `gap-sm`, `m-xl`, `space-y-xs`, `top-md`. Spacing tokens do not feed widths or heights (`max-w-md` stays a container width); panel widths use `size-panel-*` (9.3). For other sizes the numeric scale is still the 4px grid (`size-4` is 16px).

Safe area (Joey, 2026-10-15): `spacing-safe-top`, `spacing-safe-right`, `spacing-safe-bottom` and `spacing-safe-left` are `env(safe-area-inset-<edge>, 0px)`. A component at a screen edge adds the inset of that edge to its own padding, never `max()`: `pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]` (Sheet, Toast, BottomNav). This calc form is the only arbitrary padding the registry test allows. Insets are 0 unless the page sets `viewport-fit=cover` (the docs app does). Classes `pb-safe-bottom`, `mt-safe-top`, `bottom-safe-bottom` exist for a bare inset. Web only: Swift and Kotlin do not get them, since native layouts have their own safe area. Avoid half steps like `px-1.5`.

### 9.4 App layout

Pending review (Joey asked for it 2026-10-20; layer order decided by Joey 2026-11-04). Every app screen with a Sidebar uses one layout: the Sidebar sits directly on the sunken canvas, and the page content sits in one inset panel filled with the page color. No new tokens.

| Region | Classes | Tokens |
| --- | --- | --- |
| Canvas | the row that holds both, `flex h-dvh bg-background-sunken` | `color-background-sunken` |
| Sidebar | `<Sidebar inset>`: sunken fill, transparent edge | `color-background-sunken` |
| Content | `<SidebarInset>`, a `main` that scrolls on its own. From md up: `m-sm rounded-page border border-border bg-background-page p-2xl`. Below md (the Sidebar is a Sheet): full bleed, `p-lg` plus the bottom safe area | `color-background-page`, `color-border`, `radius-page`, `spacing-sm`, `spacing-2xl`, `spacing-lg` |
| Sections inside | `gap-2xl` between sections, so the gap matches the padding | `spacing-2xl` |
| Cards inside | Card as it ships: `bg-background-surface border border-border`, no shadow (rule 9) | `color-background-surface`, `color-border` |

```tsx
<SidebarProvider>
  <div className="flex h-dvh bg-background-sunken">
    <Sidebar inset>...</Sidebar>
    <SidebarInset className="gap-2xl">
      <h1 className="text-heading-2">Overview</h1>
      ...
    </SidebarInset>
  </div>
</SidebarProvider>
```

Layer order (Joey, 2026-11-04): the canvas and the Sidebar are sunken, the inset panel is page, cards on it are surface with a border. Sunken under page under surface keeps the order of 5.1: the panel lifts off the canvas by its fill and its border, never a shadow. In light mode page is white and surface a step off white, so a card reads mostly by its border. Related metrics share one bordered frame divided by `border-s` or `border-t` instead of a row of small Cards (rule 11). Marketing pages (9.6), auth screens without navigation (9.5) and the docs site are out of scope.

Opening a record (pending review, Joey 2026-11-04): a right Sheet when people check a row and go back to the list (a few fields, no Tabs, no link of its own; an `?id=` in the URL is enough to come back to it); its own page when it has Tabs or history, needs a link to share, or people stay on it for long. The records list and detail in Pro open a page.

#### App screens drawn on the site

Joey's design language for screens the site draws as pictures (the homepage CRM scene, Pro showcase screens), confirmed 2026-11-01 against the first CRM comparison screen. Canvas and page follow the layer order above. Check new screens against it before showing them.

| Part | How |
| --- | --- |
| Canvas | `bg-background-sunken`. The app rail and any second column (for example a contact list with its sections) are `<Sidebar inset>` on the canvas, forced visible (`flex`) because the picture is always desktop sized. Keep secondary columns whole: every list and section the real app would have |
| Page | One `<SidebarInset>` floating on the canvas: `m-sm ms-0 rounded-page border border-border bg-background-page p-2xl`, no shadow. Sections inside are `gap-xl` |
| Header | A top row (Breadcrumb, a `sm` search Input, a ghost icon Button), then the title row: `text-heading-2`, a count Badge, `md` actions with one solid primary |
| Metrics | One bordered frame divided by `border-s`, cells `px-xl py-lg` (DataTrend). Never a row of small metric Cards |
| Cards | `rounded-container border border-border bg-background-surface` (Card as it ships, Joey 2026-11-04; the homepage CRM scene drawn before that still uses `bg-background-page`), no shadow, padded `px-lg py-md` (rules 7, 9). Title `text-sm font-medium` |
| Color | Tokens only. Chart fills `bg-chart-*`; in tables only status and type carry color (Badge) |

### 9.5 Focus layout

Pending review (Joey asked for the page shells, 2026-10-27). One task with no navigation: sign in, sign up, verify a code, accept an invite. The `focus` shell of a screen recipe (`components/screen-recipe.schema.json`). No new tokens.

| Region | Classes | Tokens |
| --- | --- | --- |
| Canvas | `grid min-h-dvh bg-background-page`; with a side panel `lg:grid-cols-2` | `color-background-page` |
| Column | a `main`, `flex flex-col px-lg py-xl`, `sm:px-2xl` | `spacing-lg`, `spacing-xl`, `spacing-2xl` |
| Brand | logo and product name at the top of the column, `gap-sm` | `spacing-sm` |
| Task | centered in the leftover height (`flex-1 justify-center py-3xl`), one column `mx-auto w-full max-w-sm gap-2xl`: heading block, then the form | `spacing-3xl`, `spacing-2xl` |
| Footer | one row of small links (`text-xs`) at the bottom of the column | `font-size-xs` |
| Side panel | optional, from `lg` up only: a quote, a product image or a soft fill. Never a second form | `color-background-sunken` or a soft hue fill |

The form sits on the canvas, not in a Card; a Card is allowed only when the page shows a second, unrelated block beside it. Controls in the task use one size (`lg`), and the primary Button is full width. Below `lg` the side panel is not rendered.

### 9.6 Marketing layout

Pending review (Joey asked for the page shells, 2026-10-27). A public page: landing, pricing, changelog. The `marketing` shell of a screen recipe. No new tokens.

| Region | Classes | Tokens |
| --- | --- | --- |
| Canvas | `flex min-h-dvh flex-col bg-background-page` | `color-background-page` |
| Header | sticky, `border-b border-border bg-background-page` (rule 12), content in the page column, `h-16` row, `gap-lg` | `color-border`, `spacing-lg` |
| Page column | `mx-auto w-full max-w-6xl px-lg` for navigation and wide sections; text sections narrow to `max-w-3xl` | `spacing-lg` |
| Section | a `section` with its own heading, `py-3xl` to `py-4xl`; neighbouring sections are separated by `border-t border-border` or by space, not both | `spacing-3xl`, `spacing-4xl`, `color-border` |
| Hero | one headline, one supporting line, one action row (one primary Button), one visual. Nothing else | |
| Footer | links in columns, `border-t border-border`, `text-sm text-text-secondary` | `color-border`, `color-text-secondary` |

Each section layout appears once per page. Content is readable without scrolling effects: a reveal never hides a section from a full-page capture or from a reader who does not scroll. Effects and decoration stay behind sections, never on the header or on forms.

### 9.7 Steps layout

Pending review (Joey asked for the page shells, 2026-10-27). A linear flow of several screens: onboarding, import, checkout. The `steps` shell of a screen recipe. No new tokens.

| Region | Classes | Tokens |
| --- | --- | --- |
| Canvas | `flex min-h-dvh flex-col bg-background-sunken` | `color-background-sunken` |
| Header | brand on the left, one quiet way out (sign out, close) on the right, `px-lg py-md`, `sm:px-2xl` | `spacing-lg`, `spacing-md`, `spacing-2xl` |
| Step panel | one panel `mx-auto w-full max-w-2xl rounded-page border border-border bg-background-page px-lg py-2xl`, `sm:px-3xl sm:py-3xl`, `gap-3xl` | `color-background-page`, `color-border`, `radius-page`, `spacing-3xl` |
| Progress | Stepper at the top of the panel, `size="sm"`, inside a `nav` | |
| Step body | the step's heading and fields | |
| Actions | Back (secondary) on the left, Next (primary) on the right, in the panel's last row | |

One step on screen at a time. Moving between steps keeps the panel in place and moves focus to the step heading.

### 9.8 Topbar layout

Merged in #311 (Joey decided the shape 2026-11-04). The `topbar` shell of a screen recipe: an app whose navigation is one flat row, with no groups or nested items. There is no limit on the number of links on desktop; navigation that needs groups or levels uses the Sidebar (9.4). No new tokens.

| Region | Classes | Tokens |
| --- | --- | --- |
| Canvas | `flex min-h-dvh flex-col bg-background-page` | `color-background-page` |
| Header | sticky, `z-sticky h-14 border-b border-border bg-background-page` (rule 12), content in the page column: brand, the links, search, account, `gap-lg` | `color-border`, `spacing-lg` |
| Links | the current link sets `aria-current="page"`, `text-text-primary` with a 2px `bg-accent` line under it, as on the underline Tabs; the others `text-text-secondary` | `color-text-primary`, `color-text-secondary`, `color-accent` |
| Page column | a `main`, `mx-auto w-full max-w-6xl px-lg py-2xl`, `sm:px-2xl`; sections `gap-2xl` | `spacing-lg`, `spacing-2xl` |
| Cards | Card as it ships, surface fill and border, no shadow; related metrics share one frame (rule 11) | `color-background-surface`, `color-border` |
| Below md | the links move to a BottomNav (3 to 5 destinations; the rest go behind a More item); the header keeps the brand and the account | |

The content sits straight on the page: there is no inset panel (rule 22 is the Sidebar layout).

### 9.9 Small screens

Merged in #311 (Joey, 2026-11-04). What each part of a screen does below md. Breakpoints change the layout only (9); none of these changes a component's size. A screen that names a `phone` view in its recipe renders that view below md instead of these rules (9.10).

| Part | Below md |
| --- | --- |
| Table for comparing columns (prices, metrics, a permission matrix) | Keeps its columns and scrolls sideways inside its container; the first column is pinned with `sticky start-0` and `border-e border-border` (rule 28) |
| List of records (customers, orders, tickets) | A `List` with `variant="cards"`: each row becomes two lines, the name and the main figure (`title`, `trailing`), then details and the status Badge (`supporting`); at least 44px tall (`size-target-min`); the other columns move to the record's page (rule 28) |
| Filters | The search field plus a Filters button that opens a bottom Sheet. Pagination keeps Previous, Next and the range shown |
| Metrics frame | Four metrics: a 2 by 2 grid in the same frame (`grid-cols-2 md:grid-cols-4`, dividers `border-s` and `border-t`), cells `px-lg py-md`. Three or five: one column divided by `border-t`. Never split into Cards |
| Charts | Full width, a fixed height, the legend under the chart. Axis labels thin out instead of shrinking under `font-size-xs` |
| Period and filters on a dashboard | The period toggle stays; the other filters go behind the Filters button |
| AlertDialog | Stays a centered dialog |
| Dialog that fits the screen | Stays a dialog, full width minus `spacing-lg` on each side. A dialog has no limit on what it holds (rule 29) |
| Dialog that has to scroll (several regions, a table, a preview) | A bottom Sheet that grows with its content, `size="lg"` (up to three quarters of the screen) or `size="full"` (rule 29) |
| Short choice (sort, pick one) | A bottom Sheet `size="sm"` |
| Form in a right Sheet | A bottom Sheet with a full-width primary Button |
| Form that needs its own link | A page with a sticky action bar: `border-t border-border`, padding plus the bottom safe area |
| Navigation | Sidebar: a Sheet of `size-panel-popover` (9.4). Topbar: a BottomNav (9.8) |

### 9.10 Mobile app (native)

Joey decided 2026-11-16 (pending review). The `mobile` shell of a screen recipe: a native phone app built from the generated SwiftUI and Compose components, with tab roots in a BottomNav, a navigation stack per tab and a top bar per screen. It has no web layout of its own (a web screen's `phone` view is its web form, below), so a recipe with `shell: "mobile"` declares `platforms` of `ios`, `android` or both (never `web`) and a `native` entry for each. The web `topbar` shell (9.8) is unchanged. The layout table of this shell comes with the first screen that uses it: its look is Joey's own design brief, and until then agents do not invent regions, sizes or tokens for it.

**On the web (Joey, 2026-11-30; pending review).** A web screen can ship its phone design as a `phone` view, named in its recipe next to `entry`. That view replaces the whole interface below md; it is not a reflow of the desktop screen, and the rules in 9.9 do not apply to it. It has the same structure, copy, states and shell behavior as the screen's native phone design: tab roots in the web BottomNav, a navigation stack per tab with Back, a top bar per screen, Sheets from the bottom edge and lists instead of tables. It is built from the free web components and the tokens, like any web screen. At md and up the desktop screen shows, unchanged. A recipe with `phone` ships on web; a recipe whose `shell` is `mobile` stays native only and has no `phone`.

## 10. Typography

Foundation values approved by Joey, 2026-10-15. Fonts: Geist (UI) and JetBrains Mono (code, labels), with system fallbacks. Fonts are referenced by name; the repo does not bundle font files.

Marketing display face (Joey, 2026-10-22; face replaced 2026-12-05, pending review): the docs homepage titles and the H1 of every page use Werewolf Dot through the docs site classes `font-display`, `text-display-1`, `text-display-2` and `text-display-statement`. It is the first piece of the Werewolf visual language: every glyph is drawn on the dot grid of the logo mark, doubled (capitals 14 rows with strokes two dots wide, x-height 10, descenders 4), lives as a bitmap in `packages/font/src/werewolf-dot.json` and is built into one variable font with three axes: `wght` (dot size; the titles use 400, where each stroke reads as two rows of dots), `ROND` (square to round dot) and `GRID` (the unlit dots, drawn in the text color through COLRv1, in the TTF only). Letter spacing stays 0 and display line height is 1.2 (24 rows), so letters and lines stay on one dot grid. It covers Basic Latin, full Vietnamese (precomposed and decomposed) and common Latin-1. It is not a token: components, docs page bodies and every generated theme keep the two families below.

| Token | Value |
| --- | --- |
| `font-family-sans` | `Geist, ui-sans-serif, system-ui, sans-serif` |
| `font-family-mono` | `'JetBrains Mono', ui-monospace, monospace` |
| `font-size-xs` / `-sm` / `-md` / `-lg` / `-xl` | 12 / 14 / 16 / 18 / 20 px |
| `line-height-xs` / `-sm` / `-md` / `-lg` / `-xl` | 16 / 20 / 24 / 28 / 28 px |
| `line-height-input` | 20px |
| `font-weight-light` / `-regular` / `-medium` / `-semibold` | 300 / 400 / 500 / 600 |
| `letter-spacing-display` / `-heading` / `-body` / `-normal` / `-wide` | -0.035em / -0.025em / -0.012em / 0em / 0.06em (web only; `tracking-*` classes) |

Grouped type roles (each has `-size`, `-weight`, `-leading`):

| Role | Size | Weight | Leading |
| --- | --- | --- | --- |
| `display` | 40px | 300 | 44px (with `tracking-display`) |
| `heading-1` | 32px | 300 | 38px |
| `heading-2` | 24px | 400 | 30px |
| `heading-3` | 18px | 500 | 24px |
| `body` | 14px | 400 | 20px |

Every size step has a dimension-valued line-height token. `text-xs/sm/md/lg/xl` sets its paired line height; `text-input` pairs with `line-height-input`. Body and sm are 14/20. All line heights are multiples of 4px. Existing 14px uses migrate to sm, 16px to md, and 18px to lg; the former small text step grows to 14px.

Do: use a role group (`heading-2-size` + `heading-2-weight` + `heading-2-leading`) for headings and body; use `font-size-*` for small UI text (labels, captions). Use mono for code, IDs and tabular numbers. Kbd shortcut hints use the UI font.
Don't: mix a role's size with another role's weight; don't use bold (700) since it is not in the scale; don't abbreviate names. Native outputs ship font sizes in `sp` (Compose) and points (SwiftUI).

## 11. Motion

**Draft.** `duration-fast` and `ease-standard` were the v1 pair; Joey approved the 2026-10-12 retune on 2026-10-14.

| Token | Value | Use for |
| --- | --- | --- |
| `duration-fast` | 160ms | Hover, press, focus, small state changes, tooltips, a new tab panel; the exit of a dialog, popover or menu |
| `duration-tactile` | 320ms | A thumb or dot latching into place: Switch thumb, RadioGroup dot. Only the moving part; the control's hover and pressed overlays stay on `duration-fast` |
| `duration-medium` | 250ms | Menus, popovers, expanding rows; the exit of a sheet, toast or panel |
| `duration-seat` | 380ms | Sliding seats and track fills: Tabs indicator, BottomNav pill, Progress fill |
| `duration-slow` | 400ms | Dialogs, sheets, page-level transitions |
| `duration-loop` | 2000ms | One cycle of a repeating animation: the Skeleton pulse and the indeterminate Progress. Not a transition: it has no `duration-*` class; `animate-pulse` reads it |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | State changes in place: hover, press, color |
| `ease-tactile` | `cubic-bezier(0.3, 1.35, 0.5, 1)` | A small overshoot as a thumb or dot latches. Only with `duration-tactile` |
| `ease-seat` | `cubic-bezier(0.2, 0.9, 0.25, 1)` | A weighted glide for sliding seats and track fills. Only with `duration-seat` |
| `ease-enter` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | Things arriving: decelerates into place |
| `ease-exit` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | Things leaving: accelerates away |
| `duration-spring` | 650ms | The run time of `ease-spring`. Only with `ease-spring` |
| `ease-spring` | `linear(0, 0.001 0.5%, 0.005 1.3%, 0.018 2.5%, 0.03 3.3%, 0.043 4%, 0.058 4.8%, 0.081 5.8%, 0.119 7.2%, 0.161 8.8%, 0.361 15.5%, 0.453 18.8%, 0.499 20.5%, 0.542 22.3%, 0.583 24%, 0.621 25.8%, 0.657 27.5%, 0.689 29.3%, 0.719 31%, 0.747 32.8%, 0.772 34.5%, 0.798 36.5%, 0.819 38.3%, 0.84 40.3%, 0.861 42.5%, 0.88 44.8%, 0.898 47.3%, 0.913 49.8%, 0.927 52.5%, 0.94 55.3%, 0.951 58.3%, 0.96 61.5%, 0.975 68.3%, 0.985 76%, 0.993 86.3%, 0.997 99.8%, 1)` | A bottom Sheet and its scrim: present, dismiss and the settle-back after a swipe. Web only |
| `scale-pressed` | 0.96 | Press feedback on buttons and other pressable controls |

**Spring (2026-11-18).** A bottom Sheet moves like the iOS system sheet, on a critically damped spring. The platform vendor does not publish the sheet's own spring, so `ease-spring` is SwiftUI's documented default spring, `Animation.smooth` (perceptual duration 0.5s, bounce 0), with the WWDC23 "Animate with springs" model: x(t) = 1 - (1 + ωt)·e^(-ωt), ω = 2π / 0.5s. A spring never quite ends, so CSS runs it for `duration-spring` (650ms, 0.26% of the distance left) and the curve is sampled into `linear()` within 0.001. The release velocity of a swipe is not carried into the curve. `packages/tokens/src/derive.mjs` computes the stops from those numbers. `ease-spring`, `duration-spring` and `color-overlay-scrim-sheet` are web only: native sheets take their dim and motion from the platform.

Native token files carry the shadow layers and the easing curves (not `ease-spring`). Press feedback is `scale-pressed` with `duration-fast` and `ease-standard`, together with the pressed overlay.

Respect `prefers-reduced-motion`: remove movement (no `scale-pressed`, no slides), keep only opacity or color changes. On web, put movement behind `motion-safe:`. Never drop a whole transition with `motion-reduce:transition-none` when it also carries a color, shadow or fade: list only the movement properties behind `motion-safe:` (`transition-opacity motion-safe:transition-[opacity,translate]`), so the color still eases. When the transition itself is behind `motion-safe:` and its duration is not, add `transition-none`: a duration with no property list animates everything, reduced motion or not. The one exception is the Loading rule below, which asks for one step. Loops (`animate-pulse`) go behind `motion-safe:` too, so they do not run at all.

Every component that changes visible state has motion. A new component is not done until it does:

- **Interactive elements** (buttons, toggles, checkboxes, tabs, nav items, close buttons) use `transition-control duration-fast ease-standard`. The one class transitions color, background, border, shadow, the press scale and the hover and pressed overlays, and never the focus ring. An overlay is a gradient layer, which a plain `transition-[background-color]` can't fade; `transition-control` can. Elements with no overlay may list their properties instead: `transition-[color,background-color,border-color]` for fields and links, `transition-[fill,stroke]` for SVG ratings. Never `transition-colors` or `transition-all`: they fade the focus ring in. Pressable controls add `motion-safe:active:scale-pressed`. One exception (Joey, 2026-12-12; pending review): full-width rows (List rows, Sidebar items, Navbar links) keep only the pressed overlay, because a row the width of its container shrinking reads as the block collapsing.
- **Arrivals** (dialogs, sheets, popovers, menus, tooltips, expanding rows, toasts) use the Sheet pattern: `transition-[translate,opacity] ... starting:opacity-0` with the slide behind `motion-safe:starting:`, `duration-medium` (`duration-slow` for dialogs and sheets, `duration-fast` for tooltips), `ease-enter`.
- **Departures** use `data-[state=closed]:animate-exit-<motion>`. They are keyframes, not transitions, because a layer that unmounts on close stays in the page only while an animation runs. Each accelerates away with `ease-exit`, one step faster than it arrived, and only fades under reduced motion:

| Class | Motion | Duration | Use for |
| --- | --- | --- | --- |
| `animate-exit-fade` | Fades out | `duration-fast` | Scrims, check marks, radio dots |
| `animate-exit-scale` | Fades and shrinks to 0.95 | `duration-fast` | Dialogs (from their center), popovers and menus |
| `animate-exit-slide-top`, `-right`, `-bottom`, `-left` | Slides out to that edge and fades | `duration-medium` | Sheets (to the edge they came from), toasts (to the right, the way a swipe dismisses them) |
| `animate-exit-collapse` | Folds its height from auto to 0 and fades | `duration-medium` | Accordion panels. Where height can't animate from auto it fades, then folds in one step |
| `animate-exit-spring-bottom` | Moves down off the bottom edge on `ease-spring`, without fading | `duration-spring` | A bottom Sheet only, like the iOS system sheet |
| `animate-exit-spring-fade` | Fades out on `ease-spring` | `duration-spring` | The scrim behind a bottom Sheet |

The two spring exits are the exception to `ease-exit`: they follow the iOS system sheet. Under reduced motion they fade on `duration-medium` and `ease-exit`.

- **Origin.** Popovers, menus and listboxes grow and shrink from the edge that faces their trigger: `data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left`. Dialogs are not anchored and stay centered.
- **A moving selection** slides one indicator between siblings instead of switching marks: Tabs, BottomNav, Sidebar, Navbar and a single-select ToggleGroup measure the selected item with `useIndicatorBox` (`lib/indicator.ts`) and move one mark over `duration-seat ease-seat`, behind `motion-safe:`. The docs site nav and the mega menu folder rail use the same hook and timing. Pagination does not slide (DECISIONS, navigation motion, low group). It slides only when the selection moves to another item: the first placement and a resize place it at once. Until it has measured, the selected item draws the same mark itself, so the selection never blinks.
- **Frequency.** The more often a thing happens, the less it moves. A command palette opened from the keyboard many times a day opens and closes at once. Nothing waits on motion when the keyboard drives it: Calendar slides a month in only from its paging buttons, and tokens added with Enter appear at once. Tooltips that sit together go in a `TooltipGroup`: once one has shown, the next opens at once, with no delay and no fade. Menu and listbox options highlight at once, since they follow the arrow keys.
- **The compositor.** Animate `opacity`, `translate` and `scale`. A Progress fill slides by the empty share (`--progress-empty`) instead of growing its width. Width or height only where a box must give up its space (an accordion panel, the sidebar column), and then the content inside keeps its size and is clipped, never rewrapped every frame.
- **Only what arrives.** A `starting:` style also runs when the page first draws, so content that was there at the first render (a panel open by default, a preset check, the first tab panel, the messages of a conversation that opens) carries `data-initial` and its entrance is written `not-data-initial:starting:*`. `useInitial` (`lib/presence.ts`) sets it, on the server too, and drops it on the first change. In a MessageList only messages after the last one arrive; older history and another conversation show at once.
- **Interruption.** A change the user can reverse quickly (hover, open and close, a moving selection) uses a transition, which carries on from wherever it is when the target changes. Never restart an arrival by remounting or re-keying the element: an indicator heading to one tab and sent to another turns from where it is.
- **Neighbours move with the change.** When something appears, grows or leaves, whatever sits beside or below it moves on the same clock: a new row opens its space while it arrives (the collapse pattern), an icon added beside a label opens its width and gap together, a label that changes length carries the control next to it. Nothing beside the change jumps in one frame at the end.
- **A part that comes and goes.** `Reveal` (`lib/reveal.ts`) opens a block's own space and folds it with `animate-exit-collapse`: TableSelectionBar, FileUpload rows and errors, FieldError, and the reply and attachments of Composer. A closing block keeps what it last showed, is `inert` from its first frame, and focus has already moved. In a parent with a gap it takes the gap back (`-mt-sm *:pt-sm`), so nothing jumps at the end. Rows the app removes itself (Alert, AttachmentPreview, ListItem) leave at once, and so do Tokenizer tokens: a token that shrinks would rewrap the lines around it.
- **Text and marks change in place.** A label, value or icon that changes (Copy to a check, Save to Saved) keeps the old and the new mounted in one cell and cross-fades them, so the old leaves as the new arrives and the baseline never moves. Swapping one element for another in one frame is the most common motion bug in generated UI (CodeBlock's copy button is the reference). `MarkSwap` (`lib/mark-swap.ts`) does it for a mark that follows a state: ToolCall, FileUpload, MessageBubble, Composer, TableHead and a read-only Checklist use it. It mounts a mark the first time it shows, hides the others from assistive technology and pauses a hidden spinner.
- **Feedback before the result.** A press shows first (`scale-pressed` and the pressed overlay), then the result. A spinner is turning on its first visible frame, never starting to turn after it appears.

Purely static containers (Card, Separator, Badge, Kbd, EmptyState, Metadata, Field apart from its error) need no motion of their own, but any interactive child they render must carry it. Overlay components that delegate to another animated component (Pagination to Button, ToggleGroup to Toggle, TableSelection to Checkbox) inherit its motion and need none extra. The Select list closes at once: its primitive removes it without waiting for an animation.

Loading: content never goes blank while the next content loads. A tab, a page of a table or a filter keeps what is on screen, dimmed to `opacity-pending` (7.3) and marked `aria-busy` (`pending` on TabsContent and Table). A Skeleton in the layout of the content shows only when there is nothing to keep, after about 150ms and for at least 300ms. A skeleton giving way to content, a pending dim and an image fading in over its blurred placeholder all use `duration-medium`; under reduced motion they change in one step. See 15, rules 17 and 18.

## 12. Naming conventions

Rules (property-first naming):

- **Property prefix always.** Every name starts with what it sets: `color-`, `radius-`, `corner-`, `size-`, `spacing-`, `font-size-`, `shadow-`, `blur-`, `saturate-`, `opacity-`, `duration-`, `ease-`, `scale-`, `border-width`, `outline-width-`, `outline-offset-`, `z-index-`.
- **Then the role, then the variant.** `color-background-raised`, `color-text-secondary`, `size-element-md`.
- **Hue after the property.** `color-text-green`, `color-background-green`, never `color-green-text`.
- **Plain status words.** `danger`, `success`, `warning`, `info`. They come from red, green, yellow, blue (5.3).
- **`*-on-*` names carry a property.** `color-text-on-accent`, `color-icon-on-accent`, `color-text-on-muted`. Never a bare `color-on-accent`.
- **Full words for properties.** `font-size-*`, `font-weight-*`, `font-family-*`. Scale steps are the only short forms (`xs`, `sm`, `md`, `lg`, `xl`, `med`).
- **Elevation names, not context names.** `shadow-low/med/high`.
- **No numeric ramps.** No `accent-1..12`, no `gray-500`.
- **`$root` is dropped** when flattening: `color.border.$root` is `color-border`, `color.accent.$root` is `color-accent`.

Lessons for agents (team hypotheses; round 1 of the vibe test, 2026-10-04, found no clear winner among naming variants, and round 2, 2026-10-08, found none beyond run-to-run noise either, so these stay unproven):

1. Keep the property prefix. Names without it get misused across properties.
2. Hue after property reads as "what, then which", and agents complete it correctly.
3. Plain status words beat clever ones.
4. A bare `on-accent` is ambiguous; `text-on-accent` tells the agent where it goes.
5. Missing tokens make agents hardcode. The planned `npx werewolf-ui lint` will flag hardcoded values and unknown names and suggest the nearest alias. Until it ships, fill gaps in the system instead of letting agents improvise.

Open naming questions the vibe test is set up to answer (`packages/vibe-test/src/variants.mjs`): page/surface/raised vs ordinal background names, `color-<hue>` vs `color-fill-<hue>`, shared vs separate icon tokens per hue, `danger` vs `error`. Current names stay until a round shows a clear gap.

## 13. Accessibility rules

- Text contrast targets in 5.5 are minimums. Never ship a token pair below them.
- `color-text-tertiary` reaches only 3:1, which meets WCAG AA for large text (24px, or 18.66px bold) but not for normal text. Use it for placeholders, timestamps and other non-essential text; do not use it for information a user must read to complete a task. (Proposed guidance; see 14.)
- Focus: every interactive element shows a visible focus outline in `color-focus-ring` (at least 3:1 on the page, guaranteed by the generator), `outline-width-focus-ring` wide and `outline-offset-focus-ring` away. Use `:focus-visible` on web. Don't animate the ring's color in.
- Hover and pressed must be visible on every fill: on accent and status solids, use their `-on-<solid>` overlays (5.6).
- Never rely on color alone: status needs an icon or a word; charts with more than 4 series need labels or patterns.
- Text on hue solids is not allowed (5.2).
- Never make text lighter with opacity. Secondary text uses the text tokens, which keep their contrast; opacity is only the three role tokens (7.3).
- Disabled controls use `color-text-disabled` and must also be non-interactive (`disabled` or `aria-disabled`), not just grey.
- Partial permissions (merged in #311, 2026-11-04): hide what the person's role can never use, its navigation item too; keep visible and disabled what they could get, with the reason in helper text or in a Tooltip on a focusable wrapper. A value they can read but not change is text, not a disabled field (rule 30).
- Long text (merged in #311, 2026-11-04): truncate only in fixed-width slots (table cells, list rows, Sidebar items, tabs) and keep a way to read it all; headings, body, errors and toasts wrap. Numbers and dates follow the page language (`Intl`) (rule 31).
- Dialogs: scrim behind (`color-overlay-scrim`), focus moved into the dialog and returned on close.
- Motion: respect `prefers-reduced-motion` (11).
- Touch targets: 44px minimum on touch, handled by the `pointer: coarse` block and `size-target-min` (9). Controls shorter than 44px on touch (`sm`, `md`) keep their look and extend their hit area; inputs can't, so touch-first screens use Input `lg` or `xl` (9).

## 14. Open design questions

| # | Question | Owner | Notes |
| --- | --- | --- | --- |
| 1 | Default `seed.accent` | Joey | Resolved: `#111111`, inverted in dark (#9, #11) |
| 2 | Sign-off on non-color drafts: sizes, type scale, shadows, motion | Designer | Foundation type, spacing, focus, glass and light shadows approved 2026-10-15; implementation pending review |
| 3 | Radius presets status | Designer | All four presets wait for the Designer's sign-off, including the 2026-11-21 set: `default` is the old `round`, `round` is the old `pill` with corner smoothing, `pill` keeps circular corners (`packages/tokens/src/radius.mjs`) |
| 4 | Spacing token names on the 4px grid | Joey | Resolved 2026-10-05: `spacing-2xs` to `spacing-5xl` as in 9.2 (extended 2026-10-15) |
| 5 | Icon mapping | Designer | Decided: `alias.json` is correct. `color-icon-primary` = text-primary, `color-icon-secondary` = text-secondary. Icons carry meaning at small sizes, so they stay at 4.5:1 or above, never at the 3:1 tertiary level. `theme.mjs` modeling is being aligned in PR #8 |
| 6 | Scope of `color-text-on-muted` | Designer | `alias.json` describes it as strong text on "any *-muted background", but it is only checked on `color-accent-muted`. Treat it as accent-muted only |
| 7 | `color-text-tertiary` usage at 3:1 | Designer | Confirm the guidance in 13 |
| 8 | Light mode `raised` equals `page` (both white) | Designer | Floating layers rely on border and shadow |
| 9 | Shadows are the same in both modes | Designer | Addressed 2026-10-09, approved 2026-10-14: dark shadows are darker and carry a light top edge, see 7.1 |
| 10 | Native overlay blend helper API | Designer + dev | Planned |
| 11 | Display P3 output | Designer + dev | Not done; all outputs are sRGB |
| 12 | Naming variants in the vibe test | Team | Round 1 ran 2026-10-04 (5 variants, 10 prompts, 2 judges): no clear winner, current names kept. Round 2 ran 2026-10-08, completed with a GLM agent and a second-vendor judge (2 repeats, 3 judges, token and class mode): no variant beat the run-to-run gap on automated counts, current token and class names kept; judges preferred short class names by about 3/25 (reference only). Pairing-rules variant next (`docs/vibe-test/2026-10-08-r2.md`) |
| 13 | `info` status alias | Designer | Resolved 2026-10-09: `info` status tokens from blue (5.3) |
| 14 | Native sizes | Joey | Resolved 2026-10-13, E1 shipped in #134: Swift and Compose use the touch column (`sm` 28, `md` 36, `lg` 44, `xl` 48, `size-target-min` 44, `font-size-input` 16), see 9 |

## 15. Composition rules

Tokens set the values; these rules set how they combine. The full version, with a reason and a do/avoid example for each rule, is the design skill: [skills/werewolf-design/SKILL.md](skills/werewolf-design/SKILL.md) routes the task and `skills/werewolf-design/references/` holds the rules. `npx werewolf-ui init` installs that folder (see `docs/cli.md`), so agents building with Werewolf read the same rules. Keep both in sync: change a rule here and in the skill in the same PR.

| # | Rule | Werewolf binding |
| --- | --- | --- |
| 1 | Content text is 14px | `text-body` for copy, `text-sm` in `sm`, `md` and `lg` controls and for secondary text, 12px `text-xs` for badges, tokens, captions. 16px and up only for headings and `xl` controls |
| 2 | Headings use sentence case | No Title Case, no `uppercase`. Names keep their owner's casing |
| 3 | Letter spacing comes from the type role | Only the `tracking-*` role classes (`tracking-display`, `-heading`, `-body`, `-normal`, `-wide`); never an arbitrary `letter-spacing` |
| 4 | No bold | Heading weight comes from the role. Emphasis is `font-medium`; `font-semibold` only when medium can't separate two labels. 700 is not in the scale (10) |
| 5 | Inline code is 0.9em | `code-inline` (mono family at `0.9em`) inside sans text |
| 6 | Related things sit closer | Title to description `gap-xs`/`gap-sm`, field to field `gap-lg`, group to group `gap-xl`. Inner gap at least one step smaller than the outer gap |
| 7 | Vertical padding around text is one step smaller | For blocks you pad yourself: `px-lg py-md`, not `p-lg`. `h-element-*` controls already handle it |
| 8 | Icons line up with the first line | Icon in a `h-[1lh]` box, `items-center`; size matches the text (9.1) |
| 9 | A shadowed layer gets a ring, not a border | `ring-1 ring-border` with `shadow-*`, glass layers too. Page cards are borderless `surface-panel` (a transparent border kept for forced colors, `shadow-panel`). In dark, `shadow-*` already draws a light top edge (7.1): add no highlight of your own |
| 10 | Nested corners are concentric | Outer = inner + gap when the gap is 8px or less (8) |
| 11 | No Card inside a Card | Use spacing, `border-t border-border` or a `bg-background-sunken` block |
| 12 | Sticky bars use a border | `border-b border-border` (or `material-thin`), never a shadow |
| 13 | Hover and press fade over 160ms, overlays included | `transition-control duration-fast ease-standard`; on elements with no overlay, list the properties, such as `transition-[color,background-color,border-color]` or `transition-[fill,stroke]` for SVGs. Never `transition-colors` or `transition-all` (they fade the focus ring) |
| 14 | Collapsing content keeps its size | Animate a clipping wrapper with `duration-medium`, `ease-enter` / `ease-exit`; the content never shrinks or reflows |
| 15 | Dialogs stay mounted | Control with `open` and `onOpenChange`, never `{open && <Dialog>}` |
| 16 | Element sizes come from twelve classes | `h-element-*`, `w-element-*`, `size-element-*` in `sm`, `md`, `lg`, `xl`; `md` is the default. One step per region, never two neighbouring steps in one row. No `-xs` step and no t-shirt shorthand (9) |
| 17 | Never blank content while the next content loads | Change it in a transition and mark it `pending` (TabsContent, Table): `opacity-pending`, `aria-busy`. Skeleton only for a first load, after about 150ms, at least 300ms (`useSkeletonDelay`), in `SkeletonGroup`; lines at the text's own size (`h-lh`), controls `shape="control"` at the control's `size` |
| 18 | Images keep their space and fade in | `Image` with `ratio` and an inline blurred `placeholderSrc`; the full image fades in with `duration-medium`, no fade under reduced motion. In Next.js, `next/image` with `placeholder="blur"` for static images |
| 19 | Opacity comes from three role tokens | `opacity-pending` (content while it loads), `opacity-disabled` (non-text content in a disabled control), `opacity-subtle` (decorative imagery). No other step, no color alpha (`/60`), never on text to make it lighter: use `text-text-secondary` (7.3) |
| 20 | Glass only on floating layers, two at most | `material-thin` (bars), `material-thick` (sheets, popovers, dialogs, menus), `material-refract` (fixed-size elements only), `material-clear` (showcase glass over Werewolf colors, primary text only). At most 2 glass layers on a screen; never on the page, cards, list rows or inside long scrolling lists; reduced motion gets no animated highlight (7.2) |
| 21 | Every state change a component makes is visible in motion | New components are not done without it. Hover, press and focus change color properties over `duration-fast ease-standard`; arrivals (dialogs, sheets, popovers, menus, tooltips, expanding rows) animate in with `ease-enter`, `duration-medium` (dialogs and sheets `duration-slow`), and leave with `data-[state=closed]:animate-exit-*` (`ease-exit`, one step faster); slides behind `motion-safe:` (11). Anchored layers grow from their trigger's side. Nothing animates on an action repeated from the keyboard many times a day. Static containers are exempt; delegated interactive children must carry motion |
| 22 | App content sits in one inset panel | `<Sidebar inset>` on the sunken canvas beside `<SidebarInset>`, a page-filled panel (9.4). SidebarInset owns the page padding (`p-2xl`, `p-lg` below md): never pad the content again or wrap the page in a Card. Sections inside are `gap-2xl`; related metrics share one bordered frame divided by `border-s` / `border-t` |
| 23 | Icons come from one set, logos are real or plain text | One icon set at its default stroke, `size` on every icon, color from `text-icon-*`, filled only for a selected or on state (9.1). No hand-drawn inline SVG icons. Other products' marks come from `Logo`; a product with no mark is its name in plain text, never a letter in a colored square |
| 24 | Don't ring the thing you want noticed | A ring is focus (`focus-ring`) or a picked tile (`ring-accent`), never emphasis. Lift a featured card by position, its own surface, a `Badge` or its primary Button |
| 25 | AI features show what the AI does | No sparkle, wand or star decoration, no purple or gradient as the AI color: the accent stays the product's. Show the request, a typing indicator, the answer arriving in place, then sources |
| 26 | Edges line up or sit a gap apart | No edges 1 to 3px apart: align them exactly or part them by at least `spacing-sm`. Dots, badges and rings sit inside their parent's padding |
| 27 | A dialog with several regions puts each in a sunken well | Merged in #311. Two or more regions: `bg-background-sunken border border-border`, no shadow, 4px or 8px in, radius `max(radius-page - gap, 0)`. No raised or surface card inside a dialog. One region and AlertDialog stay flat (8). Exception (Joey, 2026-12-23, pending review): a List inside a Sheet or Dialog keeps its surface fill and `shadow-panel` and takes a `border-border` edge |
| 28 | A table on a phone either scrolls or becomes rows | Merged in #311. Compare columns: scroll sideways, first column `sticky start-0 border-e`. Records: two lines a row, 44px at least, other columns on the record's page. Never shrink the text (9.9) |
| 29 | Below md, an overlay changes frame by what it holds | Merged in #311. AlertDialog and a dialog that fits stay dialogs; one that scrolls becomes a bottom Sheet `lg` or `full`; a form with its own link is a page with a sticky `border-t` bar (9.9) |
| 30 | Hide what a role can never use, explain what it can't use yet | Merged in #311. Hidden: never allowed. Disabled with a reason (helper text, Tooltip on a focusable wrapper): could be allowed. Read-only values are text (13) |
| 31 | Cut text only where the slot has a fixed width | Merged in #311. `truncate` in table cells, list rows, Sidebar items and tabs, with a way to read it all; headings, body, errors and toasts wrap; numbers and dates through `Intl` in mono `tabular-nums` (13) |
| 32 | Knobs, thumbs and keys are raised, their rails recessed | Pending review (Joey, 2026-11-15). A knob or thumb is `border border-border bg-background-raised shadow-low` (`bevel-raised` is paused, 5.6), and a selected segment or neutral key is `surface-seat` (7.1); its rail or track keeps its fill and adds `shadow-inset`, except the Slider and Progress rails, which are flat fills (Joey, 2026-11-22, pending review). The active indicator (range, selected tick and label) is `color-accent`. A Slider grip is one 2px `bg-current` line with `text-text-tertiary`, drawn inline. One exception (Joey, 2026-12-17): Slider `variant="inline"`, a row that prints its label and value inside the track, keeps segmented Tabs' recessed list (`bg-background-sunken border border-border shadow-inset`) and fills with `surface-seat`, because the fill holds the label and needs the seat's text contrast; its handle is the 2px grip line, and the row keeps a color-only press (11). No uppercase or letter-spaced labels. Never `gloss-on-*` (Button only), never `shadow-inset` on a card, field or floating layer (5.6, 7.1) |

Enforced by tests (planned, in the rules PR): no `font-bold`, no `tracking-*`, no `border` with `shadow-*` on the same element in `registry/`. Rule 19 is enforced now: `apps/docs/test/registry-classes.test.ts` fails on a raw opacity class or a color alpha in `registry/` and the docs site.
