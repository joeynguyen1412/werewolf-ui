# Render check

Status: Joey chose all three options on 2026-11-02. The docs script, `npx werewolf-ui check` and the MCP `check_page` tool share `packages/cli/src/render-check.mjs`; the command and the tool shipped in `0.1.0-beta.0` (published 2026-11-03). Checked against `main` at `8900907` (2026-11-02).

Question: static lint reads source. Some faults only show once a page is drawn: a control too small to hit on a phone, text that a reveal never shows, a heading inside a picture of a screen, two edges a hair apart. Should Werewolf check the rendered page too, and where should that check live?

## What is true today

- `npx werewolf-ui lint` and the MCP `lint` tool read source files only. They can't see layout, computed sizes or what is on screen.
- The design skill now asks agents to review from screenshots (desktop and 390px, both themes, reduced motion) and to end with a hand-over note that says what was not checked. Nothing in the product takes those screenshots or reads them.
- The docs site has two Playwright scripts for its own checks (`apps/docs/scripts/check-component-previews.mjs`, `foundation-evidence.mjs`). They are not shipped.
- The MCP server has exactly five tools. A sixth is a decision for Joey.

## The prototype

`apps/docs/scripts/render-check.mjs` (`npm run check:render -w @werewolf-ui/docs -- <url> ...`) opens each URL in Chromium at 1440px with a mouse and at 390px with touch, in dark and light, scrolls through once so content that reveals on scroll gets its chance, and returns to the top. It writes a full-page screenshot per run and `report.json`, and prints named findings. Exit 1 when any finding fires. Start the docs first (`npm run dev`); `CHROME_PATH` points at another Chromium build when Playwright's own is missing.

| Finding | What it means | Rule |
| --- | --- | --- |
| `overflow` | The page scrolls sideways | DESIGN.md 9 |
| `small-target` | A control's hit area, its box or a `::before` or `::after` that extends it, is under `size-target-min` (24px with a mouse, 44px on touch). Inputs and links inside text are skipped. A link that is only words, outside the site's navigation, may be one line tall when a 24px circle on its middle touches no other target | DESIGN.md 9 |
| `heading-in-picture` | A heading inside a region that is both inert and hidden from screen readers, a picture of a screen. Its title belongs in a paragraph, out of the page outline | Page outline |
| `hidden-text` | A heading or paragraph that is laid out but fully transparent once the page has settled | Skill rule 18 |
| `near-tangent` | Two framed boxes stacked in one column whose left or right edges are 1 to 3px apart | Skill rule 26 |
| `reduced-motion` | With reduced motion on, something still moves or resizes in the first 1.5 seconds. One extra load per width | DESIGN.md 11 |
| `page-error` | An uncaught error while loading | |

A clean report means none of these checks fired, not that the page is right. The screenshots are the point: they are what the skill's fresh-eye review looks at.

## First results (docs site, 2026-11-02)

Run on the homepage, Installation, Design skill, Button and Table pages. Three real faults, all fixed in the same branch:

- The header logo link was 20px tall: under the 24px mouse target and the 44px touch target.
- The footer logo link was 32px tall on touch.
- The four Pro screen tabs on the homepage were 40px tall on a phone.

All three now extend their hit area with the same `::before` Button uses. One finding stands and is intentional: on a desktop the pinned homepage scene keeps the comparison heading inert until the scroll reaches it, so the check reads it as a picture.

False positives removed while building it, so they don't come back: skip links (visually hidden on purpose), a modal's inert background (inert but not hidden from screen readers) and content caught before the page hydrated (the check waits 2.5s before scrolling).

## Options

1. **Keep it a docs script.** Run it by hand before a homepage or docs change. No cost to users; nothing ships.
2. **`npx werewolf-ui check <url>` in the CLI.** Same checks against the user's running app. Playwright would be an optional peer dependency the command asks to install, so `init`, `add`, `theme` and `lint` keep their current install size. Needs `docs/cli.md`, a `WW_*` code for a missing browser, and Windows coverage in the consumer matrix.
3. **A sixth MCP tool, `check_page`.** Agents could screenshot and check their own work without a person. Breaks the five-tool rule, so it is Joey's call; it would reuse option 2's code.

Recommendation: option 1 now, option 2 after the alpha has users who ask for it, option 3 only if agents keep skipping the review step with option 2 available.

## Every night

**Render check** (`.github/workflows/render-check.yml`) runs this check once a night on GitHub Actions, on a production build of `main`, against every page in the sitemap in both languages. The Pro app under `/pro` is another repository and is left out. The build runs on the Actions machine and the check opens nothing else, so the live site, its analytics and its hosting are not part of the result.

The result is the [`render-check` branch](https://github.com/joeynguyen1412/werewolf-ui/tree/render-check): a page to read (`README.md`), `report.json` for a program, and a picture of each open fault with a ring around it. The branch is one commit that every night replaces. Full-page screenshots of the pages that changed stay with the run for 7 days.

| In the report | Meaning |
| --- | --- |
| New | Not there last night, and seen again on a second look at the page |
| On more pages | Open already, and now also on a page or width where it was not |
| Still open | Reported before and still there, with the date it was first seen |
| Fixed | Open last night, and neither look sees it any more |
| Seen in one look only | Not counted. A control that shows up here often points at a check that needs work |
| Known, left out | Listed in `apps/docs/scripts/nightly-render-known.json` |

One finding exists only here: `page-load`, a page that answers with an error, does not finish loading, or whose scripts never start.

**A run without a result is red, never a quiet night.** The run fails when the browser or the build fails, when the sitemap is empty, when more than one page in ten does not load, when last night's report can't be read, or when the check misses the two faults on a page built to have them. The branch then keeps the older report, so check the date in it.

**One fault is one kind of control.** Every cell of a grid shares a `data-slot`, so a picker with hundreds of emoji buttons that are too small is one fault, not hundreds. Last night is still compared control by control and page by page: a new one makes the fault news again.

**To leave out an intended finding**, add an entry to `nightly-render-known.json`: `paths`, `views`, `name`, a `reason`, the date in `added`, and `where` as one control or its kind (`button[data-slot=carousel-indicator]`). With `notes`, it matches those sizes only, so a control that gets smaller is reported again. Without `notes` any size matches: use that only where the size means nothing, such as the scaled-down cards on `/components`. An entry that no longer matches anything is named in the report. The list holds what a spec or the code says is on purpose, and the exceptions Joey accepts.

First full run, on the pull request that added the workflow (2026-12-23): 42 minutes for 220 pages, no page failed to load and no finding showed up in only one look. 26 pages had findings, nearly all of them `small-target`.

## Limits

- Heuristics, not proof. `near-tangent` looks only at framed siblings in one column; `small-target` trusts the size of a pseudo-element, and gives only text links the spacing that WCAG 2.5.8 accepts for any control.
- One frame per view. Motion faults (a swap in one frame, a jump at the end) need several frames per transition; that is a later step.
- Contrast is checked at build time by the theme generator, so the render check leaves it out.
