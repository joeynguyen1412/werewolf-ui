<div align="center">
  <a href="https://www.werewolf-ui.dev">
    <img src="apps/docs/public/og.png" alt="Werewolf UI: The design system built for agents" width="760" />
  </a>

  <h1>Werewolf UI</h1>

  <p>
    An agent-ready design system built for Agent Experience (AX). Role-based tokens, JSON component specs, React, Vue, Svelte, Angular, SwiftUI and Jetpack Compose components, written rules, an offline MCP server and deterministic checks.
  </p>

  <p>
    <a href="https://github.com/joeynguyen1412/werewolf-ui/actions/workflows/ci.yml"><img src="https://github.com/joeynguyen1412/werewolf-ui/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/joeynguyen1412/werewolf-ui/actions/workflows/pro-guard.yml"><img src="https://github.com/joeynguyen1412/werewolf-ui/actions/workflows/pro-guard.yml/badge.svg" alt="Pro guard" /></a>
    <a href="https://github.com/joeynguyen1412/werewolf-ui/actions/workflows/native-fixtures.yml"><img src="https://github.com/joeynguyen1412/werewolf-ui/actions/workflows/native-fixtures.yml/badge.svg" alt="Native fixtures" /></a>
    <a href="https://github.com/joeynguyen1412/werewolf-ui/actions/workflows/gitleaks.yml"><img src="https://github.com/joeynguyen1412/werewolf-ui/actions/workflows/gitleaks.yml/badge.svg" alt="Gitleaks" /></a>
    <a href="https://www.npmjs.com/package/werewolf-ui"><img src="https://img.shields.io/npm/v/werewolf-ui?label=npm" alt="npm version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License" /></a>
  </p>

  <p>
    <a href="https://www.werewolf-ui.dev">Docs (EN &amp; VI)</a>
    &middot;
    <a href="https://www.werewolf-ui.dev/components">Components</a>
    &middot;
    <a href="docs/cli.md">CLI Reference</a>
    &middot;
    <a href="docs/mcp.md">MCP Server</a>
    &middot;
    <a href="DESIGN.md">Design Rules</a>
    &middot;
    <a href="https://www.werewolf-ui.dev/llms.txt">llms.txt</a>
  </p>
</div>

---

Werewolf UI is made for designers, design engineers and engineers who build apps with coding agents such as Cursor, Claude Code or Codex. Instead of letting an agent hardcode colors, spacing and sizes, Werewolf gives it semantic tokens, machine-readable specs, written rules and checks it can run itself.

The CLI and offline MCP server are published on npm as `werewolf-ui@0.2.5` (dist tag `latest`).

## Quick start

### Web (React 19, Tailwind CSS v4, Node 20+)

```bash
npx werewolf-ui init
npx werewolf-ui add button input dialog
```

### Vue (Vue 3 or Nuxt, Tailwind CSS v4, Node 20+)

The same commands in a Vue or Nuxt app install the Vue version of each component.

```bash
npx werewolf-ui init
npx werewolf-ui add button input dialog
```

### Svelte (Svelte 5 or SvelteKit, Tailwind CSS v4, Node 20+)

The same commands in a Svelte or SvelteKit app install the Svelte version of each component.

```bash
npx werewolf-ui init
npx werewolf-ui add button input dialog
```

### Angular (Angular 21 or 22, Tailwind CSS v4, Node 20+)

The same commands in an Angular app install the Angular version of each component. A new Angular app needs an import alias in `tsconfig.json` (`"paths": { "@/*": ["./src/*"] }` in `compilerOptions`) and Tailwind (`ng add tailwindcss`) first.

```bash
npx werewolf-ui init
npx werewolf-ui add button input dialog
```

### Native (SwiftUI and Jetpack Compose)

Targets iOS 16 (Xcode 15) and Android Jetpack Compose (minSdk 24):

```bash
# iOS (SwiftUI)
npx werewolf-ui init --platform ios
npx werewolf-ui add button --platform ios

# Android (Jetpack Compose)
npx werewolf-ui init --platform android --module app
npx werewolf-ui add button --platform android
```

### Let your coding agent set it up

Ask your agent:

> Run `npx werewolf-ui@latest init --agent <id> --yes --json` and report the written files.

Supported `--agent` values: `claude`, `copilot`, `windsurf`, `gemini`, `cline`, `cursor`, `codex`, `jules`, `amp`, `other`, or `all`. Without `--agent`, `init` keeps `.cursor/rules/werewolf.mdc` and adds any coding agents it detects in the project.

## How it works

| Pillar | What it does |
| --- | --- |
| **Role-based tokens** | Tokens are named for what they do (`color-text-secondary`, `radius-element`), never raw numeric ramps. Stored as two DTCG JSON layers (`tokens/seed.json` and `tokens/alias.json`). |
| **One seed, full theme** | Three choices in `tokens/seed.json` (accent, gray tint, radius) derive dark and light modes in OKLCH. The generator checks WCAG 2 and APCA contrast and refuses to build a theme that fails. |
| **Agent rules and skill** | `init` writes `.agents/skills/werewolf-design/SKILL.md`, a managed block in `AGENTS.md`, and per-agent rule files so the agent reads the rules before writing UI. |
| **Offline MCP server** | Ships eight tools: seven read-only (`list_components`, `search`, `get_component`, `get_skill_file`, `generate_theme`, `lint`, `check_page`) plus `operate_page` for apps that mount `AgentBridge`. |
| **Deterministic checks** | Static source lint (`npx werewolf-ui lint`) catches hardcoded colors, invalid tokens and styling violations; render check (`npx werewolf-ui check`) inspects live desktop and mobile views in both themes. |
| **Same behavior, tested** | NumberInput, SortableList, Combobox and ten more components are tested with over 500 scenarios of presses, keys and drags, shared by React, Vue, Svelte and, in part, Angular ([what is covered and what is not](https://www.werewolf-ui.dev/docs/interaction-testing)). |
| **Remote registries & `llms.txt`** | `add @<namespace>/<item>` installs from configured registries in `werewolf.json` (`login` authenticates in the browser). The docs site serves `/llms.txt`, `/llms-full.txt`, and Markdown via content negotiation. |

## CLI and MCP

Run from your app directory (Node 20+):

| Command | Purpose |
| --- | --- |
| `npx werewolf-ui init` | Initialize config, seed, tokens and agent rules (`--platform web\|ios\|android`) |
| `npx werewolf-ui add <components...>` | Install components from the offline catalog, a URL, or `@<namespace>/<item>` |
| `npx werewolf-ui@latest update` | Preview newer versions of installed web components, `--apply` writes them |
| `npx werewolf-ui theme --accent "<hex>"` | Regenerate tokens from a new accent, gray tint or radius preset |
| `npx werewolf-ui lint src --fix --yes --json` | Lint UI source files and apply proven fixes |
| `npx werewolf-ui check <url...>` | Run headless browser render checks at desktop and phone sizes in both themes |
| `npx werewolf-ui tokens build --platform ios --out exported-tokens` | Export DTCG tokens to CSS, Tailwind v4, JSON, SwiftUI or Compose |
| `npx werewolf-ui docs button` | Read component documentation in the terminal |
| `npx werewolf-ui mcp` | Start the local stdio MCP server |
| `npx werewolf-ui login <registry-url>` | Authenticate with a remote registry (`logout` clears stored credentials) |

Every command accepts `--yes`, `--json` and `--help`. Full reference: [docs/cli.md](docs/cli.md), [packages/cli/README.md](packages/cli/README.md) and [docs/mcp.md](docs/mcp.md).

Components are also served as a registry under the `@werewolf` namespace (`https://www.werewolf-ui.dev/r/{name}.json`, declared in [components.json](components.json)).

## Components

**85 React components** ship in `registry/werewolf/ui/`, each paired with a JSON spec in `components/<name>.spec.json`, alongside 5 support registry items (`tokens`, `utils`, `material`, `behaviors`, `agent-bridge`).

**85 Vue components** ship in `registry/werewolf/vue/ui/`, one folder per component with a `.vue` file per part, written against the same specs with the same props and classes as React. `add` installs them in a Vue 3 or Nuxt app, and each component page on the docs site shows their code in the Code tab. [packages/vue](packages/vue/README.md) explains how they are laid out and tested.

**85 Svelte components** ship in `registry/werewolf/svelte/ui/`, one folder per component with a `.svelte` file per part, in Svelte 5 with runes, written against the same specs with the same props and classes as React. `add` installs them in a Svelte or SvelteKit app, and each component page on the docs site shows their code in the Code tab. [packages/svelte](packages/svelte/README.md) explains how they are laid out and tested.

**85 Angular components** ship in `registry/werewolf/angular/ui/`, one file per component, for Angular 21 and 22 with standalone components and signals, written against the same specs with the same props and classes as React. Each component page on the docs site shows their code in the Code tab. [packages/angular](packages/angular/README.md) explains how they are laid out and tested.

**69 native components** are generated from the same JSON specs for SwiftUI (iOS 16+) and Jetpack Compose (minSdk 24+). Each component page on the docs site lists its native support status and any platform differences; requesting an unsupported native component returns `WW_NATIVE_UNSUPPORTED`.

<details>
<summary>All 85 web components</summary>

`accordion`, `alert`, `alert-dialog`, `attachment-preview`, `avatar`, `avatar-stack`, `badge`, `bottom-nav`, `breadcrumb`, `button`, `button-group`, `calendar`, `card`, `carousel`, `chart`, `checkbox`, `checklist`, `citation`, `code-block`, `collapsible`, `color-picker`, `combobox`, `command`, `composer`, `context-menu`, `conversation-list`, `copy-button`, `counter`, `data-trend`, `date-picker`, `dialog`, `dropdown-menu`, `emoji-picker`, `empty-state`, `field`, `file-upload`, `group-avatar`, `hover-card`, `image`, `input`, `kbd`, `label`, `link`, `list`, `logo`, `message-actions`, `message-bubble`, `message-list`, `metadata`, `navbar`, `number-input`, `otp-input`, `pagination`, `phone-input`, `popover`, `progress`, `radio-group`, `rating`, `resizable-panels`, `rich-text-editor`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `slider`, `sortable-list`, `spinner`, `stepper`, `switch`, `table`, `tabs`, `textarea`, `time-picker`, `timeline`, `toast`, `toggle`, `toggle-group`, `token`, `tokenizer`, `tool-call`, `toolbar`, `tooltip`, `tree`

</details>

<details>
<summary>All 69 native components (SwiftUI and Jetpack Compose)</summary>

`Accordion`, `Alert`, `AlertDialog`, `AttachmentPreview`, `Avatar`, `AvatarStack`, `Badge`, `BottomNav`, `Breadcrumb`, `Button`, `ButtonGroup`, `Calendar`, `Card`, `Carousel`, `Chart`, `Checkbox`, `Checklist`, `CodeBlock`, `ColorPicker`, `Combobox`, `Composer`, `ContextMenu`, `ConversationList`, `Counter`, `DataTrend`, `DatePicker`, `Dialog`, `DropdownMenu`, `EmojiPicker`, `EmptyState`, `Field`, `GroupAvatar`, `Image`, `Input`, `Kbd`, `Label`, `Link`, `List` (with `ListItem`), `MessageActions`, `MessageBubble`, `MessageList`, `Metadata`, `NumberInput`, `OtpInput`, `Pagination`, `Popover`, `Progress`, `RadioGroup`, `Rating`, `Select`, `Separator`, `Sheet`, `Skeleton`, `Slider`, `SortableList`, `Spinner`, `Stepper`, `Switch`, `Table`, `Tabs`, `Textarea`, `TimePicker`, `Timeline`, `Toast`, `Toggle`, `ToggleGroup`, `Token`, `Tokenizer`, `Tooltip`

</details>

## Foundations

Full rules and token tables live in [DESIGN.md](DESIGN.md).

| Area | Details |
| --- | --- |
| **Color** | Role tokens for text, surfaces, borders, accent, hues, status, overlays and an ordered chart palette (`color.chart.1` to `color.chart.8` in `tokens/alias.json`). Generated in OKLCH and verified with WCAG 2 and APCA. |
| **Radius** | Four presets (`sharp`, `default`, `round`, `pill`) mapped to roles (`radius-inner`, `radius-item`, `radius-element`, `radius-container`, `radius-shell`, `radius-page`, plus `radius-none` and `radius-full`). |
| **Typography** | Geist for UI and JetBrains Mono for code. Sizes `xs` to `xl` (12 to 20px), weights 300 to 600, and roles `display`, `heading-1` to `heading-3` and `body`. |
| **Spacing & sizing** | 4px spacing grid (`spacing-2xs` and up) and unified pointer-aware control sizes (`size-element-sm` to `xl`). |
| **Motion** | Role durations (`duration-fast`, `-tactile`, `-seat`, `-medium`, `-slow`, `-spring`, `-loop`), easing curves and `scale-pressed`, respecting `prefers-reduced-motion`. |
| **Surfaces** | Elevation shadows (`shadow-low/med/high`, `shadow-inset`), blur/material layers (`material-thin`, `-thick`, `-clear`, `-chrome`, `-refract`), border widths, focus ring and role opacities. |

Export tokens directly for any platform:

```bash
npx werewolf-ui tokens build --platform web --out exported-tokens
npx werewolf-ui tokens build --platform ios --out exported-tokens
npx werewolf-ui tokens build --platform android --out exported-tokens
```

## Free vs Templates

Everything in this repository is free under the MIT license, for commercial projects too. Werewolf UI Templates is a separate paid library of finished apps built on it.

| | Free | Templates |
| --- | --- | --- |
| **What you get** | Tokens, specs, 85 web components, 69 native components, agent rules and skill, CLI, MCP server, lint and render check | 17 apps with 54 screens, 45 page blocks and 23 effects, with recipes and prompts for your agent |
| **Platforms** | React, Vue, Svelte, Angular, SwiftUI, Jetpack Compose | The same six for every screen |
| **License** | MIT | Commercial: one developer, unlimited projects, client work included |
| **Payment** | None | Once, no subscription |
| **Source** | This repository | A separate registry, installed with the same CLI |

The free core is complete without Templates. See the library and the current price at [werewolf-ui.dev/pro](https://www.werewolf-ui.dev/pro).

## Repository structure

| Path | Contents |
| --- | --- |
| `tokens/` | Seed, alias and chart palette DTCG JSON |
| `components/` | Component JSON specs, binding properties and schemas |
| `registry.json`, `registry/werewolf/` | Web component registry source (`ui/`, `lib/`) |
| `packages/cli` | Published `werewolf-ui` CLI and consumer test fixtures |
| `packages/mcp` | Offline MCP server handlers and schemas |
| `packages/tokens` | OKLCH theme generator and multi-platform token build |
| `packages/core` | Shared catalog data, lint engine and native codegen |
| `packages/font` | Werewolf Dot display font source and build |
| `packages/vibe-test` | Naming and design skill eval harness |
| `apps/docs` | Next.js documentation site and `@werewolf` registry host |
| `skills/werewolf-design` | Agent design skill shipped to user projects |
| `axis/` | Agent UI benchmark kit |
| `docs/` | Decisions, CLI and MCP reference, backlog, status and specs |
| `AGENTS.md`, `DESIGN.md` | Repository agent rules and design system specification |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. The rules behind it are in [AGENTS.md](AGENTS.md) and [DESIGN.md](DESIGN.md). Report security problems as [SECURITY.md](SECURITY.md) describes, never in a public issue.

### Local development

```bash
npm ci                     # install dependencies (Node 20+)
npm run dev                # docs site at http://localhost:3100
npm run build:tokens       # build tokens to dist/tokens/
npm run build:cli          # build core catalog data and CLI bundle
npm test                   # run tests across all workspaces
npm run verify             # build:cli + test + docs typecheck
npm run check:comments     # check changed files for narrative comments
npm run test:consumers     # run packed CLI consumer suite
```

### Continuous integration

All checks run automatically on GitHub Actions for pull requests and pushes to `main`:

| Workflow | Trigger | What it checks |
| --- | --- | --- |
| **CI** ([ci.yml](.github/workflows/ci.yml)) | Every PR & push to `main` | Narrative comment check (`deslop-comments.mjs`), CLI build, docs, packages (including CLI) and framework tests on Node 20 and 24, docs typecheck & build, token build |
| **Pro guard** ([pro-guard.yml](.github/workflows/pro-guard.yml)) | Every PR & push to `main` | Ensures no Pro files, license markers or namespaces enter this MIT repository |
| **Interaction checks** ([interaction-checks.yml](.github/workflows/interaction-checks.yml)) | PR & `main` on component, token or browser check changes | Runs Chromium scenarios for React, Vue, Svelte and, in part, Angular |
| **Native fixtures** ([native-fixtures.yml](.github/workflows/native-fixtures.yml)) | Every PR & push to `main` | Verifies committed iOS and Android fixtures match fresh codegen output |
| **Gitleaks** ([gitleaks.yml](.github/workflows/gitleaks.yml)) | Every PR & push to `main` | Scans commit history and working tree for leaked secrets |
| **Native** ([native.yml](.github/workflows/native.yml)) | PR & `main` on native/spec/token changes | Typechecks iOS (`macos-latest`, `swiftc`) and compiles Android (`ubuntu-latest`, Gradle) |
| **Consumers** ([consumers.yml](.github/workflows/consumers.yml)) | PR & `main` on CLI/core/MCP/registry changes | Installs the packed tarball into Next.js and Vite apps (Ubuntu/Node 24/npm smoke on PRs; full 7-layout Ubuntu/Windows, Node 20/24, npm/pnpm/yarn/bun matrix on `main` and Publish) |
| **Sitemap lastmod** ([sitemap-lastmod.yml](.github/workflows/sitemap-lastmod.yml)) | Push to `main` | Checks the committed docs sitemap lastmod snapshot |

## Roadmap

The full component backlog lives in [docs/component-backlog.md](docs/component-backlog.md).

Planned next: Sheet `swipeToDismiss` and ActionSheet, remaining checkout components (`PaymentMethod`), and remaining travel and booking components (`TimeSlotPicker`, `SeatMap`).

## License

MIT License. See [LICENSE](LICENSE).
