# Docs site rebuild: structure and copy

Status: plan for review. Content only, no code. A coding agent builds it from this file, and Chief of Staff reviews that PR.

Owners:
- Writer: this file (site map, nav labels, docs pages, component groups, coming soon pages, header controls).
- Marketer: home page hero and value copy (section 3 marks where).
- Researcher: checks the home and docs structure against common patterns. Findings go in as principles only, with no product or library names.

Checked on `main` at `c43c7d2`: 36 registry components, the docs site at `werewolf-ui.vercel.app` builds from `main`, and the CLI in `packages/cli/` is still empty.

## Rules for every page

- English. No em dash character.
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
| Blocks | `/blocks` | Coming soon page |
| Pricing | `/pricing` | Coming soon page |

The current home page (Getting started) moves to `/docs/installation`. Old routes `/foundations/colors` and `/tokens` redirect to their new paths so shared links keep working.

## 2. Header (every page)

Left: wordmark `werewolf-ui`, links to `/`.

Middle, in this order: **Docs**, **Components**, **Blocks** with a `Soon` badge, **Pricing** with a `Soon` badge. Blocks and Pricing stay clickable and open their coming soon pages.

Right, in this order:
1. Accent color picker (2.1).
2. Mode switch (2.2).
3. **Get started** button, solid, links to `/docs/installation`.

On small screens the middle links and the picker move into the menu sheet. Mode switch and Get started stay in the bar.

### 2.1 Accent color picker

Replaces the current Accent select. The reader picks any color instead of choosing from a fixed list. The whole site re-themes live, which is the main demo of the product.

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

Density: the current Density select moves into this panel, below the hex field, label `Density`. It is not in Joey's list, so keep it low-key rather than drop a working feature. Chief can cut it.

Engineering note: today the accents come precomputed from `theme-variants.json`. A free color means generating the theme in the browser, and the contrast check from `DESIGN.md` principle 4 must still run there. The site must never show a theme the build would refuse.

### 2.2 Mode switch

Unchanged: the segmented control with System, Light and Dark, icon only, names in `aria-label` and `title`.

## 3. Home page

Order of sections. Marketer writes the copy marked **[Marketer]**. Writer drafted the factual blocks below so they match `main`; Marketer can rework the wording but not the facts.

1. **Hero [Marketer].** H1, one-line subhead, **Get started** (to `/docs/installation`) and a secondary link **Browse components** (to `/components`). H1 options A, B and C already exist in `docs/landing/presale.md`; reuse them or write new ones.
2. **Live theme demo.** A small app screen built from real components (a form, a table, a dialog trigger). Above it: `Change the accent in the header. This screen, and the whole site, re-themes in light and dark.`
3. **What's inside** (factual draft, four cards):
   - **Tokens named for their job.** `Names like text-secondary or background-raised tell your agent where a color goes, so it doesn't guess.`
   - **One accent, a full theme.** `Pick one color and get every token for light and dark mode. Text and borders are checked for contrast before the theme builds.`
   - **[count] React components.** `Forms, overlays, navigation, tables and more. They only use the tokens, and a test blocks hardcoded colors and spacing.` Count from `registry.json`.
   - **Every platform.** `CSS variables, a Tailwind theme, JSON, SwiftUI and Jetpack Compose from the same tokens.`
4. **Built for coding agents.** `Werewolf ships a design skill: a rules file your agent reads before it writes UI. Type, spacing, surfaces and motion, each rule with one thing to write and one to avoid.` Link: **Read the design skill** to `/docs/design-skill`. Coming line: `Coming: a CLI to set up tokens and add components, and an MCP server so agents can look up tokens in the chat.`
5. **Who makes it [Joey].** `Made by Joey Nguyen, a product designer with 6 years in UX/UI.` Plus [one line in Joey's own words].
6. **Closing CTA [Marketer].** One line plus **Get started**.

No pricing, Pro or pre-sale copy on the home page until Pricing exists.

## 4. Docs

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
2. **Add the tokens.** Import the Werewolf Tailwind file after `@import "tailwindcss"`.
3. **Add the registry.** The `components.json` snippet with the `@werewolf` namespace pointing at `https://werewolf-ui.vercel.app/r/{name}.json`.
4. **Add a component.** `npx shadcn add @werewolf/button`, then a short "it pulls in what it needs" line.
5. **Give your agent the rules.** One line plus a link to Design skill.
6. **Coming.** `npx werewolf-ui init` sets up the tokens and the design skill in one step, and `npx werewolf-ui add <name>` replaces step 4.

Blocker for step 2: there is no public way to get the tokens today. `dist/` is gitignored and no registry item or URL serves `tailwind.css`. Before this page ships, the build needs to publish the tokens file (a registry item or a static file on the docs site). Without it, steps 3 and 4 install components that render unstyled.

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
| Forms | Input, Textarea, Select, Combobox, Checkbox, RadioGroup, Switch, Slider, Tokenizer, Calendar, DatePicker, Field, Label |
| Overlays | Dialog, AlertDialog, Sheet, Popover, Tooltip, Toast |
| Navigation | Tabs, Breadcrumb, Pagination, Sidebar |
| Layout | Card, Accordion, Separator |
| Data display | Table, Metadata, Avatar, Badge, Token |
| Feedback | Progress, Spinner, Skeleton |

36 in total, matching `registry.json` on `main`. In the docs sidebar under Components, the same group labels appear as headings, groups in the order above, components A to Z inside each group.

## 6. Blocks (coming soon)

- Badge: `Coming soon`
- H1: `Blocks`
- Body: `Ready-made sections for real screens, built only from Werewolf components and tokens. They're not ready yet.`
- Link: **Browse components** to `/components`

No email signup on this page: there is nothing to send it to yet.

## 7. Pricing (coming soon)

- Badge: `Coming soon`
- H1: `Pricing`
- Body: `Pricing isn't ready yet.`
- Link: **Get started** to `/docs/installation`

Nothing else here until Joey decides on pricing.

## 8. Page titles

`<Page> · Werewolf docs` for docs pages, as now. Home: `Werewolf: design tokens and components for AI coding agents` (Marketer can change it). Blocks and Pricing: `Blocks · Werewolf`, `Pricing · Werewolf`.

## 9. Open items

1. Tokens file has no public download (4.1). Needs a build change before Installation ships.
2. Home H1 and closing line: Marketer.
3. Joey's own line on the home page.
4. Keep or drop Density in the picker panel: Chief.
