# Werewolf UI

Werewolf UI is a design system for anyone in tech who builds apps with AI coding agents: designers, design engineers and engineers. It gives the agent a small set of role-based tokens, handwritten React components and written rules, so the screens it generates look designed and stay consistent.

Status: beta. The CLI and MCP server are published on npm as `werewolf-ui@0.1.0-beta.1` (dist tags `latest` and `beta`). Component specs are still drafts.

Docs: https://werewolf-ui.dev (English and Vietnamese).

## Who it is for

- Designers, design engineers and engineers who build UI with agents such as Cursor, Claude Code or Codex.
- Anyone who wants an agent to pick tokens by role instead of hardcoding colors and sizes.

## How it works

- **Role-based tokens.** Tokens are named for what they do (`color-text-secondary`), not how they look. There are no public numeric ramps.
- **One seed, full theme.** Three choices in `tokens/seed.json` (accent, gray tint, radius) generate every value for dark and light mode. Both modes ship; each app picks the one on `:root` (light for a new app, the app's own mode when Werewolf joins an existing one). The generator checks contrast and refuses to build a theme that fails.
- **Agent rules.** `init` writes a design skill (`.agents/skills/werewolf-design/SKILL.md`) and a managed block in `AGENTS.md`, plus files for your coding agent: `--agent claude,copilot,windsurf,gemini,cline,cursor,codex,jules,amp,other` or `all`. Without the flag it keeps `.cursor/rules/werewolf.mdc` and adds the agents it detects. The agent reads the rules before it writes UI. Ask your agent: "Run `npx werewolf-ui@latest init --agent <id> --yes --json` and report the written files."
- **llms.txt.** The docs site serves `llms.txt` and a Markdown version of every page.
- **Remote registries.** `add @<namespace>/<item>` installs from a registry in `werewolf.json`; `login` signs in to one in the browser and keeps the key outside the app.
- **MCP server.** Seven read-only tools: `list_components`, `search`, `get_component`, `get_skill_file`, `generate_theme`, `lint` and `check_page`, which matches the `npx werewolf-ui check` command.

## Install and usage

Run from your app directory (Node 20+):

```bash
npx werewolf-ui init
npx werewolf-ui add button input dialog
npx werewolf-ui theme --accent "<hex>"
npx werewolf-ui lint src --fix --yes --json
npx werewolf-ui tokens build --platform ios --out exported-tokens
npx werewolf-ui docs button
npx werewolf-ui mcp
npx werewolf-ui login <registry-url>
npx werewolf-ui add @<namespace>/<item>
```

Every command accepts `--yes`, `--json` and `--help`. Full reference: [docs/cli.md](docs/cli.md), [packages/cli/README.md](packages/cli/README.md) and [docs/mcp.md](docs/mcp.md).

Components are also published as a registry under the `@werewolf` namespace (`https://www.werewolf-ui.dev/r/{name}.json`, see `components.json`), for tools that read registry items.

## Components

77 components ship in the registry (`registry/werewolf/ui/`), each with a spec in `components/<name>.spec.json`:

`button`, `button-group`, `input`, `number-input`, `counter`, `otp-input`, `select`, `tabs`, `calendar`, `date-picker`, `time-picker`, `card`, `carousel`, `dialog`, `alert-dialog`, `badge`, `token`, `avatar`, `avatar-stack`, `group-avatar`, `label`, `field`, `tooltip`, `textarea`, `checkbox`, `radio-group`, `rating`, `switch`, `separator`, `skeleton`, `spinner`, `stepper`, `timeline`, `logo`, `progress`, `popover`, `dropdown-menu`, `sheet`, `sidebar`, `slider`, `color-picker`, `accordion`, `toast`, `breadcrumb`, `pagination`, `table`, `tokenizer`, `combobox`, `metadata`, `alert`, `kbd`, `image`, `toggle`, `toggle-group`, `link`, `empty-state`, `command`, `scroll-area`, `hover-card`, `context-menu`, `bottom-nav`, `data-trend`, `chart`, `checklist`, `sortable-list`, `navbar`, `resizable-panels`, `message-list`, `message-bubble`, `composer`, `file-upload`, `attachment-preview`, `code-block`, `conversation-list`, `message-actions`, `emoji-picker`, `rich-text-editor`.

The registry also ships `tokens` (the token stylesheet, installed to `styles/werewolf.css`) and a `utils` helper for class joining.

## Foundations

Full rules in [DESIGN.md](DESIGN.md).

- **Color:** core role tokens for text, surfaces, borders and accent, a hue palette, status tokens, overlays and a separate chart palette (`tokens/chart-palette.json`). Values are generated in OKLCH and checked against WCAG 2 and APCA.
- **Radius:** four presets, `sharp`, `default`, `round` and `pill`, mapped to roles (`radius-inner`, `radius-item`, `radius-element`, `radius-container`, `radius-page`, plus `radius-none` and `radius-full`).
- **Type:** Geist for UI and JetBrains Mono for code. Sizes `xs` to `xl` (12 to 20px), weights 400, 500 and 600, and roles `heading-1` to `heading-3` and `body`.
- **Spacing:** T-shirt steps from `spacing-2xs` (2px) up, on a 4px grid.
- **Motion:** `duration-fast`, `-medium`, `-slow` and `-loop`; `ease-standard`, `ease-enter`, `ease-exit`; `scale-pressed`. Movement respects `prefers-reduced-motion`.
- **Also:** size, icon size, border width and focus ring, shadow, blur and opacity.

Tokens are DTCG JSON in two layers (`tokens/seed.json` and `tokens/alias.json`), built to CSS variables, a Tailwind v4 theme, JSON, SwiftUI and Compose.

## Native support

Tokens already export to SwiftUI and Jetpack Compose, with the same roles as on the web:

```bash
npx werewolf-ui tokens build --platform ios --out exported-tokens
npx werewolf-ui tokens build --platform android --out exported-tokens
```

The default `--platform web` writes CSS variables and the Tailwind v4 theme.

SwiftUI and Jetpack Compose components, generated from the same JSON specs as the React ones, are in progress. The first set is Button, Switch, Input and Badge, targeting iOS 16 (Xcode 15) and Android (Jetpack Compose, minSdk 24). They are not installable through the CLI yet.

## Pro

Werewolf UI Pro adds page blocks, app templates, effects and motion built on this core. See the library at [werewolf-ui.dev/pro](https://www.werewolf-ui.dev/pro).

## Docs languages

The docs site is available in English (`/en`) and Vietnamese (`/vi`).

## Repo structure

| Path | Contents |
| --- | --- |
| `tokens/` | Seed, alias and chart palette tokens |
| `components/` | Component specs (JSON) and their schema |
| `registry.json`, `registry/werewolf/` | Registry source |
| `packages/cli` | The `werewolf-ui` CLI |
| `packages/mcp` | MCP server |
| `packages/tokens` | Theme generator and token build |
| `packages/core` | Shared catalog data |
| `packages/vibe-test` | Naming vibe test for token and class names |
| `apps/docs` | Docs site (Next.js) |
| `skills/werewolf-design` | Agent design skill |
| `docs/` | Decisions, CLI and MCP reference, backlog, plans |
| `AGENTS.md`, `DESIGN.md` | Rules for agents and design rules |

## Contributing

Read [AGENTS.md](AGENTS.md), [DESIGN.md](DESIGN.md) and [docs/DECISIONS.md](docs/DECISIONS.md) first.

```bash
npm install
npm run dev            # docs site at http://localhost:3100
npm test               # tests in every workspace
npm run build:tokens   # build tokens
npm run build:cli      # build the CLI
npm run test:consumers # CLI consumer suite
```

CI does not run automatically. `npm install` sets `git config core.hooksPath .githooks`, so a pre-push hook runs the CLI build, tests and docs typecheck before every push. Paste the local results (tests passed, typecheck, build) into the PR description. Never push with `--no-verify`.

## Roadmap

The component backlog is in [docs/component-backlog.md](docs/component-backlog.md).

The registry already includes the foundation and mobile set, the dashboard pieces (DataTrend, Chart, Navbar, ResizablePanels, Checklist, SortableList) and the chat set (MessageList, MessageBubble, MessageActions, EmojiPicker, Composer, AttachmentPreview, ConversationList, CodeBlock, Timeline). Still planned: Sheet `swipeToDismiss` and ActionSheet, a checkout wave, and travel and booking.

## License

MIT License. See [LICENSE](LICENSE).
