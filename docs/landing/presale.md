---
# SEO metadata for the Pro pre-sale page (from Marketer).
# Keywords are hypotheses, not backed by search-volume data yet. Check them in Search Console or a keyword tool.
title: "Werewolf UI Pro: Screens and Agent Components for AI Coding Agents"
description: "A free design system your AI coding agent follows, and Pro screens, app templates and agent components built on it. Pro pre-sale: $149 one time, no subscription."
og_title: "Stop shipping UI that looks generated" # pending headline choice (matches hero C; H1 not picked yet)
slug: /pro
primary_keyword: "design system for AI coding agents"
secondary_keywords:
  - "UI screens for AI coding agents"
  - "app templates for AI coding agents"
  - "design tokens for AI agents"
  - "MCP design system"
  - "design system for design engineers"
---

# Pro pre-sale landing page (copy draft v0.5)

Status: draft for Joey. Anything in [brackets] is a placeholder and must be filled or cut before publishing. No user counts, quotes or reviews until they are real.

Rule for this page: present tense only for what exists on `main`. Everything else is marked **Coming**. Before publishing, re-check every present-tense line against `main`.

Free and Pro line (Joey, 2026-10-17, see `docs/DECISIONS.md`): primitives are free under MIT and are the way in: tokens, components, CLI, MCP server, lint and small agent primitives. Screens (whole pages and app templates) and large agent components are Pro, built in the private `werewolf-pro` repository and installed with a license key. Pro code never goes into this repository.

Pricing (Joey, 2026-10-17, see `docs/DECISIONS.md`): $149 one time through Polar, no subscription. Team license from $299. If the pre-sale misses its demand target within 30 days, Pro stops; the target is still open.

Checked on `main` at `bbceb86` (2026-10-18): `werewolf-ui@0.1.0-alpha.1` is the npm `latest` tag, under MIT. The CLI has `init`, `add`, `theme`, `tokens build`, `docs`, `lint` and `mcp`. The MCP server has five read-only tools. `registry.json` lists 54 components plus the `utils`, `material` and `tokens` items, and the registry is served from `www.werewolf-ui.dev/r`. The token build writes CSS, Tailwind, JSON, SwiftUI and Compose files, with nine hues including pink. Nothing in Pro exists yet: no screens, no templates, no agent components, no private registry, no license key check in the CLI, no checkout. No agent components exist yet, free or Pro.

## Hero

H1, pick one:
- A. Ship apps that look designed from the first prompt. (same as the homepage H1)
- B. Your agent builds the app. Werewolf Pro gives it the screens.
- C. Stop shipping UI that looks generated.

Subhead:
Werewolf is free: tokens, 54 components, a CLI and an MCP server your coding agent follows. Pro, in pre-sale now, will add the part agents still rebuild from scratch every time: whole screens. Sign-in, settings, dashboards and pricing, built from the same tokens, so screen 10 matches screen 1.

Primary button: Get Pro for $149
Secondary link: Read the free docs (https://werewolf-ui.dev)

Under the button: One-time payment through Polar. No subscription.

## The problem

Ask an agent for a dashboard and you get the same purple gradient, the same grey-on-grey text, the same radius on everything. The model can write the code. It just has no system to follow, so it guesses.

A design system fixes the guessing, but the agent still lays out every page from nothing. One settings screen gets a sidebar, the next gets tabs, and spacing drifts from page to page.

## What you get today, free

Everything below is on npm under the MIT license. Use it in any project, commercial or not.

1. **One accent color in, a full theme out.** Werewolf builds the accent, its muted version, and the text and icon colors that sit on it, for light and dark mode. The accent keeps your exact color unless it fails contrast. A colored accent then only changes lightness. A black or gray accent flips instead, so a black button in light mode becomes a near-white button in dark mode.
2. **Token names an agent can read.** `color-text-secondary`, `color-background-raised`, `color-text-on-accent`. The name says where it goes, so the agent doesn't have to guess what `blue-500` is for.
3. **Nine hues with rules.** Gray, red, orange, yellow, green, teal, blue, purple and pink, each with a solid, a background, a border and a text color. Text on the soft background gets 4.5:1 contrast, and so does the black or white text picked for each solid. Borders get 3:1.
4. **Exports for every platform.** CSS variables, a Tailwind v4 theme, JSON, SwiftUI and Jetpack Compose. `npx werewolf-ui tokens build --platform ios` writes the native files. The Tailwind theme replaces the default palette, so `bg-red-500` and `rounded-lg` don't exist and the agent has to use the token classes.
5. **54 React components.** React 19 and Tailwind v4, copied into your project with `npx werewolf-ui add button dialog`, so you own the code. They only use the tokens above, and a test blocks hardcoded colors and spacing in them.
   - Forms: Input, NumberInput, OtpInput, Textarea, Select, Combobox, Checkbox, RadioGroup, Switch, Slider, Rating, ColorPicker, Calendar, DatePicker, Tokenizer, Field, Label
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

- **[N] screens.** Whole pages built only from Werewolf components and tokens: sign-in and sign-up, onboarding, settings, account and billing, dashboards, data table pages, pricing, empty and error pages, landing page sections.
- **[N] app templates.** Complete starting points: [SaaS dashboard], [admin panel], [mobile-first app]. Pick the accent with `npx werewolf-ui theme`, and the whole template follows.
- **Large agent components.** [Names not listed yet, Joey to confirm.] Built from the same tokens as the free small agent primitives.
- **A recipe for every screen.** When to use it, what to fill in, and a prompt to start from. Your agent reads the recipe through the same MCP server, so it picks the right screen instead of inventing a layout.
- **One install command.** `npx werewolf-ui add @werewolf-pro/settings-page` with your license key in `WEREWOLF_PRO_KEY`. Screens are copied into your project like the free components, so you own the code.
- **Same rules as the free core.** Every screen passes the same lint and contrast checks, and works in light and dark mode.

## Coming in the free core

Planned for the free core, not on `main` yet (Joey, 2026-10-17):

- **Small agent primitives.** [Names not listed yet, Joey to confirm.]
- **CodeBlock, Timeline and SortableList.** Code output, the steps of an agent run, and reorderable dashboard lists.

## Free vs Pro

| | Free (MIT) | Pro (pre-sale, not built yet) |
| --- | --- | --- |
| Tokens, theme generator, native exports | Yes | Same |
| 54 components | Yes | Same |
| CLI, MCP server, lint, agent rules | Yes | Same |
| Small agent primitives | Coming | Same |
| Screens (whole pages) | No | [N] screens |
| App templates | No | [N] templates |
| Large agent components | No | [N] components |
| Agent recipe per screen | No | Yes |
| License | MIT | One developer, unlimited projects, client work allowed, no reselling |

**$149, one time, through Polar.** Team license: from $299 for up to 5 people. No subscription.

Updates included: 12 months from delivery.

## This is a pre-sale

Pro isn't built yet. The free core is, and you can use it today. The pre-sale is how I find out if screens, templates and agent components are worth building. If fewer than [target] keys sell within 30 days, I won't build Pro and every buyer gets a full refund. After installation opens, you can still ask for a refund for any reason within 14 days. Expected delivery: January 2027.

## Who makes it

I'm Joey Nguyen, a product designer. I've worked in UX/UI for 6 years. [one line in Joey's own words on why he built Werewolf]

## FAQ

**Does it work with my tool?**
`npx werewolf-ui init` writes rules for Cursor, Claude Code, Codex, Copilot, Windsurf, Gemini CLI and Cline, and `npx werewolf-ui mcp` starts a local MCP server for clients that support MCP. The tokens are plain CSS variables and JSON, so any project can use them. [Cut the agent list to the ones Joey has tested inside the agent.]

**What about iOS and Android?**
SwiftUI and Compose get the same tokens as the web. Components and Pro screens are React only for now.

**Why pay if the core is free?**
The core gives your agent rules. Pro will give it finished screens to start from, so your prompts go into your product instead of into rebuilding a settings screen.

**Is Pro open source?**
No. The free core is MIT. Pro screens, templates and agent components will live in a separate private registry under their own license. You still get the source code in your project, like the free components.

**Can I use Pro in client work?**
Yes. One license covers one developer, unlimited projects and client work. Reselling Pro screens as a kit or template is not allowed. The team license covers up to 5 people.

**Is this a subscription?**
No. You pay once and get a license key.

**Is there a Figma kit?**
Not yet. A Figma kit synced with the tokens is planned after Pro v1, with ready-made theme packs. Neither is part of this pre-sale.

**When does Pro ship?**
Installation with your license key opens in January 2027.

**Can I get a refund?**
Yes. If the pre-sale misses its target, every buyer gets a full refund. After installation opens, you can ask for a refund for any reason within 14 days.

## Final call to action

Your agent writes the code. Give it a system to follow, and screens to start from.

Button: Get Pro for $149

## Before publishing (remove from the page)

- Pro v1 contents: which screens, templates and large agent components, and how many. The line between free and Pro is decided (`docs/DECISIONS.md`, 2026-10-17); the names are not.
- 30-day demand target (open in `docs/DECISIONS.md`).
- One or two free sample screens, so buyers can judge the quality before paying.
- Engineering, planned: a private registry and license key validation in `add`. Neither exists yet, so the install line above stays under **Coming**. The Polar checkout exists (werewolf-ui.dev/pro).
