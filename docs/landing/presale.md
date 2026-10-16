---
# SEO metadata for the Pro pre-sale page (from Marketer).
# Keywords are hypotheses, not backed by search-volume data yet. Check them in Search Console or a keyword tool.
title: "Werewolf UI Pro: Page Blocks and Templates for AI Coding Agents"
description: "A free design system your AI coding agent follows, and Pro page blocks and app templates built on it. Pro pre-sale: [founder price, $29 to $49] for the first 100 keys."
og_title: "Stop shipping UI that looks generated" # pending headline choice (matches hero C; H1 not picked yet)
slug: /pro
primary_keyword: "design system for AI coding agents"
secondary_keywords:
  - "UI blocks for AI coding agents"
  - "app templates for vibe coding"
  - "design tokens for AI agents"
  - "MCP design system"
  - "vibe coding UI"
---

# Pro pre-sale landing page (copy draft v0.4)

Status: draft for Joey. Anything in [brackets] is a placeholder and must be filled or cut before publishing. No user counts, quotes or reviews until they are real.

Rule for this page: present tense only for what exists on `main`. Everything else is marked **Coming**. Before publishing, re-check every present-tense line against `main`.

Direction (proposed, pending Joey): the free core stays MIT and is the way in. Pro is a pack of page blocks and app templates in a separate private registry, installed with a license key. Pro code never goes into this repository.

Pricing (Joey, 2026-10-16, see `docs/DECISIONS.md`): one-time license key, no subscription. Founder price $29 to $49 for the first 100 keys, then $99 to $149, team license from $299. Exact prices inside each band are still open.

Checked on `main` at `85960ae` (2026-10-16): `werewolf-ui@0.1.0-alpha.1` is the npm `latest` tag, under MIT. The CLI has `init`, `add`, `theme`, `tokens build`, `docs`, `lint` and `mcp`. The MCP server has five read-only tools. `registry.json` lists 53 components plus the `utils`, `material` and `tokens` items, and the registry is served from `werewolf-ui.vercel.app/r`. The token build writes CSS, Tailwind, JSON, SwiftUI and Compose files, with nine hues including pink. Nothing in Pro exists yet: no blocks, no templates, no private registry, no license key check in the CLI.

## Hero

H1, pick one:
- A. Ship apps that look designed from the first prompt. (same as the homepage H1)
- B. Your agent builds the app. Werewolf Pro gives it the pages.
- C. Stop shipping UI that looks generated.

Subhead:
Werewolf is free: tokens, 53 components, a CLI and an MCP server your coding agent follows. Pro, in pre-sale now, will add the part agents still rebuild from scratch every time: whole pages. Sign-in, settings, dashboards and pricing, built from the same tokens, so screen 10 matches screen 1.

Primary button: Get Pro for [founder price, $29 to $49]
Secondary link: Read the free docs (https://werewolf-ui.dev)

Under the button: One-time payment. [N] of 100 founder keys left. [live count from Polar, hide if it can't be live]

## The problem

Ask an agent for a dashboard and you get the same purple gradient, the same grey-on-grey text, the same radius on everything. The model can write the code. It just has no system to follow, so it guesses.

A design system fixes the guessing, but the agent still lays out every page from nothing. One settings screen gets a sidebar, the next gets tabs, and spacing drifts from page to page.

## What you get today, free

Everything below is on npm under the MIT license. Use it in any project, commercial or not.

1. **One accent color in, a full theme out.** Werewolf builds the accent, its muted version, and the text and icon colors that sit on it, for light and dark mode. The accent keeps your exact color unless it fails contrast. A colored accent then only changes lightness. A black or gray accent flips instead, so a black button in light mode becomes a near-white button in dark mode.
2. **Token names an agent can read.** `color-text-secondary`, `color-background-raised`, `color-text-on-accent`. The name says where it goes, so the agent doesn't have to guess what `blue-500` is for.
3. **Nine hues with rules.** Gray, red, orange, yellow, green, teal, blue, purple and pink, each with a solid, a background, a border and a text color. Text on the soft background gets 4.5:1 contrast, and so does the black or white text picked for each solid. Borders get 3:1.
4. **Exports for every platform.** CSS variables, a Tailwind v4 theme, JSON, SwiftUI and Jetpack Compose. `npx werewolf-ui tokens build --platform ios` writes the native files. The Tailwind theme replaces the default palette, so `bg-red-500` and `rounded-lg` don't exist and the agent has to use the token classes.
5. **53 React components.** React 19 and Tailwind v4, copied into your project with `npx werewolf-ui add button dialog`, so you own the code. They only use the tokens above, and a test blocks hardcoded colors and spacing in them.
   - Forms: Input, NumberInput, Textarea, Select, Combobox, Checkbox, RadioGroup, Switch, Slider, Rating, ColorPicker, Calendar, DatePicker, Tokenizer, Field, Label
   - Overlays: Dialog, AlertDialog, Sheet, Popover, HoverCard, Tooltip, DropdownMenu, ContextMenu, Command, Toast
   - Navigation: Sidebar, BottomNav, Tabs, Breadcrumb, Pagination, Stepper, Link
   - Layout and data: Card, Accordion, Table, ScrollArea, Separator, Metadata, DataTrend, Image
   - Status: Alert, Badge, Progress, Spinner, Skeleton, EmptyState
   - Actions and people: Button, Toggle, ToggleGroup, Avatar, Token, Kbd
6. **A CLI your agent can run.** `npx werewolf-ui init` sets up the tokens and writes rules your coding agent reads before it touches UI, for Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI, Cline and more (`--agent <id>`). `theme --accent` changes the accent. `lint --fix` finds hardcoded colors and fixes the ones it can prove.
7. **An MCP server.** `npx werewolf-ui mcp` starts a local server with five read-only tools: `list_components`, `search`, `get_component`, `generate_theme` and `lint`. Your agent looks up the right component and checks its own output instead of guessing.
8. **Docs for people and agents.** English and Vietnamese, with `llms.txt` and a Markdown version of every page.

## Coming in Pro

Pro is not built yet. This is what the pre-sale pays for.

[Proposed list, Joey to confirm before publishing. Cut anything that won't be in Pro v1.]

- **[N] page blocks.** Whole sections and pages built only from Werewolf components and tokens: sign-in and sign-up, onboarding, settings, account and billing, dashboards, data table pages, pricing, empty and error pages, landing page sections.
- **[N] app templates.** Complete starting points: [SaaS dashboard], [admin panel], [mobile-first app]. Pick the accent with `npx werewolf-ui theme`, and the whole template follows.
- **A recipe for every block.** When to use it, what to fill in, and a prompt to start from. Your agent reads the recipe through the same MCP server, so it picks the right block instead of inventing a layout.
- **One install command.** `npx werewolf-ui add [@werewolf-pro/settings-page]` with your license key in [WEREWOLF_PRO_KEY]. Blocks are copied into your project like the free components, so you own the code. (Namespace and variable name are not final.)
- **Same rules as the free core.** Every block passes the same lint and contrast checks, and works in light and dark mode.

## Coming in the free core

[Next free items, Joey to confirm, or drop this section.]

## Free vs Pro

| | Free (MIT) | Pro (pre-sale, not built yet) |
| --- | --- | --- |
| Tokens, theme generator, native exports | Yes | Same |
| 53 components | Yes | Same |
| CLI, MCP server, lint, agent rules | Yes | Same |
| Page blocks | No | [N] blocks |
| App templates | No | [N] templates |
| Agent recipe per block | No | Yes |
| License | MIT | [Pro license: projects, seats, client work] |

**[Founder price, $29 to $49], one time.** Founder price for the first 100 keys. After that: [$99 to $149]. Team license: from $299 for up to [N] people. No subscription.

Updates included: [12 months / every Pro v1 release, Joey to pick].

## This is a pre-sale

Pro isn't built yet. The free core is, and you can use it today. I'm selling the first 100 keys to find out if blocks and templates are worth building. If fewer than [target] keys sell within 30 days, I won't build Pro and [refund terms, Joey to confirm]. Expected delivery: [date].

## Who makes it

I'm Joey Nguyen, a product designer. I've worked in UX/UI for 6 years. [one line in Joey's own words on why he built Werewolf]

## FAQ

**Does it work with my tool?**
`npx werewolf-ui init` writes rules for Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline, and `npx werewolf-ui mcp` starts a local MCP server for clients that support MCP. The tokens are plain CSS variables and JSON, so any project can use them. [Cut the agent list to the ones Joey has tested inside the agent.]

**What about iOS and Android?**
SwiftUI and Compose get the same tokens as the web. Components and Pro blocks are React only for now.

**Why pay if the core is free?**
The core gives your agent rules. Pro will give it finished pages to start from, so your prompts go into your product instead of into rebuilding a settings screen.

**Is Pro open source?**
No. The free core is MIT. Pro blocks and templates will live in a separate private registry under their own license. You still get the source code in your project, like the free components.

**Can I use Pro in client work?**
[License terms, Joey to confirm.]

**Is this a subscription?**
No. You pay once and get a license key.

**Is there a Figma kit?**
Not yet. A Figma kit synced with the tokens is planned after Pro v1, with ready-made theme packs. Neither is part of this pre-sale.

**When does Pro ship?**
[date]

**Can I get a refund?**
[refund policy]

## Final call to action

Your agent writes the code. Give it a system to follow, and pages to start from.

Button: Get Pro for [founder price, $29 to $49]

## Before publishing (remove from the page)

- Pro v1 contents: which blocks and templates, and how many.
- Price: pick the exact founder price ($29 to $49), the price after pre-sale ($99 to $149) and the team seat count. The bands are decided (`docs/DECISIONS.md`, 2026-10-16); add a dated entry for the exact prices.
- 30-day demand target (open in `docs/DECISIONS.md`).
- Pro license terms, refund terms, update window, delivery date.
- One or two free sample blocks, so buyers can judge the quality before paying.
- Engineering, planned: a private registry, license key validation in `add` and the checkout. None of it exists yet, so the install line above stays under **Coming**.
