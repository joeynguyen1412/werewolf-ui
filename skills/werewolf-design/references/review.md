## What you see, what you do

| You see | You do |
| --- | --- |
| A row of small Cards for related numbers | One bordered frame divided by `border-s` or `border-t` (rule 22) |
| A Card inside a Card | Spacing, a `border-t border-border` divider or a sunken block (rule 11) |
| Every gap the same size | Inner gaps one step smaller than the gap outside them (rule 6) |
| A spinner where the content was | Keep the content on screen, mark it `pending` inside a transition (rule 18) |
| A menu, sheet or dialog that appears or vanishes in one frame | An `ease-enter` arrival and a `data-[state=closed]:animate-exit-*` exit (rule 14) |
| A hex value, `opacity-60`, a `/60` alpha or `tracking-*` | The token class. If no token fits, stop and name the missing token (rules 3 and 20) |
| `font-bold` or Title Case | `font-medium` or the heading role, sentence case (rules 2 and 4) |
| A `border` and a `shadow-*` on one layer | `ring-1 ring-border` with the shadow (rule 9) |
| An `md` Input beside an `lg` Button | One size step for the whole row (rule 17) |
| Edges 1 to 3px apart, or words touching their box | Line them up exactly, or part them by at least `gap-sm` (rule 26) |
| A hand-drawn icon, or a letter in a colored square as a logo | An icon from the set, `Logo`, or the name in plain text (rule 23) |
| Sparkles, purple or a gradient on an AI action | A label that says what it does, and its work shown in place (rule 25) |
| An accent ring around the featured plan | Its position, a `Badge` or its primary Button (rule 24) |
| A lint finding you think is intentional | Look again on screen. If it still stands, say why in the hand-over note; never hide the element to clear it |

## Review with fresh eyes

When you review UI, yours or another agent's, judge what is on screen, not the plan or the code comments. Take screenshots first: desktop width and 390px wide, dark and light, and once with reduced motion. With the app running, `npx werewolf-ui check <url>` (or the MCP `check_page` tool) takes the first four and names faults it can see; open the screenshots either way.

- First ask: does this screen answer this product, or could it be any app in its category?
- Name the failure you see from The one idea, then check in this order: layout, hierarchy and density, motion, polish. Rank findings by how much of the screen they spoil, not by how easy they are to fix.
- Each finding: what you see, the screenshot that shows it, the fix in one line and the rule number.
- Run `npx werewolf-ui lint` on the changed files. A clean lint is needed, not enough.
- Don't fix anything during the review, and don't soften a finding because the screen is nearly done. If nothing is wrong, say "nothing" and list the screenshots you looked at.
