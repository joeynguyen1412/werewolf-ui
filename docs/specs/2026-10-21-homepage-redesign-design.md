# Homepage redesign and shared site header

Status: approved by Joey in chat on 2026-10-21 (header and homepage layout). The spec itself is pending review.

The hero layout, the before and after section, the Pro section without the zone and the closing banner are replaced by [2026-10-22-homepage-specimen-design.md](2026-10-22-homepage-specimen-design.md) (Joey, 2026-10-22).

Copy source: [docs/plans/2026-10-16-homepage-copy.md](../plans/2026-10-16-homepage-copy.md). This spec decides layout, effects, navigation and behavior. It does not change that copy except where it says so.

## Context

- The homepage on `main` (`apps/docs/components/home-page.tsx`) predates the final copy: it still has the old H1, no copy-prompt box, no before/after intro, no guides and no FAQ. It is flat, with no decorative layer.
- Two headers exist. The docs header (`apps/docs/components/site-header.tsx`) shows Logo, Docs, Components, Features (Soon), Pro, EN/VI, Theme and Get started, and folds into a menu below `xl`. The Pro library header (`werewolf-pro/apps/preview/components/site-header.tsx`) mirrors it by hand and adds Sign in and Get Pro: ten items. Its own comment says "change both together".
- Pro effects (aurora, beam, glow, shimmer, grain, spotlight) live in the private repository (`registry/pro/effects/`). This repository is MIT and must never contain Pro code (AGENTS.md, Pro guard).
- DESIGN.md principle 6 (Restraint) forbids decorative gradients. `apps/docs/test/docs-pages.test.tsx` forbids the homepage from mentioning Pro, pricing or the pre-sale (open since 2026-10-19).
- Pro account login (2026-10-21) runs on Better Auth at `/pro/api/auth`, on the same origin as the docs.

References studied for structure only (nothing copied): a framed single-column marketing page with hairline section dividers and small eyebrow labels; a centered hero with floating live component tiles; a before/after slider; a tabbed preview of whole screens; an accordion FAQ and a multi-column footer.

## Decisions (Joey, 2026-10-21)

| Topic | Decision |
| --- | --- |
| Effects on the homepage | Loaded at run time from the Pro zone. This repository only writes `data-*` attributes and links a stylesheet served by `/pro`. No Pro source enters this repository. |
| Pro on the homepage | One Pro section, plus a FAQ entry. No price on the homepage; the price stays on Polar and the Pro pricing page. |
| Header | One shared header for the homepage, docs, components and `/pro`: Logo, Docs, Components, Pro, then Search, Sign in or account, one call to action. |
| Theme and language | Out of the header. In the sidebar footer on docs, components and `/pro`; in the site footer on every page. On the homepage playground the mode switch stays inline and Customize opens the Theme panel (accent, gray tint, radius). |
| Language on first visit | Automatic by region on the root path: Vietnam gets Vietnamese, everyone else English. A saved choice always wins. |

## Shared header

```
[logo] werewolf-ui   Docs  Components  Pro            [Search  ⌘K] [Sign in] [Get started]
                     ▔▔▔▔ sliding pill under the current section

signed in:                                            [Search  ⌘K] [(K) ▾]  [Get started]
  menu: email, Account, Pro library, Sign out

mobile (< md):  [☰] [logo]                                   [Search] [(K)]
  sheet: Docs, Components, Pro, theme and language row, call to action
```

- Seven items on desktop, down from eight (docs) and ten (Pro). Features (Soon) is removed from the header; its page stays reachable by URL and from the footer.
- One call to action at a time. Docs zone: Get started (`/docs/installation`, glossy). Pro zone: Get Pro. License holders never see Get Pro (2026-10-21); in the Pro zone they see no call to action.
- Search moves from the top of the docs sidebar to the header, so it also works on the homepage and in the Pro zone. The sidebar search trigger is removed. In the Pro zone it searches the docs index only until Pro items are indexed (out of scope).
- The menu button appears below `md` instead of below `xl`.
- Over the homepage hero the header is transparent. After the first 8px of scroll, and on every other page, it uses `material-thin` with the bottom border, as today.
- The current section gets one pill that slides between links, with the motion of the Tabs indicator (`duration-medium`, `ease-standard`, no movement under reduced motion).
- Pre-sale bar: a thin dismissible bar inside the sticky header, rendered inside SiteHeaderFrame above the header row, not a separate bar above the header. The docs header shows it and it links to `/pro`. The Pro zone gets the same bar when it shares this header. Copy is a draft for Joey: "Pro pre-sale is open. Installation opens January 2027." Dismissal is saved in the preferences and lasts until the copy changes (keyed by a copy version).
- GitHub link: an icon button with the live star count of `joeynguyen1412/werewolf-ui`, fetched on the server with revalidation (one hour). On any failure the count is hidden and the icon stays. No number is ever hard-coded.

### Account state in the docs zone

The docs app reads the Pro session over HTTP on the same origin. It imports nothing from Pro.

```mermaid
sequenceDiagram
  participant B as Browser (docs page)
  participant D as Docs app
  participant P as Pro zone (/pro)
  B->>D: GET /components/button
  D-->>B: static page, header with account slot pending
  B->>P: GET /pro/api/auth/get-session (cookie)
  alt signed in
    P-->>B: { user.email }
    B->>P: GET /pro/api/access
    P-->>B: { access: true | false }
    B-->>B: avatar menu; hide Get Pro if access
  else signed out
    P-->>B: null
    B-->>B: Sign in link to /pro/login?next=<current path>
  else 404 / 503 / network error
    B-->>B: render nothing in the account slot
  end
```

- Enabled whenever `WEREWOLF_PRO_ORIGIN` is set in the docs project: docs and Pro share one origin, so they share one sign-in (2026-10-21, replaces the `NEXT_PUBLIC_PRO_ACCOUNTS` flag). Otherwise the account slot renders nothing.
- The slot reserves its width while pending so the row does not shift.
- Sign out calls `POST /pro/api/auth/sign-out`, then refreshes the page.
- `/pro/login` must accept a `next` path and return to it after sign-in, limited to same-origin paths (open-redirect guard). This is a Pro change.

### One header source

The header is slot-based in `apps/docs/components/site-header.tsx` (one file, not a `site-header/` directory), with slots `account` and `cta`. It holds no Pro logic. The docs zone fills `account` with the HTTP-based menu above. Sharing the header with the Pro app is the Pro plan's first task.

## Sidebar footer and site footer

```
┌ sidebar ──────────────────────┐
│ ...navigation                 │
├───────────────────────────────┤
│ [☀|☾]   [Theme]   [EN|VI]     │
└───────────────────────────────┘
```

- Docs, components and the Pro library sidebar gain a `SidebarFooter` with the mode switch, the Theme button (opens the existing Theme panel: accent, gray tint, radius, copy command; anchored to the right of the sidebar, to the top inside the mobile sheet) and the language switch.
- New site footer on every page (both zones): Product (Docs, Components, Pro, Features), Resources (Installation, `/llms.txt`, GitHub, npm), Legal (MIT license, Pro terms on `/pro`), plus a compact row with mode, Theme and language. Pages without a sidebar (homepage, Pro account pages, `/features`) rely on it.
- Footer layout (2026-10-21): one solid card inset from the edges, the tagline large on the left, the three columns on the right, the preferences row and the logo link along the bottom. With the Pro zone the footer carries `data-aurora` (`aurora` palette) and a tall empty floor below the card; no text sits on the floor. The layout loads `/pro/effects.css` on every page for it.

```
┌ footer (aurora floor with the Pro zone) ────────────────────────┐
│ ┌ card ───────────────────────────────────────────────────────┐ │
│ │ Design tokens, components      Product  Resources  Legal    │ │
│ │ and rules for AI coding agents. Docs    Installation MIT    │ │
│ │                                 ...                         │ │
│ │ [mode] [theme] [EN|VI]                      [logo] werewolf │ │
│ └─────────────────────────────────────────────────────────────┘ │
│                         (aurora, no text)                       │
└─────────────────────────────────────────────────────────────────┘
```
- Choices stay in `werewolf-docs-prefs` and the language cookie, which both zones already share.

## Language on first visit

```mermaid
flowchart TD
  A[Request for /] --> B{werewolf-lang cookie?}
  B -- vi --> VI[307 to /vi]
  B -- en --> EN[serve English]
  B -- none --> C{x-vercel-ip-country = VN?}
  C -- yes --> VI
  C -- no --> D{Accept-Language primary is vi?}
  D -- yes --> VI
  D -- no --> EN
```

- Only the root path. Deeper paths keep the language in their URL, so a shared English link never turns Vietnamese (the current rule in `apps/docs/proxy.ts`).
- Responses for `/` send `Vary: Cookie, Accept-Language` and are not cached at the edge by country; the redirect is a temporary 307.
- Every page keeps `hreflang` alternates for `en`, `vi` and `x-default` (English), so crawlers index both.
- The Pro app applies the same rule to `/pro` (it serves Vietnamese at `/pro/vi`). Pro change.
- Without the country header (local, other hosts) the rule falls through to `Accept-Language`.

## Homepage

One framed column (the existing `max-w-[1536px]` bordered frame), sections separated by hairline borders, each opened by a small eyebrow label with a chevron. Every block reveals once on scroll (fade and rise, `duration-slow`, `ease-enter`); under reduced motion everything shows at once.

```mermaid
flowchart TD
  H[0 Sticky header over the hero, pre-sale bar inside SiteHeaderFrame above the row] --> S1[1 Hero: H1, sub, copy-prompt, CTAs, floating live tiles]
  S1 --> S2[2 Works with: agent strip, hidden behind a flag]
  S2 --> S3[3 Same prompt. Different result: before/after slider]
  S3 --> S4[4 What's in the box: bento of six live demos]
  S4 --> S5[5 Live theme playground]
  S5 --> S6[6 Pro: complete screens]
  S6 --> S7[7 Start here: three guides]
  S7 --> S8[8 FAQ accordion]
  S8 --> S9[9 Final banner]
  S9 --> F[10 Site footer]
```

| # | Section | Content | Effects (from `/pro`) |
| --- | --- | --- | --- |
| 1 | Hero | Eyebrow chip "Open source · MIT". H1 and subhead from the plan. The copy-prompt box is the main element: a terminal-style card, a row of agent tabs (Cursor, Claude Code, Copilot, Windsurf, Gemini CLI, Cline, Other) that fills `--agent <id>` in the prompt, and Copy prompt. Under it Get started and Browse components, then the terminal line `npx werewolf-ui@latest init`. Around the text, Switch, DataTrend, Slider, Avatar, Badge, Checkbox and Button float with light parallax and re-theme live. There is no Calendar tile. Tiles stay decorative (`aria-hidden`, `inert`) and show from `xl`. | `data-aurora` floor and `data-grain` on the section; text kept out of its bottom third. `data-shimmer` on one phrase of the H1 ("designed" / "có designer"). `data-beam` on the prompt card. `data-glow` on Get started. |
| 2 | Works with | Agent names as a quiet strip. Hidden behind a docs flag until Joey tests the agents (plan note). | none |
| 3 | Same prompt. Different result. | Intro text from the plan. A before/after slider over one app screen: left the generic default, right the same screen with Werewolf. Draggable handle, also a native range input for keyboard (Left/Right, Home/End) with a label. Both sides are rendered markup, not images. | none (the comparison must read on its own) |
| 4 | What's in the box | Six cells from the plan, each with a small live demo: Tokens (a role token changes and the cell follows), Components (a mini gallery), CLI (the cell shows the init command, then the results as a list. It is not a terminal that types, and the list is not real CLI stdout), Agent rules (three lines from `skills/werewolf-design/SKILL.md`, the design skill `init` writes; not an AGENTS.md excerpt), MCP (an agent calling `get_component`), Bilingual docs (an EN/VI toggle). Bento grid: two wide cells, four regular; one column on phones. | `data-spotlight` on each cell, pointer-tracked when the optional `/pro` script loads, centered otherwise. |
| 5 | Live theme playground | The existing live screen (form, table, dialog). The mode switch stays inline and Customize opens the Theme panel (accent, gray tint, radius). Changes apply to the whole site through the shared preferences, like the Theme panel. | none |
| 6 | Pro | Eyebrow "Pro". Title and one line in the plan's voice (copy draft for Joey). A browser-style frame with tabs of ready Pro screens, each an `iframe` of `/pro/render/<kind>/<slug>` (Vietnamese: `/pro/vi/render/...`) with `?theme` following the site mode, `loading="lazy"`, a title per frame. Explore Pro links to `/pro`. No price. | `data-beam` on the frame. |
| 7 | Start here | Three guide cards from the plan (Installation, Foundations, Components). | none |
| 8 | FAQ | Registry Accordion with the five plan questions plus "What's free and what's Pro?" (copy draft for Joey). | none |
| 9 | Final banner | H1 repeated and Get started (plan). | `data-aurora` floor, `data-grain`; `data-glow` on the button. |

Moon mascot and email signup stay out (plan).

### Effects contract with the Pro zone

```mermaid
flowchart LR
  subgraph public[werewolf-ui, MIT]
    HP[Homepage markup with data-aurora, data-beam, ...]
    L[link rel=stylesheet href=/pro/effects.css]
    J[optional import of /pro/effects.js]
  end
  subgraph private[werewolf-pro]
    E[registry/pro/effects/effects.css + spotlight.ts]
    R[apps/preview serves /pro/effects.css and /pro/effects.js]
  end
  E --> R
  L -- same origin --> R
  J -- same origin --> R
```

- Pro publishes two built, versioned assets from its public build: `/pro/effects.css` (the effects stylesheet) and `/pro/effects.js` (an ES module exporting `trackSpotlight`). Both are already shipped compiled in the Pro previews today (2026-10-19 decision); the source, recipes and prompts stay private. Pro change.
- The homepage links the stylesheet only when `WEREWOLF_PRO_ORIGIN` is set, and imports the script after hydration on pointer devices. The attribute names and palette values (`data-effect-palette`) are the contract; the Pro effects doc stays their source.
- The homepage follows the Pro effects rules: never on forms, tables, navigation, menus, dialogs or data controls; vivid color never behind text; an effect never carries meaning. Reduced motion holds effects still; forced colors removes them (built into the stylesheet).

### Rule changes in this repository

These go into `docs/DECISIONS.md` in the same PR:

- Principle 6 exception for the docs site's marketing pages (homepage only): decorative effects are allowed when they come from the Pro zone and follow the Pro effects rules. DESIGN.md principle 6 gains one sentence pointing to it. Registry components and docs pages keep principle 6 as is.
- The homepage may mention Pro: lift the pricing/Pro/pre-sale assertion in `apps/docs/test/docs-pages.test.tsx` for Pro and pre-sale, keep "no price" and "no 'best'".
- Header, sidebar footer, footer and language detection as above.

## Fallbacks and errors

| Situation | Behavior |
| --- | --- |
| No `WEREWOLF_PRO_ORIGIN` (local, previews) | No effects stylesheet, no account slot, Pro section shows a static card linking to `/pro` (which falls back to Pricing). Every section stays complete and legible. |
| `/pro/effects.css` fails to load | Same as above for effects; attributes are inert. |
| Session or access request fails | Account slot renders nothing; Get Pro stays in the Pro zone. |
| Pro iframe fails | The frame shows the screen title and an Explore Pro link. |
| JavaScript disabled | Copy prompt shows the prompt text selectable; slider shows both halves at the middle; FAQ shows the questions. |
| GitHub API fails | Star count hidden. |

## Accessibility and performance

- One `h1`; sections use `aria-labelledby`. Decorative tiles, effects and the aurora are `aria-hidden`.
- Copy prompt announces "Copied" through a live region. Agent tabs are a Tabs or ToggleGroup with arrow keys.
- Contrast of every text over effects is checked in both modes with the default seed and the violet fixture.
- Largest contentful paint is the H1: no web font swap beyond the existing Geist setup, effects stylesheet loads without blocking render (`media` swap or `precedence`), iframes lazy, floating tiles rendered after the H1.
- Touch: no parallax and no pointer tracking on `pointer: coarse`.

## Work outside this repository (werewolf-pro, separate PR)

1. Serve `/pro/effects.css` and `/pro/effects.js` from the public build.
2. Share `apps/docs/components/site-header.tsx` with the Pro app (the Pro plan's first task), fill `account` and `cta`, and add the sidebar footer and site footer.
3. `/pro/login?next=` with a same-origin guard.
4. The first-visit language rule on `/pro`.

## Testing

- Unit: proxy language rule (cookie, VN country, `Accept-Language`, deep paths untouched, headers); header slot rendering per state (disabled, pending, signed out, signed in, holder); copy-prompt agent id substitution.
- Existing suites stay green: registry classes, no-references, docs pages (with the adjusted assertion), Pro guard.
- Browser QA on `localhost:3100` with `WEREWOLF_PRO_ORIGIN=http://localhost:3200`: both modes, EN and VI, 375px and 1440px, reduced motion, keyboard only, signed out and signed in, and with the Pro zone stopped.
- Local results pasted in the PR: `npm test` count, docs typecheck, `npm run build:cli`.

## Out of scope

Moon mascot, email signup, Pro items in search, a Components mega menu, use-case section.

## Open (Joey)

- Pre-sale bar copy and the Pro section copy, FAQ "What's free and what's Pro?" answer (EN and VI).
- Which ready Pro screens appear in the Pro section, and in what order.
- Which agents stay in Works with after testing.
