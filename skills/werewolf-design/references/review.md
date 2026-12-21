## What you see, what you do

Pair with: the reference file for every rule a finding names (`references/surfaces.md`, `references/motion.md`, `references/layout.md`, `references/glass.md`, `references/size-loading.md`, `references/identity.md`, `references/type.md`, `references/spacing.md`).

| You see | You do |
| --- | --- |
| A row of small Cards for related numbers | One Card divided by `border-s` or `border-t` (rule 22) |
| A Card inside a Card | Spacing, a `border-t border-border` divider or a sunken block (rule 11) |
| Every gap the same size | Inner gaps one step smaller than the gap outside them (rule 6) |
| A spinner where the content was | Keep the content on screen, mark it `pending` inside a transition (rule 18) |
| A menu, sheet or dialog that appears or vanishes in one frame | An `ease-enter` arrival and a `data-[state=closed]:animate-exit-*` exit (rule 14) |
| A hex value, `opacity-60`, a `/60` alpha or a `tracking-*` other than `tracking-display` with `text-display` | The token class. If no token fits, stop and name the missing token (rules 3 and 20) |
| `font-bold` or Title Case | `font-medium` or the heading role, sentence case (rules 2 and 4) |
| A `border` and a `shadow-*` on one floating layer | `ring-1 ring-border` with the shadow (rule 9) |
| `border border-border` on a page Card, or a shadow class added to one | Remove it: a Card is a borderless `surface-panel` (rule 9) |
| `ring-accent` on a field's focus | `border-focus-ring` with `ring-4 ring-border` and `glow-accent`, on `bg-background-well` with `border-border-strong` (rule 9) |
| A hand-made toggle, slider or progress bar | The component: `bg-background-track shadow-inset` rail, `surface-heat-track` for the active part (rule 9) |
| `material-chrome` over a photo, a video or user content | `material="thin"` on BottomNav; `material-thick` on other layers (rule 21) |
| An `md` Input beside an `lg` Button | One size step for the whole row (rule 17) |
| Edges 1 to 3px apart, or words touching their box | Line them up exactly, or part them by at least `gap-sm` (rule 26) |
| A hand-drawn icon, or a letter in a colored square as a logo | An icon from the set, `Logo`, or the name in plain text (rule 23) |
| Sparkles, purple or a gradient on an AI action | A label that says what it does, and its work shown in place (rule 25) |
| An accent ring around the featured plan | Its position, a `Badge` or its primary Button (rule 24) |
| A lint finding you think is intentional | Look again on screen. If it still stands, say why in the hand-over note; never hide the element to clear it |
| A screen that matches a default AI look, or that still works with a competitor's name | Stop and return to the product's idea. It fails the swap test |

## Four default AI looks

If a screen shares three or more traits with one of these, stop and return to the product's idea.

1. **Paper edition.** Serif headline, one italic accent word, tiny mono labels everywhere.
2. **Launch page.** Black background, purple or neon ambient glow, tilted product screenshot.
3. **Generic dashboard.** Top row of four identical KPI cards with sparklines, a large chart below, and a table below that.
4. **Dark dev tool.** Dark grid or dot background, glowing gradient-bordered cards, a generic terminal mockup that shows nothing specific.

Telling yourself "don't be generic" often slides into the studio portfolio cliché: an off-white canvas, a giant headline, numbered mono labels like `01 / 02`, a live clock or city name in the header. Aim for specificity to the product, not minimalism for its own sake.

## Review with fresh eyes

When you review UI, yours or another agent's, judge what is on screen, not the plan or the code comments. Take screenshots first: desktop width and 390px wide, dark and light, and once with reduced motion. With the app running, `npx werewolf-ui@latest check <url>` (or the MCP `check_page` tool) takes the first four and names faults it can see; open the screenshots either way.

- Swap test: replace the product's logo and name with a competitor's. If nothing on screen feels off, the screen fails: the product's real idea never made it into the layout or copy.
- Name the failure you see from The one idea, then check in this order: layout, hierarchy and density, motion, polish. Rank findings by severity and how much of the screen they spoil, not by how easy they are to fix:
- **P1 (broken or unreadable):** overflow or clipped content, failed contrast (wrong text color on `bg-accent` or status solids, text dimmed with opacity), hidden or keyboard-unreachable actions, missing disabled reason, or content blanked during a transition (rules 18, 20, 28 to 30).
- **P2 (structure, hierarchy and motion):** crowded or boxed layouts (Card inside Card, row of KPI cards), flat hierarchy, invented colors/tokens or AI clichés, missing enter/exit motion or conditionally mounted Dialog, `border` paired with `shadow-*`, mixed control sizes in one row, or glass misuse (rules 1, 6, 9, 11, 13 to 17, 21 to 25).
- **P3 (craft and polish):** Title Case or `font-bold`, custom `tracking-*`, mismatched nested radii, 1 to 3px edge offsets, raw inline code, or wrong truncation (rules 2 to 5, 7, 8, 10, 12, 26, 31).
- Each finding: severity (P1, P2 or P3), what you see, the screenshot that shows it, the fix in one line and the rule number.
- Run `npx werewolf-ui@latest lint` on the changed files. A clean lint is needed, not enough.
- Don't fix anything during the review, and don't soften a finding because the screen is nearly done. If nothing is wrong, say "nothing" and list the screenshots you looked at.
