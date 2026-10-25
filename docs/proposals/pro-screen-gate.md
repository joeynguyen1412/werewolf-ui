# Pro screen catalog, recipes and gate

Status: proposed, pending Joey. Nothing here exists yet. Checked against `origin/main` at `24a265a` (2026-10-26). Pro code lives in the private `werewolf-pro` repository; this file only describes formats and checks, so it stays MIT and passes the Pro guard.

Question: how does an agent pick the right Pro screen instead of inventing a layout, and what must every screen pass before it ships?

## What is true today

- The Pro library at werewolf-ui.dev/pro shows live previews; signed-in license holders read each item's source, recipe and starter prompt ([DECISIONS](../DECISIONS.md), 2026-10-19 and 2026-10-21). The recipe format is not defined in this repository.
- `npx werewolf-ui add @werewolf-pro/<item>` and `login` work through remote registries since #234. MCP does not read remote indexes yet.
- Free rules already cover a lot of what a screen needs: the inset app layout (DESIGN.md 9.4), the 22 composition rules (DESIGN.md 15 and the design skill), `npx werewolf-ui lint`, the registry class test, the em dash ban and the Pro guard.
- Nothing says which page shell a screen uses, and nothing checks screen-level problems: placeholder copy, unrealistic demo data, browser-only code during server render, content that stays hidden until scroll, or two labels for one action.

## Part 1: a closed set of shells

Every Pro screen starts from one shell. A shell fixes the page regions, their widths and padding, and which free components fill them. Content changes per screen; the shell does not.

Rules (proposed):

1. A screen declares exactly one shell in its recipe.
2. An agent maps a request to the nearest existing screen, then to the nearest shell. It does not build a new page frame.
3. A new shell is a design decision for Joey, recorded in DECISIONS, like a new public token.
4. An app template uses one shell for all its screens, except sign-in and error pages, which use `focus` and `state`.

| Shell | Use when | Regions | Free parts |
| --- | --- | --- | --- |
| `sidebar` | An app with several sections: dashboards, settings, data tables, admin | Canvas, Sidebar (`w-panel-sidebar`), one inset surface (DESIGN.md 9.4) | Sidebar, SidebarInset, Breadcrumb, Tabs |
| `topbar` | An app with few sections, or mobile first | Navbar on top, one content column (`max-w-*` container), BottomNav below md | Navbar, BottomNav |
| `split` | A list and the item it opens: inbox, chat, file browser, record review | List pane, detail pane, optional side pane; below md the detail replaces the list | ResizablePanels, ConversationList, MessageList, Table, ScrollArea |
| `focus` | One task with no navigation: sign-in, sign-up, verify code, accept invite | One narrow column centered on the page canvas, logo above, one Card or none | Card, Field, Input, OtpInput, Button |
| `steps` | A linear flow of several screens: onboarding, import, checkout | Stepper, one step body, a footer with back and next | Stepper, Field, FileUpload, Button |
| `marketing` | A public page: landing, pricing, changelog | A stack of sections, each with its own layout | Navbar, Button, Card, Accordion |
| `state` | Empty, not found, error, maintenance, no access | EmptyState centered in the shell the user was in, or on the canvas | EmptyState, Button, Link |

`focus`, `marketing` and `state` sit outside DESIGN.md 9.4, which covers only app screens with a Sidebar. Each of the three needs its own short layout table (canvas, column width, padding, gaps) before the first screen uses it, in the same form as 9.4.

The shell is source code in `werewolf-pro`, one file per shell, with a short catalog file that lists each shell's regions and when to pick it. Screens import nothing from each other; they copy the shell, so a buyer who installs one screen owns a working page.

## Part 2: the recipe

A recipe tells an agent when a screen fits, what to replace, and what the screen already handles. Proposed fields, as JSON next to each screen in `werewolf-pro`. The schema itself lives in this repository next to `components/spec.schema.json`, as item 1 of [pro-repo-split.md](pro-repo-split.md) planned, so the CLI, MCP and docs can read recipes without Pro code.

| Field | Content |
| --- | --- |
| `name`, `title` | Registry name and display title |
| `shell` | One of the shells above |
| `useWhen` | Short user intents the screen answers, written the way a user asks ("a page to manage team members and roles"). MCP `search` matches on these |
| `avoidWhen` | Intents that look close but need another screen, each with the name of that screen |
| `regions` | Each named region of the shell and the free components in it, with the `size` step per region (rule 16) |
| `fill` | Every point the user must replace: copy, data source, route, action handler. Each has a type and the file and symbol where it lives. Nothing outside this list needs editing for the screen to work |
| `states` | Which states the screen ships: first load, pending, empty, error, no access, read only. Each has a preview |
| `data` | The shape of the illustrative data and where real data plugs in |
| `dependencies` | Registry items and npm packages, with the counts the docs already show for components |
| `starterPrompt` | One prompt that adapts the screen to a product, with slots for product name, entities and actions |

Illustrative example (shape only, not a decided screen):

```json
{
  "name": "team-members",
  "title": "Team members",
  "shell": "sidebar",
  "useWhen": ["manage team members and roles", "invite people to a workspace"],
  "avoidWhen": [{ "intent": "edit my own profile", "use": "account-profile" }],
  "regions": [
    { "region": "header", "components": ["breadcrumb", "button"], "size": "md" },
    { "region": "list", "components": ["filter-bar", "table", "avatar", "badge", "dropdown-menu"], "size": "sm" }
  ],
  "fill": [
    { "kind": "data", "file": "team-members.tsx", "symbol": "members" },
    { "kind": "action", "file": "team-members.tsx", "symbol": "onInvite" }
  ],
  "states": ["first-load", "pending", "empty", "error"],
  "starterPrompt": "Adapt the team members screen to {product}. Members are {entity} with roles {roles}."
}
```

## Part 3: the gate

Every screen passes the gate before it is listed in the Pro library. The free core already enforces tokens, classes and contrast; the gate adds the checks that only make sense for a whole page.

### Already enforced by the free core

Pro CI runs these from its pinned `werewolf-ui` version and adds nothing new for them:

- `npx werewolf-ui lint` on every screen (token rules, generated utilities).
- The registry class rules: no numeric or arbitrary spacing, no raw opacity or color alpha, no `z-50`, no Tailwind palette classes. These live in `apps/docs/test/registry-classes.test.ts` today; item 5 of the split proposal moves the ones Pro needs into `lint`.
- No em dash in user-visible text.
- Motion and reduced motion (rule 21), loading without blanking (rule 17), glass limits (rule 20).

### New automatic checks

Each check fails the build. "Where" says whether it belongs in the public `lint` (useful to every user, MIT) or only in `werewolf-pro` CI (needs a recipe or the preview app).

| # | Check | How | Where |
| --- | --- | --- | --- |
| 1 | No placeholder copy | Text matching lorem ipsum, TODO, FIXME, "your text here", empty `href="#"` or empty `src` fails. Replace points are only the ones listed in the recipe's `fill` | Public lint |
| 2 | Viewport height uses dynamic units | `h-screen`, `min-h-screen` and `100vh` fail; use `h-dvh` or `min-h-dvh`, as 9.4 does. Mobile browser bars otherwise cut the bottom of the page | Public lint |
| 3 | Safe during server render | Render every screen and every state with `renderToString` in Node, without a DOM. Any access to `window`, `document`, `localStorage`, `navigator` or `matchMedia` outside an effect or handler throws and fails | Pro CI |
| 4 | Stable render output | No `Date.now()`, `new Date()` without arguments or `Math.random()` during render: the server and client markup differ. Illustrative dates are fixed values | Public lint |
| 5 | Nothing waits for scroll to become visible | An element that starts at `opacity-0` and is revealed only by an intersection or scroll trigger fails. Reveal on mount, or animate from a visible state. A full-page screenshot of the preview must show every section | Pro CI |
| 6 | Recipe matches the code | The `shell` file is the screen's root; every `fill` symbol exists in the named file; every listed state has a preview route; `dependencies` equal the computed counts | Pro CI |
| 7 | One label per action | Render the screen, collect links and buttons. Two different labels for the same destination fail. A region with more than one solid primary Button fails | Pro CI |
| 8 | Both modes, both pointers | The preview renders every state in dark and light, with a mouse and a coarse pointer, and stores the screenshots for review. A failed render or a console error fails | Pro CI |

### Review checklist

These need judgment. The reviewer (Chief of Staff, or an agent asked to review) answers each one in the PR body.

- Illustrative data reads like a real product: varied names, plausible numbers that do not all round to tens, real-looking dates, no "Jane Doe" style placeholders, no test emails. Totals add up across the page.
- The screen does not fake another product's interface with plain boxes. A dashboard preview inside a marketing page uses a real Werewolf screen or a screenshot of one.
- On `marketing` pages: each section layout appears once per page; the hero holds a headline, one supporting line, one action row and one visual, nothing more.
- Actions that appear on hover also appear on keyboard focus and on touch.
- The screen still reads well after `npx werewolf-ui theme --accent` with two very different accents.
- The starter prompt, run once by an agent on a fresh app, gives a working page without edits outside the `fill` list.

## Order of work

1. Joey approves or changes the shell list and the recipe fields.
2. Write the layout tables for `focus`, `marketing` and `state` in DESIGN.md (a design decision, same PR updates DECISIONS).
3. Public PRs here, each small: the recipe schema; lint rules for checks 1, 2 and 4 with `WW_*` codes in [docs/cli.md](../cli.md); move the registry class rules Pro needs into `lint`.
4. In `werewolf-pro`: shell files and catalog, recipes for the existing screens, then checks 3, 5, 6, 7 and 8 in its CI and the review checklist in its PR template.
5. MCP reads recipes through the remote index (split proposal item 3), so `search` returns a screen by intent.

## Open items for Joey

- Approve the seven shells and their names, or cut some for Pro v1 (`marketing` may wait).
- Approve the recipe fields, and whether the recipe schema ships in this repository.
- Which checks become public lint rules (proposed: 1, 2 and 4).
- Whether screens get their own dependency ceiling, separate from the 8 npm and 9 registry ceiling for components.
- Whether the review checklist items on illustrative data and hero content also go into the free design skill, so agents building their own screens follow them.
