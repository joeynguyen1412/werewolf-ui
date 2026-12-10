# Werewolf UI

Werewolf UI is an agent-ready design system built for Agent Experience (AX), for designers, design engineers and engineers who build apps with AI coding agents. It gives the agent role-based tokens, machine-readable component specs, handwritten React (plus generated SwiftUI and Compose) components, written rules, an offline MCP server and deterministic checks, so every screen looks designed and stays consistent.

The CLI and MCP server are on npm as `werewolf-ui@0.1.0-beta.8` (dist tags `latest` and `beta`).

Docs: https://www.werewolf-ui.dev (English and Vietnamese).

## Who it is for

- Designers, design engineers and engineers who build UI with agents such as Cursor, Claude Code or Codex.
- Anyone who wants an agent to pick tokens by role instead of hardcoding colors and sizes.

## How it works

- **Role-based tokens.** Tokens are named for what they do (`color-text-secondary`), not how they look. There are no public numeric ramps.
- **One seed, full theme.** Three choices in `tokens/seed.json` (accent, gray tint, radius) generate every value for dark and light mode. Both modes ship. Each app sets one on `:root`: light for a new app, or the app's own mode when Werewolf joins an existing one. The generator checks contrast and refuses to build a theme that fails.
- **Agent rules.** `init` writes a design skill (`.agents/skills/werewolf-design/SKILL.md`) and a managed block in `AGENTS.md`, plus files for your coding agent: `--agent claude,copilot,windsurf,gemini,cline,cursor,codex,jules,amp,other` or `all`. Without the flag it keeps `.cursor/rules/werewolf.mdc` and adds the agents it detects. The agent reads the rules before it writes UI. Ask your agent: "Run `npx werewolf-ui@latest init --agent <id> --yes --json` and report the written files."
- **llms.txt.** The docs site serves `llms.txt` and a Markdown version of every page.
- **Remote registries.** `add @<namespace>/<item>` installs from a registry in `werewolf.json`; `login` signs in to one in the browser and keeps the key outside the app.
- **MCP server.** Eight tools, seven of them read-only (`list_components`, `search`, `get_component`, `get_skill_file`, `generate_theme`, `lint` and `check_page`, which matches `npx werewolf-ui check`), plus `operate_page` for apps that mount `AgentBridge`.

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

85 components ship in the registry (`registry/werewolf/ui/`), each with a spec in `components/<name>.spec.json`:

`button`, `button-group`, `input`, `number-input`, `counter`, `list`, `otp-input`, `select`, `tabs`, `calendar`, `date-picker`, `time-picker`, `card`, `carousel`, `dialog`, `alert-dialog`, `badge`, `token`, `avatar`, `avatar-stack`, `group-avatar`, `label`, `field`, `tooltip`, `textarea`, `checkbox`, `radio-group`, `rating`, `switch`, `separator`, `skeleton`, `spinner`, `stepper`, `timeline`, `logo`, `progress`, `popover`, `dropdown-menu`, `sheet`, `sidebar`, `slider`, `color-picker`, `accordion`, `toast`, `breadcrumb`, `pagination`, `table`, `tokenizer`, `combobox`, `metadata`, `alert`, `kbd`, `image`, `toggle`, `toggle-group`, `link`, `empty-state`, `command`, `scroll-area`, `hover-card`, `context-menu`, `bottom-nav`, `data-trend`, `chart`, `checklist`, `sortable-list`, `navbar`, `resizable-panels`, `message-list`, `message-bubble`, `composer`, `file-upload`, `attachment-preview`, `code-block`, `conversation-list`, `message-actions`, `emoji-picker`, `rich-text-editor`, `toolbar`, `tree`, `phone-input`, `collapsible`, `copy-button`, `tool-call`, `citation`.

The registry also ships `tokens` (the token stylesheet, installed to `styles/werewolf.css`), a `utils` helper for class joining, the shared `behaviors` hooks and `agent-bridge`, the provider an app adds when it wants agents to read and operate its controls.

## Foundations

Full rules in [DESIGN.md](DESIGN.md).

- **Color:** core role tokens for text, surfaces, borders and accent, a hue palette, status tokens, overlays and a separate chart palette (`tokens/chart-palette.json`). Values are generated in OKLCH and checked against WCAG 2 and APCA.
- **Radius:** four presets, `sharp`, `default`, `round` and `pill`, mapped to roles (`radius-inner`, `radius-item`, `radius-element`, `radius-container`, `radius-shell`, `radius-page`, plus `radius-none` and `radius-full`).
- **Type:** Geist for UI and JetBrains Mono for code. Sizes `xs` to `xl` (12 to 20px), weights 300, 400, 500 and 600, and roles `display`, `heading-1` to `heading-3` and `body`.
- **Spacing:** T-shirt steps from `spacing-2xs` (2px) up, on a 4px grid.
- **Motion:** `duration-fast`, `-tactile`, `-seat`, `-medium`, `-slow`, `-spring` and `-loop`; `ease-standard`, `ease-tactile`, `ease-seat`, `ease-enter`, `ease-exit`, `ease-spring`; `scale-pressed`. Movement respects `prefers-reduced-motion`.
- **Also:** size, icon size, border width and focus ring, shadow, blur and opacity.

Tokens are DTCG JSON in two layers (`tokens/seed.json` and `tokens/alias.json`), built to CSS variables, a Tailwind v4 theme, JSON, SwiftUI and Compose.

## Native support

Tokens already export to SwiftUI and Jetpack Compose, with the same roles as on the web:

```bash
npx werewolf-ui tokens build --platform ios --out exported-tokens
npx werewolf-ui tokens build --platform android --out exported-tokens
```

The default `--platform web` writes CSS variables and the Tailwind v4 theme.

SwiftUI and Jetpack Compose components are generated from the same JSON specs as the React ones and install with the CLI. They target iOS 16 (Xcode 15) and Android (Jetpack Compose, minSdk 24). Set a project up with `npx werewolf-ui init --platform ios` (or `android`), then install a component with `npx werewolf-ui add button --platform ios`.

Native components today: Accordion, Alert, AlertDialog, AttachmentPreview, Avatar, AvatarStack, Badge, BottomNav, Breadcrumb, Button, ButtonGroup, Calendar, Card, Carousel, Chart, Checkbox, Checklist, CodeBlock, ColorPicker, Combobox, Composer, ContextMenu, ConversationList, Counter, DataTrend, DatePicker, Dialog, DropdownMenu, EmojiPicker, EmptyState, Field, GroupAvatar, Image, Input, Kbd, Label, Link, List (with ListItem), MessageActions, MessageBubble, MessageList, Metadata, NumberInput, OtpInput, Pagination, Popover, Progress, RadioGroup, Rating, Select, Separator, Sheet, Skeleton, Slider, SortableList, Spinner, Stepper, Switch, Table, Tabs, Textarea, Timeline, TimePicker, Toast, Toggle, ToggleGroup, Token, Tokenizer and Tooltip. Each component page shows its native status and the props a platform leaves out. A component without native status returns `WW_NATIVE_UNSUPPORTED`.

## Pro

Werewolf UI Pro adds page blocks, app templates, effects and motion built on this core. See the library at [werewolf-ui.dev/pro](https://www.werewolf-ui.dev/pro).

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

Planned next: Sheet `swipeToDismiss` and ActionSheet, remaining checkout components (PaymentMethod), and remaining travel and booking components (TimeSlotPicker, SeatMap).

## License

MIT License. See [LICENSE](LICENSE).
