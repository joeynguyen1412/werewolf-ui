# Pro pre-sale landing page (copy draft v0.3)

Status: draft for Joey. Anything in [brackets] is a placeholder and must be filled or cut before publishing. No user counts, quotes or reviews until they are real.

Rule for this page: present tense only for what exists on `main`. Everything else is marked **Coming**. Before publishing, re-check every present-tense line against `main`.

Checked on `main` at `eae717c` (CI green): the token build writes CSS, Tailwind, JSON, SwiftUI and Compose files, and `registry.json` lists five components: Button, Input, Card, Dialog, Badge. The registry only runs locally for now, so nothing on this page may say a reader can install components today.

## SEO (from Marketer)

- Title (49 chars): `Werewolf UI: A Design System for AI Coding Agents`
- Meta description: `Design tokens your AI coding agent can read, plus contrast-checked light and dark themes from one accent color. Pro pre-sale: $9 for 100 keys.`
- OG title: `Stop shipping UI that looks generated` (if hero C is picked)
- Slug: `/pro`
- Primary keyword: `design system for AI coding agents`
- Secondary: `design tokens for Cursor`, `Claude Code design system`, `accessible color theme generator`, `vibe coding UI`. Add `MCP design system` when MCP ships.
- No search volume data yet. Keywords are hypotheses until checked in Search Console or a keyword tool.

---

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
3. **Eight hues with rules.** Gray, red, orange, yellow, green, teal, blue and purple, each with a solid, a background, a border and a text color. Badges and banners get 4.5:1 text contrast by default.
4. **Exports for every platform.** CSS variables, a Tailwind v4 theme, JSON, SwiftUI and Jetpack Compose. The Tailwind theme replaces the default palette, so `bg-red-500` and `rounded-lg` don't exist and the agent has to use the token classes.
5. **The first components, built on shadcn.** Button, Input, Card, Dialog and Badge keep shadcn's component and variant names, like `CardHeader` and `variant="destructive"`, so an agent that knows shadcn guesses right. They only use the tokens above, and a test blocks hardcoded spacing.

## Coming

- **CLI.** `npx werewolf-ui` to generate a theme and lint your code for hardcoded colors.
- **MCP server.** So Cursor, Claude Code and other MCP-capable agents can look up tokens and check their own output in the chat.
- **Public shadcn registry.** So `npx shadcn add @werewolf/button` works from any project. Today it only runs from the repo.
- **More components.** Avatar and Tokenizer are next, then AlertDialog.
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

**Is it built on shadcn?**
Yes. The first five components (Button, Input, Card, Dialog, Badge) keep shadcn's component and variant names. The public registry to install them is coming.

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
