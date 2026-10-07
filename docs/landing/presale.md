---
# SEO metadata for the Pro pre-sale page (from Marketer).
# Keywords are hypotheses, not backed by search-volume data yet. Check them in Search Console or a keyword tool.
title: "Werewolf UI: A Design System for AI Coding Agents"
description: "Design tokens your AI coding agent can read, plus contrast-checked light and dark themes from one accent color. Pro pre-sale: $9 for 100 keys."
og_title: "Stop shipping UI that looks generated" # pending headline choice (matches hero C; H1 not picked yet)
slug: /pro
primary_keyword: "design system for AI coding agents"
secondary_keywords:
  - "design tokens for AI agents"
  - "accessible color theme generator"
  - "vibe coding UI"
  # Add "MCP design system" when the MCP server ships.
---

# Pro pre-sale landing page (copy draft v0.3)

Status: draft for Joey. Anything in [brackets] is a placeholder and must be filled or cut before publishing. No user counts, quotes or reviews until they are real.

Rule for this page: present tense only for what exists on `main`. Everything else is marked **Coming**. Before publishing, re-check every present-tense line against `main`.

Checked on `main` at `3cf0127` (CI green): the token build writes CSS, Tailwind, JSON, SwiftUI and Compose files, the palette has nine hues including pink, and `registry.json` lists 33 components plus the `cn` helper. The registry only runs locally for now, so nothing on this page may say a reader can install components today.

## Hero

H1, pick one:
- A. Your agent builds the app. Werewolf makes it look designed.
- B. Design tokens your coding agent can actually follow.
- C. Stop shipping UI that looks generated.

Subhead:
Werewolf starts with the part agents get wrong most: color. Pick one accent and get a full set of role-named tokens for light and dark mode, contrast-checked, ready for web, iOS and Android.

Primary button: Get Pro for $9
Secondary link: See the free tokens [link once published]

Under the button: One-time payment. [N] of 100 pre-sale keys left. [live count from Polar, hide if it can't be live]

## The problem

Ask an agent for a dashboard and you get the same purple gradient, the same grey-on-grey text, the same radius on everything. The model can write the code. It just has no system to follow, so it guesses.

## What you get today

1. **One accent color in, a full theme out.** Werewolf builds the accent, its muted version, and the text and icon colors that sit on it, for light and dark mode. The accent keeps your exact color unless it fails contrast. A colored accent then only changes lightness. A black or gray accent flips instead, so a black button in light mode becomes a near-white button in dark mode.
2. **Token names an agent can read.** `color-text-secondary`, `color-background-raised`, `color-text-on-accent`. The name says where it goes, so the agent doesn't have to guess what `blue-500` is for.
3. **Nine hues with rules.** Gray, red, orange, yellow, green, teal, blue, purple and pink, each with a solid, a background, a border and a text color. Text on the soft background gets 4.5:1 contrast, and so does the black or white text picked for each solid. Borders get 3:1.
4. **Exports for every platform.** CSS variables, a Tailwind v4 theme, JSON, SwiftUI and Jetpack Compose. The Tailwind theme replaces the default palette, so `bg-red-500` and `rounded-lg` don't exist and the agent has to use the token classes.
5. **33 React components.** Forms (Input, Textarea, Select, Combobox, Checkbox, RadioGroup, Switch, Slider, Field, Label), overlays (Dialog, AlertDialog, Sheet, Popover, Tooltip, DropdownMenu, Toast), layout and data (Card, Tabs, Accordion, Table, Pagination, Breadcrumb, Separator), status (Badge, Progress, Spinner, Skeleton), people (Avatar), plus Button, Token, Tokenizer and Metadata. They only use the tokens above, and a test blocks hardcoded colors and spacing in them.

## Coming

- **CLI.** `npx werewolf-ui init` to set up the tokens in your project, then `theme` to change the accent and `lint` to catch hardcoded colors.
- **MCP server.** So Cursor, Claude Code and other MCP-capable agents can look up tokens and check their own output in the chat.
- **`npx werewolf-ui add <name>`.** Installs a component and every component it depends on into your project. Today the components only install from inside the repo.
- **More components.** Calendar and DatePicker, then Sidebar.
- **Agent-ready docs** with `llms.txt`.

[Order and dates for Coming items: Joey to confirm, or drop dates entirely]

## Free vs Pro

The core stays free: the tokens and theme generator now, and the CLI and MCP server when they ship.

**Pro:** [Joey to define what Pro includes. Nothing here until it is decided.]

- [item]
- [item]
- [item]

**$9, one time.** Pre-sale price for the first 100 keys. After that: [price after pre-sale].

## This is a pre-sale

Pro isn't built yet. I'm selling the first 100 keys to find out if it's worth building. If not enough people buy within 30 days, I won't build it and [refund terms, Joey to confirm]. Expected delivery: [date].

## Who makes it

I'm Joey Nguyen, a product designer. I've worked in UX/UI for 6 years. [one line in Joey's own words on why he built Werewolf]

## FAQ

**Does it work with my tool?**
The tokens are plain CSS variables and JSON, so any project and any agent can use them. Direct agent support through MCP is coming.

**What about iOS and Android?**
SwiftUI and Compose get the same tokens as the web. Native components come later.

**Is this a subscription?**
No. You pay once and get a license key.

**When does Pro ship?**
[date]

**Can I get a refund?**
[refund policy]

## Final call to action

Your agent writes the code. Give it a system to follow.

Button: Get Pro for $9
