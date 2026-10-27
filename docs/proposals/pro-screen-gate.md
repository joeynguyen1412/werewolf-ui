# Pro screen catalog, recipes and gate

Status: decided by Joey on 2026-10-27 (see Decisions below), first build pending review. Proposed against `origin/main` at `24a265a` (2026-10-26), decided against `42fdca5`. Pro code lives in the private `werewolf-pro` repository; this file only describes formats and checks, so it stays MIT and passes the Pro guard.

Question: how does an agent pick the right Pro screen instead of inventing a layout, and what must every screen pass before it ships?

## What is true today

- The Pro library at werewolf-ui.dev/pro shows live previews; signed-in license holders read each item's source, recipe and starter prompt ([DECISIONS](../DECISIONS.md), 2026-10-19 and 2026-10-21). Until this change the recipe format was not defined in this repository: `werewolf-pro` had one Markdown guide per registry item (when to use, what to fill in, starter prompt) for the 17 library screens and blocks, which come from 10 registry items.
- `npx werewolf-ui add @werewolf-pro/<item>` and `login` work through remote registries since #234. MCP does not read remote indexes yet.
- Free rules already cover a lot of what a screen needs: the inset app layout (DESIGN.md 9.4), the 22 composition rules (DESIGN.md 15 and the design skill), `npx werewolf-ui lint`, the registry class test, the em dash ban and the Pro guard.
- Nothing says which page shell a screen uses, and nothing checks screen-level problems: placeholder copy, unrealistic demo data, browser-only code during server render, content that stays hidden until scroll, or two labels for one action.

## Decisions (Joey, 2026-10-27)

Joey asked for a review of this proposal, then for the work itself, with two answers of his own: the recipe questions are for the reviewer to settle, and the review items on illustrative data and hero content stay in Pro ("free has the components, that is enough").

1. **Five page shells, two layouts.** A shell is the page frame: `sidebar`, `topbar`, `focus`, `steps`, `marketing`. `split` and `state` are not frames but arrangements inside a shell's content region, so they become the optional `layout` of a recipe. The AI agent screen is `sidebar` with the `split` layout; the empty and error block is a block with the `state` layout. `topbar` has no screen yet and stays reserved; its layout table is written with its first screen. The two lists are closed: a new shell or layout is a design decision for Joey, recorded here, and a schema change.
2. **One recipe per screen, JSON beside a Markdown guide.** A recipe is per library screen, not per registry item (`settings` installs both Settings and Billing; `records` both the data table and the record detail). The JSON (`blocks/<name>.recipe.json` in `werewolf-pro`) is what tools read: shell or shells, layout, intents, regions, fill points, states, data. The Markdown guide stays the one place for prose and the starter prompt; the recipe points to it with `guide` and never repeats it. Dependency counts are computed from the registry, never written by hand. Schema: [components/screen-recipe.schema.json](../../components/screen-recipe.schema.json).
3. **Public lint: checks 1 and 2.** `WW_PLACEHOLDER` and `WW_VIEWPORT_HEIGHT` ship in `npx werewolf-ui lint` ([docs/cli.md](../cli.md)). Check 4 (stable render output) moves to Pro CI: a static rule cannot tell render from an event handler, and `Date.now()` in a handler is correct (four Pro screens do it).
4. **Dependency ceiling for screens.** Same rule as components: the ceiling is the heaviest screen when the check lands and only moves down. Totals with everything they pull: npm 18 (`settings`), registry items 31 (`records`). Checked in `werewolf-pro` CI.
5. **Illustrative data and hero rules stay in Pro.** They go into the Pro review checklist and PR template, not the free design skill.
6. **Check 5 and scroll reveal.** Pro's `ScrollReveal` (marketing pages only) hides a section until it scrolls in. The check is defined on the server markup: nothing in it starts hidden, and the full-page capture runs with reduced motion, which shows every section at once. ScrollReveal passes because it hides content only in the browser and skips content already on screen.

## Part 1: a closed set of shells

Every Pro screen starts from one shell. A shell fixes the page regions, their widths and padding, and which free components fill them. Content changes per screen; the shell does not.

Rules:

1. A screen declares exactly one shell in its recipe; a block lists the shells it fits.
2. An agent maps a request to the nearest existing screen, then to the nearest shell. It does not build a new page frame.
3. A new shell or layout is a design decision for Joey, recorded in DECISIONS, like a new public token.
4. An app template uses one shell for all its screens, except sign-in and error pages.

| Shell | Use when | Layout rule | Screens today |
| --- | --- | --- | --- |
| `sidebar` | An app with several sections: dashboards, settings, data tables, admin | DESIGN.md 9.4 | Dashboards, Settings, Billing, Data table, Record detail, AI agent, Getting started |
| `topbar` | An app with few sections, or mobile first | Written with its first screen | None (reserved) |
| `focus` | One task with no navigation: sign-in, sign-up, verify code, accept invite | DESIGN.md 9.5 | Sign in and sign up |
| `steps` | A linear flow of several screens: onboarding, import, checkout | DESIGN.md 9.7 | Onboarding |
| `marketing` | A public page: landing, pricing, changelog | DESIGN.md 9.6 | Landing hero, Pricing table |

| Layout | Use when | Inside |
| --- | --- | --- |
| `split` | A list and the item it opens: inbox, chat, file browser, record review. Below md the item replaces the list | Any app shell |
| `state` | Empty, not found, error, maintenance, no access: one EmptyState centered in the content region | Any shell |

The shell is source code in `werewolf-pro`, listed with its root component in `blocks/shells.json`. Screens import nothing from each other; a screen copies or imports its shell, so a buyer who installs one screen owns a working page.

## Part 2: the recipe

A recipe tells an agent when a screen fits, what to replace, and what the screen already handles. Fields, as validated by [components/screen-recipe.schema.json](../../components/screen-recipe.schema.json):

| Field | Content |
| --- | --- |
| `name`, `title` | Screen id (the library slug) and display title |
| `kind` | `screen` (a whole page) or `block` (a section inside a page) |
| `registry` | The registry item that installs it. Several screens can share one |
| `guide` | The Markdown guide for people: behavior, notes and the starter prompt |
| `entry` | The component a user renders: file and exported symbol |
| `shell` / `shells` | One shell for a screen; the shells a block fits |
| `layout` | Optional: `split` or `state` |
| `useWhen` | Short user intents the screen answers, written the way a user asks. MCP `search` matches on these |
| `avoidWhen` | Intents that look close but need another screen, each with that screen's name, or `null` when none exists yet |
| `regions` | Each named region, the free components in it and its `size` step (rule 16) |
| `fill` | Every point the user must replace: copy, data, route, action, config. Each has the file, the symbol and a note. Nothing outside this list needs editing |
| `states` | States the screen ships: ready, first load, pending, empty, no results, error, no access, read only, success |
| `data` | Where the illustrative data lives and the shape real data must match |

Not in the recipe: dependency counts (computed from the registry) and the starter prompt (in the guide).

## Part 3: the gate

Every screen passes the gate before it is listed in the Pro library. The free core already enforces tokens, classes and contrast; the gate adds the checks that only make sense for a whole page.

### Already enforced by the free core

Pro CI runs these from its pinned `werewolf-ui` version and adds nothing new for them:

- `npx werewolf-ui lint` on every screen (token rules, generated utilities), now with `WW_PLACEHOLDER` and `WW_VIEWPORT_HEIGHT` once Pro bumps to a version that has them.
- The registry class rules: no numeric or arbitrary spacing, no raw opacity or color alpha, no `z-50`, no Tailwind palette classes. These live in `apps/docs/test/registry-classes.test.ts` today; item 5 of the split proposal moves the ones Pro needs into `lint`.
- No em dash in user-visible text.
- Motion and reduced motion (rule 21), loading without blanking (rule 17), glass limits (rule 20).

### New automatic checks

Each check fails the build.

| # | Check | How | Where |
| --- | --- | --- | --- |
| 1 | No placeholder copy | Filler text (lorem ipsum, "your text here") in any string, TODO or FIXME in text the page shows, `href="#"`, empty `href` or `src` | Public lint, `WW_PLACEHOLDER` |
| 2 | Viewport height uses dynamic units | `h-screen`, `min-h-screen` and `vh` heights fail; use `h-dvh` or `min-h-dvh`, as 9.4 does | Public lint, `WW_VIEWPORT_HEIGHT` |
| 3 | Safe during server render | Render every screen with `renderToString` in Node, without a DOM. Any access to `window`, `document`, `localStorage`, `navigator` or `matchMedia` during render throws and fails | Pro CI |
| 4 | Stable render output | Render every screen twice on the server with the clock moved between the renders; the markup must match. Illustrative dates are fixed values | Pro CI |
| 5 | Nothing waits for scroll to become visible | The server markup has no element that starts hidden (`opacity-0`, `invisible`) without a reveal on mount, and a full-page capture with reduced motion shows every section | Pro CI |
| 6 | Recipe matches the code | Valid against the schema; the entry renders the declared shell; every `fill` and `data` symbol exists in its file; every component in `regions` is a registry dependency; `guide` exists; `avoidWhen` names real screens | Pro CI |
| 7 | One label per action | Render the screen, collect links and buttons. Two different labels for the same destination fail. A region with more than one solid primary Button fails | Pro CI |
| 8 | Both modes, both pointers | The preview renders every screen in dark and light, with a mouse and a coarse pointer. A failed render or a console error fails | Pro CI |
| 9 | Dependency ceiling | Total npm packages and registry items each screen pulls stay at or under the screen ceiling | Pro CI |

### Review checklist (Pro only)

These need judgment. The reviewer answers each one in the PR body; the list lives in the `werewolf-pro` PR template.

- Illustrative data reads like a real product: varied names, plausible numbers that do not all round to tens, real-looking dates, no "Jane Doe" style placeholders, no test emails. Totals add up across the page.
- The screen does not fake another product's interface with plain boxes. A dashboard preview inside a marketing page uses a real Werewolf screen or a screenshot of one.
- On `marketing` pages: each section layout appears once per page; the hero holds a headline, one supporting line, one action row and one visual, nothing more.
- Actions that appear on hover also appear on keyboard focus and on touch.
- The screen still reads well after `npx werewolf-ui theme --accent` with two very different accents.
- The starter prompt, run once by an agent on a fresh app, gives a working page without edits outside the `fill` list.

## Order of work

1. This repository: the decisions above, the recipe schema, the `focus`, `marketing` and `steps` layout tables (DESIGN.md 9.5 to 9.7), and the two lint rules.
2. `werewolf-pro`: `blocks/shells.json`, a recipe for every existing screen and block, checks 3 to 9 in CI, the review checklist in its PR template, and fixes for what the checks find.
3. Publish a CLI version with the two rules, then bump the pinned version in `werewolf-pro` in its own PR.
4. MCP reads recipes through the remote index (split proposal item 3), so `search` returns a screen by intent.
