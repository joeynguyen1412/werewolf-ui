# Theme panel: radius levels, gray tint and one panel

Date: 2026-10-14. Status: approved (Joey, 2026-10-14).

## Goal

A user can shape the whole look of the system from one place, not just the color. Today the seed has three choices (`accent`, `gray-tint`, `radius-base`), the CLI and MCP accept all three, but the docs site lets you try only the accent. Radius has three presets with a big jump from `default` (8px buttons) to `pill` (full buttons), and nothing in between.

After this change:

1. Radius has four levels from square to round. `default` stays level 2 and stays the default seed.
2. The docs site has one Theme panel in the header: mode, accent, gray tint and radius, with the whole site as the live preview.
3. The panel hands the result to a project as a copyable `npx werewolf-ui theme ...` command, next to the existing Copy CSS and Download.

## Decisions (Joey, 2026-10-14)

- Four radius levels. Level 1 keeps `sharp` (2/4/6/8). Level 2 is `default` (unchanged). Level 3 is a new preset `round`. Level 4 is `pill`, raised so each step is at least as round as level 3.
- Names: keep the published names and add one: `sharp`, `default`, `round`, `pill`. Seeds written for `0.1.0-alpha.0` keep working.
- `radius-inner` is capped at 6px for every seed, presets and px values alike. At 8px the 16px Checkbox becomes a circle and reads as a radio button. Today a `"12px"` seed already produces that; the cap fixes it.
- Also in scope: gray tint in the docs picker, one Theme panel replacing the separate accent and mode controls, and a Copy command button.
- The panel is a Popover from the header, not a Sheet. The page itself is the preview.

## Scope

In:
- `packages/tokens/src/derive.mjs`: `RADIUS_PRESETS` gains `round`, `pill` changes, `radiusScale` caps `inner`. It exports `RADIUS_PRESET_NAMES` as the one list of names.
- `packages/core/src/theme.mjs` and `packages/mcp/src/schemas.mjs`: validate against `RADIUS_PRESET_NAMES` instead of their own copies of the list, and the error text names the four presets.
- `docs/cli.md` and `packages/cli/README.md` name the four presets; the CLI usage line keeps `--radius-base <preset|px>`.
- `apps/docs`: a new `theme-panel.tsx` replaces `AccentPicker` and `ThemeSwitch` in the header. `lib/theme.ts` builds from a full seed, not only an accent. `lib/site-prefs.ts` stores the tint and radius. `en` and `vi` dictionaries.
- Docs text: DESIGN.md 2 (seed table) and 8 (radius table), `docs/DECISIONS.md` (new dated entry), `docs/cli.md`, `packages/tokens/README.md`, `packages/mcp/README.md`, `apps/docs/lib/docs/installation.ts` (EN and VI: "Preview your theme with the Theme panel in the header").
- Tests listed under Testing.

Out:
- No new public token. The radius tokens and their names stay as they are; only preset values change.
- No new seed choice. Font, density and shadow strength stay out: fonts are fixed (Geist and JetBrains Mono), density was removed on 2026-10-10 in favor of per-region `size`, and shadow strength would be a new seed choice for Joey to decide separately.
- No curated theme presets ("one-tap combos"). Not picked.
- No `seed.json` download. The copied CLI command writes the consumer's seed and stylesheet in one step.
- No change to the default seed (`#111111`, tint 0, `default`).
- The ColorPicker registry component does not change. The panel nests the existing ColorPicker.

## Radius scale

Values in px. `item` is `max(container - 5, 0)` as today. `full` is always 9999.

| Level | Preset | `inner` | `item` | `element` | `container` | `page` | Change |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `sharp` | 2 | 1 | 4 | 6 | 8 | none |
| 2 | `default` | 4 | 7 | 8 | 12 | 16 | none (default seed) |
| 3 | `round` | 6 | 11 | 12 | 16 | 20 | new |
| 4 | `pill` | 6 | 15 | full | 20 | 28 | container 16 to 20, page 24 to 28, item 11 to 15 |
| | px `N` | min(max(N - 4, 0), 6) | max(container - 5, 0) | N | N + 4 | N + 8 | inner capped at 6 |

Rules the table follows, checked by tests:
- Every token is non-decreasing from level 1 to level 4, and `element`, `container` and `page` strictly increase.
- `radius-inner` never exceeds 6px, so a 16px box keeps visible corners and never reads as a circle.
- `round` follows the px formula for `N = 12` except for the inner cap, so `"12px"` and `round` produce the same scale.
- `radius-item` stays concentric with `radius-container` (5px inset, 2026-10-08 decision).

Consequences for consumers on `0.1.0-alpha.0`:
- A `pill` seed gets rounder cards (16 to 20px) and dialogs (24 to 28px) on the next token build.
- A px seed above 10px gets a smaller `radius-inner` (for example `"12px"`: 8 to 6).
- Both are listed in the DECISIONS entry and the release notes for the next alpha.

## Gray tint steps

`gray-tint` stays a 0..1 number in the seed. The panel offers three steps:

| Step | Label (EN / VI) | Value |
| --- | --- | --- |
| 1 | None / Không | 0 |
| 2 | Subtle / Nhẹ | 0.5 |
| 3 | Strong / Đậm | 1 |

- When the accent is an exact gray (r = g = b, such as the default `#111111`), gray tint has no effect: the greys take the accent hue, and an exact gray has none. A near-gray such as `#12161d` has a hue and takes the tint. The group stays visible but disabled, with the help line "Tint takes the accent's hue. Pick a colored accent to use it."
- The stored tint is kept when the accent turns into an exact gray (r = g = b), so picking a color again brings it back.
- Values outside the three steps (none can come from the panel today) show no selected step and are kept as they are.
- A single-select ToggleGroup lets a click on the selected item clear it (empty value). The panel ignores an empty value for tint and radius, so one step is always selected.

## Panel anatomy

```mermaid
flowchart TB
  Trigger["Header: Button sm secondary, IconPalette 16 + 'Theme' (aria-haspopup dialog)"]
  subgraph Panel["PopoverContent, align end, ~320px, radius-container"]
    direction TB
    Mode["Mode: segmented Tabs sm, System / Light / Dark (today's ThemeSwitch, moved)"]
    Accent["Accent: ColorPicker variant input, full width (nested popover), adjusted / flipped notice"]
    Tint["Gray tint: ToggleGroup sm, None / Subtle / Strong, disabled when the accent is an exact gray (r = g = b)"]
    Radius["Radius: ToggleGroup sm, 4 icon items + the selected name as text"]
    Export["Copy command (primary), Copy CSS, Download werewolf.css"]
    Footer["Reset to default, 'Saved in this browser.'"]
    Mode --> Accent --> Tint --> Radius --> Export --> Footer
  end
  Trigger --> Panel
```

- Each row is a Label above its control (`gap-xs`), rows separated by `gap-md`. Export and Footer sit below a Separator.
- Radius items use Tabler corner icons, 16px, outline, each with `aria-label` and `title` set to the level name: `sharp` IconBorderCornerSquare, `default` IconBorderCornerRounded, `round` IconBorderCornerIos, `pill` IconBorderCornerPill. The selected item does not change icon (these icons have no filled variant); ToggleGroup's own selected look marks it.
- The header loses the separate AccentPicker and ThemeSwitch. LanguageSwitch and Get started stay. On narrow screens the trigger shows the icon only, with `aria-label="Theme"`.
- Size: every control in the panel is `sm`, one step per region (DESIGN.md 9).
- Motion: the Popover's own enter and exit. Changing a choice re-themes the page with no transition while a ColorPicker drag is active (`data-theme-dragging`, as today); a click on a tint or radius step re-themes at once.

## Data flow

```mermaid
sequenceDiagram
  participant U as User
  participant P as ThemePanel
  participant T as lib/theme.ts (lazy)
  participant S as site-prefs
  participant H as head style + localStorage
  U->>P: pick accent / tint / radius
  P->>T: themeFor(seed)
  T-->>P: Theme (resolveTheme, same code as the token build)
  P->>T: overrideCss(theme)
  T-->>P: CSS of changed custom properties only
  P->>S: savePrefs({accent, tint, radius, css})
  S->>H: style#werewolf-docs-prefs, werewolf-docs-prefs key
  Note over H: prefsScript applies css before first paint on the next load
```

- `themeFor(seed)` takes `{ accent, 'gray-tint', 'radius-base' }`, cache key is the three values joined. `exportCss(seed)` follows.
- `overrideCss` needs no change: radius tokens are mode-shared, so they land in the `html:root` block and the touch block is rewritten whole, which the function already does when the root block changes.
- `SitePrefs` becomes `{ theme, accent, tint, radius, css }`. `tint` is a number or null, `radius` a preset name or "". null and "" mean the default seed value, so a fresh browser stores nothing and the default theme writes empty CSS.
- On load the panel rebuilds `css` from the stored choices with this build's tokens, as AccentPicker does today, so CSS a previous build left behind is replaced. Unknown stored radius names and tints outside 0..1 are dropped (stored as `""` or `null`, the default).
- Reset sets accent, tint and radius back to the default seed. It keeps the mode.

## Copy command

The command always carries all three choices, so running it in a project gives exactly the theme on screen even if the project's seed differs:

```bash
npx werewolf-ui theme --accent "#7c5cff" --gray-tint 0.5 --radius-base round
```

- Built by a pure helper `themeCommand(seed)` in `lib/theme-defaults.ts` (no color math, so the trigger does not load `lib/theme.ts`).
- The accent is the picked hex (lowercase, 6 digits), not the contrast-adjusted one: the CLI runs the same generator and adjusts it the same way.
- Help line under the buttons: "Run this in your project to apply the theme. Or copy the CSS and replace styles/werewolf.css."

## Error handling

- `resolveTheme` throws when a seed fails the contrast checks. Today the picker swallows the error and keeps the last good theme. The panel does the same. The tint step 0.5 is new to the docs picker, so the token tests add it to their seed sweeps (see Testing); with those green this stays a guard, not a user path.
- Clipboard failure (permission denied): the button label stays, no "Copied" state. No toast.
- `localStorage` unavailable: choices apply for the page view and are not saved, as today.

## Accessibility

- The trigger is a button that opens a non-modal Popover; focus moves into the panel and returns to the trigger on close (Popover default).
- Each row has a visible Label tied to its group (`aria-labelledby`). ToggleGroup is `type="single"` with arrow-key movement.
- Icon-only radius items carry `aria-label` with the level name; the selected level's name is also shown as text beside the group.
- The disabled tint group keeps its help text in the accessibility tree (`aria-describedby`).
- The adjusted / flipped accent notice keeps its current wording and stays inside the panel.

## Testing

- `packages/tokens/test/tokens.test.mjs`: the four preset scales exactly as in the table; `round` equals `"12px"`; inner capped for `"12px"`, `"20px"`, `round` and `pill`; non-decreasing and strictly increasing rules across the four levels; an unknown name error lists all four presets.
- `packages/tokens/test/opacity.test.mjs`: `RADII` gains `round` and the tints gain 0.5, so every opacity combination runs against them.
- `packages/tokens/test/theme.test.mjs`: the contrast checks pass for gray-tint 0.5 across the existing accent sweep.
- `packages/core/test/theme.test.mjs` and `packages/mcp/test/*`: `round` accepted; the error text names `sharp, default, round, pill`; an unknown name still fails.
- `packages/cli/test/theme.test.mjs`: `--radius-base round` writes the seed and the stylesheet.
- `apps/docs/test/theme.test.ts`: `themeFor` with tint and radius; `overrideCss` for a radius-only change emits a root block plus the whole touch block and no color rules; `themeCommand` output for the default and a custom seed.
- `apps/docs/test/header-controls.test.tsx`: replaced by panel tests: trigger opens the panel; each control saves to prefs; tint group disabled for an exact gray accent (r = g = b) and enabled for `#7c5cff`; Reset keeps the mode; stored invalid radius and tint are dropped.
- `npm test` passes in full; the PR body states the pass count.
- Browser check on the dev server: each radius level on the components index and a Dialog; tint steps with a colored accent in dark and light; Copy command output.

## Open items

- VI labels for the radius levels: "Vuông", "Mặc định", "Mạnh", "Tròn" (Joey, 2026-10-15; the draft was "Sắc", "Mặc định", "Tròn", "Viên thuốc").
- DESIGN.md 14, item 3 (radius presets draft vs signed off) stays open; this change adds `round` and new `pill` values that need the same sign-off.
