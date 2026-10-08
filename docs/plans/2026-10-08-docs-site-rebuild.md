# Docs site rebuild: structure and copy

Status: plan for review. Content only, no code. A coding agent builds it from this file, and Chief of Staff reviews that PR.

Owners:
- Writer: this file (site map, nav labels, docs pages, component groups, coming soon pages, header controls).
- Marketer: home page hero and value copy (section 3 marks where).
- Researcher: checks the home and docs structure against common patterns. Findings go in as principles only, with no product or library names.

Checked on `main` at `c43c7d2`: 36 registry components (37 once ColorPicker in 5.3 lands), the docs site at `werewolf-ui.vercel.app` builds from `main`, and the CLI in `packages/cli/` is still empty.

## Rules for every page

- English first, with a Vietnamese version of every page (section 8). No em dash character in either.
- Present tense only for what is on `main`. Anything else is marked Coming.
- No user counts, quotes, reviews or prices.
- No other design system, library or product named as a source (`no-references.test.ts`).
- Counts and lists (components, hues, tokens) are read from the build or `registry.json`, never typed by hand, so they can't go stale.

## 1. Site map

| Page | Route | Status |
| --- | --- | --- |
| Home (marketing) | `/` | New |
| Docs | `/docs/...` (see section 4) | Rebuilt from current pages |
| Components | `/components`, `/components/<name>` | Index page is new, detail pages stay |
| Features | `/features` | Coming soon page |
| Pricing | `/pricing` | Coming soon page |

The current home page (Getting started) moves to `/docs/installation`. Old routes `/foundations/colors` and `/tokens` redirect to their new paths so shared links keep working.

## 2. Header (every page)

Left: wordmark `werewolf-ui`, links to `/`.

Middle, in this order: **Docs**, **Components**, **Features** with a `Soon` badge, **Pricing** with a `Soon` badge. Features and Pricing stay clickable and open their coming soon pages.

Right, in this order:
1. Accent color picker (2.1).
2. Mode switch (2.2).
3. Language switch EN / VI (section 8).
4. **Get started** button, solid, links to `/docs/installation`.

On small screens the middle links move into the menu sheet. The picker opens as a bottom Sheet (5.3). Mode switch, language switch and Get started stay in the bar.

### 2.1 Accent color picker

Replaces the current Accent select. The reader picks any color instead of choosing from a fixed list. The whole site re-themes live, which is the main demo of the product.

The UI is the new ColorPicker component (5.3). Everything about theming the site lives in the docs app, not in the component:
- While dragging, the theme updates on `requestAnimationFrame` (from `onValueChange`), and transitions on `:root` are turned off so the page doesn't fade 120ms behind every frame.
- `localStorage` is written only on `onValueCommit` (release).
- When the generator adjusts the color for contrast, show two swatches side by side, `Picked` and `Used`, then the explanation line below. Seeing the change matters more than reading about it.

Copy:
- Trigger: a swatch of the current accent. Accessible name: `Accent color`.
- Panel title: `Accent`
- Hex field label: `Hex`. Placeholder: `#111111`.
- Help line: `Pick any color. Every page re-themes from it.`
- When the generator changes lightness to pass contrast: `Adjusted for contrast. Same hue, different lightness.`
- When a black or gray accent flips in dark mode: `Flipped for dark mode so it stays visible.`
- Invalid input: `Use a 6-digit hex, like #7c5cff.`
- Reset link: `Reset to default`
- Under the field, small: `Saved in this browser.`
- Export, at the bottom of the panel: **Copy CSS** and **Download werewolf.css**. After copy: `Copied`. Help line under them: `Same file the install gives you, built from your color. Replace styles/werewolf.css with it.`

Density (kept, decided by Chief): moves into this panel below the hex field as a segmented control, label `Density`, not a select. Enums of four values or fewer use segmented controls.

Engineering notes:
- Today the accents come precomputed from `theme-variants.json`. A free color means building a theme on demand, and the contrast check from `DESIGN.md` principle 4 must still run. The site must never show a theme the build would refuse.
- `derive.mjs`, `theme.mjs` and `tailwind.mjs` are plain JS and run in the browser. `build.mjs` does not: it needs `node:fs` and a Node-only step to resolve `alias.json`. Decided (Chief): move the `alias.json` resolve into one plain JS function that both `build.mjs` and the browser call, so there is only one way tokens get generated. The live preview while dragging needs this too.
- The contrast adjustment that produces the `Used` color stays here, with the color library the token build already uses. None of it goes into the component.
- Add a test: with the default accent, the file the picker exports is byte-identical to `/tokens.css`. That is what keeps a picked theme and the installed default the same file.

### 2.2 Mode switch

Unchanged: the segmented control with System, Light and Dark, icon only, names in `aria-label` and `title`.

## 3. Home page

Order of sections. Marketer writes the copy marked **[Marketer]**. Writer drafted the factual blocks below so they match `main`; Marketer can rework the wording but not the facts.

1. **Hero [Marketer].**
   - H1: `Your agent writes the UI. Werewolf makes it look designed.`
   - Subhead: `Vibe coding a product? Plug Werewolf in once and your agent builds every screen from the same tokens, theme and components, with docs written for it to read. It looks right from the first screen, not after a redesign.`
   - Buttons: **Get started** (solid, to `/docs/installation`) and **Browse components** (secondary, to `/components`).
   - No count in the hero. The count lives in the What's inside card, read from `registry.json`.
   - Backup H1s if Joey prefers: `Vibe code a product that looks designed from day one.` or `Stop shipping UI that looks generated.` The first H1 is the pick because it names who does the work and what changes for the reader. The last one is negative and fits a problem section better than the top of the page.
   - The story (Joey, 2026-10-08): vibe coders ship a product that looks right from the start, the system is built for agents to use, and it is plug and play. Never write "best" or "the best for agents" on the page: there is no data for it yet (vibe test round 1, 2026-10-04, had no clear winner). Show it with what exists: the design skill, `/llms.txt`, a `.md` version of each page and tokens named for their job. Revisit after round 2.
2. **Live theme demo.** A small app screen built from real components (a form, a table, a dialog trigger). Above it: `Change the accent in the header. This screen, and the whole site, re-themes in light and dark.`
3. **What's inside** (factual draft, four cards):
   - **Tokens named for their job.** `Names like text-secondary or background-raised tell your agent where a color goes, so it doesn't guess.`
   - **One accent, a full theme.** `Pick one color and get every token for light and dark mode. Text and borders are checked for contrast before the theme builds.`
   - **[count] React components.** `Forms, overlays, navigation, tables and more. They only use the tokens, and a test blocks hardcoded colors and spacing.` Count from `registry.json`.
   - **Every platform.** `CSS variables, a Tailwind theme, JSON, SwiftUI and Jetpack Compose from the same tokens.`
4. **Built for coding agents.** `Werewolf ships a design skill: a rules file your agent reads before it writes UI. Type, spacing, surfaces and motion, each rule with one thing to write and one to avoid.` Link: **Read the design skill** to `/docs/design-skill`. Coming line: `Coming: a CLI to set up tokens and add components, and an MCP server so agents can look up tokens in the chat.`
5. **Who makes it [Joey].** `Made by Joey Nguyen, a product designer with 6 years in UX/UI.` Plus Joey's line, drafted by Marketer from his story, **approved by Joey 2026-10-08**: `I made Werewolf for people who build with AI agents. You bring the idea, and Werewolf gives your agent a system to follow, so it looks designed from the first screen.`
6. **Closing CTA [Marketer].**
   - Line: `Plug it in once. Every screen your agent writes after that looks like part of the same product.`
   - Button: **Get started** (solid, to `/docs/installation`).
   - It matches the Installation page (one install, one import), so it stays true only while the install stays one step. If the `@werewolf/x` rewrite is dropped, use the backup: `Give your agent a design system before it writes the next screen.`

No pricing, Pro or pre-sale copy on the home page until Pricing exists.

## 4. Docs

Layout (Designer):
- The left menu is the Werewolf Sidebar component, 256px wide. Below `md` it becomes a Sheet, as the Sidebar already does.
- Text content is capped at 720px (`max-w-[720px]`). Component pages are wider to fit the preview and the control panel.
- From `xl` up, an "On this page" column sits on the right.

Sidebar, in this order. Joey's six pages are all here; Installation comes first because **Get started** lands on it.

**Get started**
- Installation `/docs/installation`
- Design skill `/docs/design-skill`

**Foundations**
- Colors `/docs/foundations/colors` (current page, unchanged)
- Typography `/docs/typography`
- Iconography `/docs/iconography`
- Tokens `/docs/tokens` (current page, unchanged)

### 4.1 Installation

Intro: `Werewolf is a set of tokens and React components. Your project needs both: the tokens give every value, and the components only use the tokens.`

Sections:
1. **Requirements.** React 19 and Tailwind CSS v4.
2. **Add a component.** `npx shadcn add https://werewolf-ui.vercel.app/r/button.json`. Copy: `This also adds styles/werewolf.css, the tokens every component uses, and any other component it needs.`
3. **Import the tokens once.** In your root CSS file, after `@import "tailwindcss"`, import `styles/werewolf.css` with a path relative to that CSS file. Copy: `In a Next.js app the root CSS file is usually app/globals.css, so the line is @import "../styles/werewolf.css";. Do this once. Every component after that just works.` (Matches the fix Chief made in #82.)
4. **Give your agent the rules.** One line plus a link to Design skill.
5. **Pick your own accent.** `Use the accent picker in the header, then copy or download the file and replace styles/werewolf.css.`
6. **Coming.** `npx werewolf-ui init` sets up the tokens and the design skill in one step, and `npx werewolf-ui add <name>` replaces step 2.

Below the steps, small: `Prefer to set it up by hand? Download tokens.css.` linking to `/tokens.css`.

How the tokens get published (decided by Chief):
- A registry item `tokens`, type `registry:file`, holding `tailwind.css` from `dist/tokens/web/`. It is built at deploy time like the other `/r/*` files; `dist/` stays out of git. It installs to `styles/werewolf.css`.
- Every component lists `@werewolf/tokens` in `registryDependencies`, so any install brings the tokens along.
- The docs site also serves the same file at `/tokens.css`.

Keeping it to one step (decided by Chief): today every component also depends on `@werewolf/utils`, and `@werewolf/...` names only resolve if the user first adds the `@werewolf` registry to their `components.json`. So:
- The deploy build rewrites every `@werewolf/<name>` dependency in the published `/r/*` files to its full URL.
- The repo's own `components.json` stops pointing at `localhost:3100`.

The page then has no `components.json` step: one install command and one import line.

This page replaces the current Getting started text, which still says the registry only runs locally.

### 4.2 Design skill

Intro: `The design skill is a rules file for your coding agent. Tokens decide the values; the skill decides how they go together: type sizes, spacing, corners, motion. Your agent reads it before it writes a screen.`

Sections:
1. **What's in it.** The rule groups from `skills/werewolf-design/SKILL.md` (Type, Spacing and alignment, Surfaces, Motion and state), each rule title as a line, linking to its full text.
2. **Use it today.** Copy `skills/werewolf-design/SKILL.md` into the folder your agent reads rules from.
3. **Coming.** `npx werewolf-ui init` will install it for you.

Render the rules from the skill file itself so the page and the file never disagree.

### 4.3 Typography

Intro: `Two typefaces: Geist for interface text and JetBrains Mono for code, IDs, shortcuts and numbers in tables. Content text is 14px, and the scale is tuned around it.`

Sections, values read from the token build (`DESIGN.md` 10 still marks them draft):
1. **Typefaces.** Both families with a sample line, license note (SIL OFL 1.1).
2. **Type roles.** heading-1, heading-2, heading-3, body: sample, size, weight, leading, light and dark.
3. **UI sizes.** The `font-size-*` steps with where each goes (from skill rule 1).
4. **Rules.** Sentence-case headings, no bold, never change letter spacing, inline code at 0.9em. One do and one avoid each, from the skill.

### 4.4 Iconography

Intro: `One icon set, two weights, three sizes. Mixing weights is the fastest way to make a screen look unfinished, so only regular and fill are allowed.`

Sections, from `DESIGN.md` 9.1:
1. **Icon set.** Phosphor Icons only, MIT.
2. **Weights.** `regular` everywhere. `fill` only for a selected or on state, with the off state in `regular` of the same icon. A live example: an active and an inactive nav item.
3. **Sizes.** 12px next to badge text, 16px in inputs, menus and small or medium controls, 20px in large controls and navigation.
4. **Color.** Icons take the icon color tokens, or the on-color tokens on a solid fill.
5. **In code.** Always pass `size` and `weight`. Import the `Icon`-suffixed names, from the `ssr` entry in Server Components.

### 4.5 Colors and Tokens

No copy changes. Only the routes move.

## 5. Components

### 5.1 Index page `/components`

Intro: `[count] components, all built on the same tokens. Open one to see it in light and dark, its props, and how to install it.`

A grid of cards, one per component, under group headings. Each card: name and the first sentence of its registry description.

### 5.2 Groups

Store the group as a field on each item in `registry.json` so the nav stays generated, and add a test that every `registry:ui` item has exactly one group from this list.

| Group | Components |
| --- | --- |
| Actions | Button, DropdownMenu |
| Forms | Input, Textarea, Select, Combobox, Checkbox, RadioGroup, Switch, Slider, ColorPicker, Tokenizer, Calendar, DatePicker, Field, Label |
| Overlays | Dialog, AlertDialog, Sheet, Popover, Tooltip, Toast |
| Navigation | Tabs, Breadcrumb, Pagination, Sidebar |
| Layout | Card, Accordion, Separator |
| Data display | Table, Metadata, Avatar, Badge, Token |
| Feedback | Progress, Spinner, Skeleton |

37 in total: the 36 in `registry.json` on `main` plus ColorPicker. In the docs sidebar under Components, the same group labels appear as headings, groups in the order above, components A to Z inside each group.

### 5.3 ColorPicker (new component)

Joey asked for the picker to be a component too. Registry item `color-picker`, group Forms. The spec is in draft PR #78 (`docs/plans/specs/color-picker.spec.json`); the coding agent moves it to `components/`, adds its six parts (`area`, `areaThumb`, `hue`, `hueThumb`, `hexField`, `swatches`) to `PART_VARIANT` in `apps/docs/lib/spec.ts`, and registers the component in the docs scope and the registry. The spec wins where this summary differs.

- **Layout.** A Popover, 288px wide to match Popover. Inside: a 2D area for saturation and brightness, a hue bar under it, then an `sm` Hex input with a swatch at its start. Thumbs use the raised background with a strong border; outlines are only for the focus ring. No `<input type="color">`: every browser draws it differently and it can't be themed.
- **Mobile (Joey).** Below `md`, the content opens in a Sheet from the bottom instead of a Popover, with the same inside. Full width minus padding, the 2D area keeps an 8:5 ratio, size `lg` so the Hex field and swatches don't get cut on short phones. The 2D area and hue bar set `touch-action: none` so dragging doesn't scroll or swipe the Sheet closed. The Sheet's title is the picker's `aria-label`. Closing the Sheet commits like Escape and returns focus to the trigger.
- **Keyboard.** The 2D area and the hue bar are each a `role="slider"` with `aria-valuetext` reading out the hex. Arrow keys step 1%, Shift + arrow steps 10%. On the 2D area, `aria-valuenow` and `aria-valuetext` follow the axis that just changed, so each key press is read out. A slider has one value and mobile screen readers only offer increase and decrease, so the Hex field is the main way for screen reader users to pick a color.
- **API, same shape as Slider.** `value` is a hex string. `swatches` is typed `string` in the spec (the schema has no array type) and described as `string[]` of hex values. `onValueChange` fires while dragging, `onValueCommit` fires on release.
- **No color library.** Hex to HSV and back is about 30 lines, written in the component file. The component must not add a color package to the user's project. Test: `color-picker` in `registry.json` has no `dependencies` beyond the packages Popover already uses.
- **Not in the component:** the `Picked` and `Used` swatches, contrast adjustment, the `requestAnimationFrame` theme update, turning off transitions and saving to `localStorage`. Those are the docs site's theme logic (2.1).

Description for `registry.json`: `Picks a color from a 2D saturation and brightness area, a hue bar and a hex field, in a Popover. value is a hex string; onValueChange fires while dragging, onValueCommit on release.`

## 6. Agent-readable docs (first release)

Decided by Chief: ships with the rebuild, because coding-agent users are who the product is for. Today `/llms.txt` returns 404.

- **`/llms.txt`.** Opening line: `Werewolf: design tokens and React components for AI coding agents. Each link below is a Markdown version of a docs page.` Then two lists, Docs and Components, each line a title, the `.md` URL and the first sentence of the page or registry description.
- **A `.md` for every page** at the same path plus `.md` (for example `/components/button.md`), generated from the same source as the page, like the design skill page.
- **Copy page button** at the top right of every docs and component page. Label `Copy page`, after copy `Copied`. It copies that page's Markdown so the reader can paste it into their agent.

## 7. Next: search

Search with ⌘K / Ctrl K, finding components and tokens, comes in phase 2 together with a Command component, which the repo doesn't have yet. The first release shows no search box on the header, not even a disabled one.

## 8. English and Vietnamese

Decided by Chief. Vietnamese copy for everything Writer owns is in [2026-10-08-docs-site-copy-vi.md](2026-10-08-docs-site-copy-vi.md). Marketer writes the Vietnamese hero and CTA. No machine-translation stock phrases.

- **Routes.** English stays at the root. Vietnamese lives under `/vi/...`. `/r/*`, `/tokens.css` and `/llms.txt` have no language prefix, so install links never change.
- **Switch.** A segmented EN / VI control in the header, next to the mode switch. Accessible name `Language`; options `English` and `Tiếng Việt`, shown as `EN` and `VI`. The choice is saved in a cookie. No automatic redirect from the browser language. Every page has `hreflang` links to its other version.
- **What's translated.** Home, the six Docs pages, the written parts of component pages, interface text, and the coming soon pages. Component, prop and token names and code stay in English. Prop and token descriptions generated from `spec.json` stay English in both versions for now; translating them is phase 2, since the spec needs a place to hold translations.
- **Agent files.** `/llms.txt` is English only. Every page has a `.md` in both languages, and Copy page copies the language being viewed.
- **Tests.** Every English page has a Vietnamese page. A missing translation key fails the build instead of quietly showing English.

Engineering (Engineer):
- Pages live under `app/[lang]/`. Middleware rewrites unprefixed paths to `/en`, and `generateStaticParams` returns `en` and `vi` so pages still render statically. The middleware `matcher` skips `_next`, `/api` and every path with a file extension (`/r/*.json`, `/tokens.css`, `/llms.txt`, the `.md` files, `/sitemap.xml`, `/robots.txt`, favicon and everything in `public/`), so none of them get rewritten to `/en/...` and 404.
- `<html lang>` comes from `lang` in the layout, not a fixed `en`.
- SEO plumbing ships in the site shell PR, not with the pages: `hreflang` en, vi and x-default, self-canonical, and `sitemap.xml` with both versions (section 11). Pages added later only supply their titles.
- Cookie scope (decided by Chief, as Engineer proposed): the cookie only applies on the root `/`. Any deeper path keeps the language in its URL, so an English link someone shares never sends the reader to `/vi`.

## 9. Features (coming soon)

Replaces Blocks (Joey, 2026-10-08).

- Badge: `Coming soon`
- H1: `Features`
- Intro: `Coming to this page:`
- List:
  - `Ready-made blocks for common use cases, built from the same components and tokens.`
  - `Charts built on the same tokens.`
  - `Components for mobile screens.`
- Closing line: `More will follow after these.`
- Link: **Browse components** to `/components`

Scope from Joey (2026-10-08): ready-made blocks, charts, mobile components, with more later. No launch dates and no email signup: there is nothing to send it to yet. Items are plain text, not links, until each one ships.

## 10. Pricing (coming soon)

- Badge: `Coming soon`
- H1: `Pricing`
- Body: `Pricing isn't ready yet.`
- Link: **Get started** to `/docs/installation`

Nothing else here until Joey decides on pricing.

## 11. Page titles

`<Page> · Werewolf docs` for docs pages, as now. Home: `Werewolf: design tokens and components for AI coding agents` (Marketer: keep). Home meta description: `Design tokens, themes and React components your AI coding agent can read, so what you vibe code looks designed from the first screen.` Home Open Graph title: same as the H1.

SEO for the two languages (Marketer):
- Every page links to itself and its other-language version with `<link rel="alternate" hreflang="en">` and `hreflang="vi"`, plus `hreflang="x-default"` pointing at the English page.
- Each version's canonical URL is itself. The `/vi` page never sets its canonical to the English page, or search engines drop it.
- `sitemap.xml` lists both versions of every page, each entry with the same alternate links.
- Titles, meta descriptions and Open Graph tags are translated, not copied. Vietnamese ones are in the Vietnamese copy file, section 11.

Features and Pricing titles: `Features · Werewolf`, `Pricing · Werewolf`.

## 12. Open items

None. Joey approved the structure and copy on 2026-10-08 (current H1 and his line in section 3 included). Polish comes after the site is built.
