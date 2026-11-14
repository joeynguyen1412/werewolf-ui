# AGENTS.md

Operational guide for AI coding agents (Cursor, Claude Code, Codex and others) working on this repo. Read this file first, then [DESIGN.md](DESIGN.md) for design rules and [docs/DECISIONS.md](docs/DECISIONS.md) for the decision log.

Owner: Joey (product designer). Docs language: English.

The original status snapshot below was checked against `main` at `66bd488` (2026-10-04). Calendar, DatePicker and Sidebar were audited against `origin/main` at `a02843c` (2026-10-08); Joey approved them for the alpha on 2026-10-14. Older status rows are historical, not a current merge inventory. If the repo has moved on, trust the repo over this file and fix this file in the same PR. Registry source inventory for this work was checked against `origin/main` at `e8a1d7f` (2026-10-08). Alert, Kbd, Toggle, ToggleGroup, Link, EmptyState and Command are on `main`; Joey approved every registry component for the alpha on 2026-10-14 (specs stay draft).

## What Werewolf is

- A commercial design system for anyone in tech who builds UI with AI coding agents: designers, design engineers and engineers.
- npm package name: `werewolf-ui`. The plain name `werewolf` and the scope `@werewolf` are taken on npm.
- Registry namespace: `@werewolf`, live and declared in `components.json` (`https://www.werewolf-ui.dev/r/{name}.json`; independent of npm).
- Handwritten React components for the web. SwiftUI and Compose get tokens, the theme runtime and components generated from specs (Joey, 2026-11-08): Alert, Badge, Button, Card, EmptyState, Input, Kbd, Label, Separator, Skeleton, Spinner, Switch and Token, installed with `init --platform` and `add --platform`.
- Source of truth: neutral JSON (DTCG tokens now, component specs later).
- Dark is the default mode of this repository and the docs site. User projects choose their own: init installs both modes, a new app starts light, and an existing app keeps the mode it shows today (`colorMode` in `werewolf.json`; Joey, 2026-11-03).
- Business: free core (tokens, CLI, MCP server). Pro Solo is a one-time purchase at $99 through Polar. A checkout code, created in Polar, brings Solo to $59 (40/99 off, 40.4040...%). No subscription, no founder price. Team license from $299 (Joey, 2026-11-10; replaces the 2026-11-05 early-bird window, the 2026-10-17 $149 price and the 2026-11-01 early-bird 75%). Primitives are free under MIT; screens and large agent components are Pro (Joey, 2026-10-17). Install is open. A full refund is available for any reason within 14 days after installation opens. Whether Pro stops if demand misses a target is still open (target not set yet). Joey changes prices in Polar; the public docs site does not list prices.
- Domain: `werewolf-ui.dev` (Joey, 2026-10-17).
- License: MIT since `werewolf-ui@0.1.0-alpha.1` ([#171](https://github.com/joeynguyen1412/werewolf-ui/pull/171)), see [LICENSE](LICENSE); earlier versions were `UNLICENSED`. Everything in this repository is MIT, so never put Pro code here. The Pro guard (`packages/cli/scripts/pro-guard.mjs`, workflow **Pro guard**) fails on any path segment `pro`, `pro-*` or `werewolf-pro*`, the `LicenseRef-Werewolf-Pro` identifier, the `@werewolf-pro/` namespace (placeholder) or a registry item with `meta.pro` or a non-MIT `license`; its test packs the npm tarball and scans it too. Markdown under `docs/` and at the root may describe Pro. Pro screens, blocks and effects live in the private werewolf-pro repository under their own license.

## Repo map

| Path | What is there | State on `main` |
| --- | --- | --- |
| `tokens/seed.json` | User choices: `accent`, `gray-tint`, `radius-base` (`density` was removed on 2026-10-10; the build throws if a seed still sets it) | `accent` is `#111111` (Joey, 2026-10-04); the default build passes |
| `tokens/alias.json` | Public role tokens. Every value is a reference, never a raw value | Shipped |
| `tokens/chart-palette.json` | Chart series order | Shipped |
| `tokens/fixtures/seed.violet.json` | Test seed: `#7c5cff`, gray-tint 0.25, radius 8px | Shipped |
| `packages/tokens/src/theme.mjs` | Theme generator: OKLCH color math, WCAG 2 and APCA checks, chart CVD analysis | Shipped |
| `packages/tokens/src/derive.mjs` | Seed to internal `_derived` tokens (colors from `theme.mjs`, radius, size, type, motion, shadow) | Shipped |
| `packages/tokens/src/build.mjs` | Style Dictionary build to CSS, JSON, SwiftUI, Compose, Tailwind | Shipped |
| `packages/tokens/src/write.mjs` | Writer using supplied seed, alias and chart data, with selected platforms | A3 shipped in [#119](https://github.com/joeynguyen1412/werewolf-ui/pull/119); repository build wrapper retained |
| `packages/tokens/src/tailwind.mjs` | Tailwind v4 output: `@theme` utilities that point at the token variables | Approved (Joey, 2026-10-14) |
| `packages/tokens/test/` | `theme.test.mjs`, `tokens.test.mjs`, `tailwind.test.mjs` | Shipped |
| `packages/vibe-test/` | Token and class naming vibe test harness (agents, blind judges, linter numbers, Tailwind class mode) | Shipped; round 1 ran 2026-10-04; round 2 ran 2026-10-08, first with terra (stopped on API credits) then complete with a GLM agent and a second-vendor judge: no naming variant beat run-to-run noise, current names kept, see [docs/vibe-test/2026-10-08-r2.md](docs/vibe-test/2026-10-08-r2.md) |
| `docs/DECISIONS.md` | Decision log and open items | Shipped |
| `docs/foundations/color.md` | Color rules for users of the system | Shipped |
| `docs/cli.md` | CLI reference: commands, options, exit codes, every `WW_*` diagnostic code, compatibility, limitations (a CLI test fails if a code is missing) | E2 shipped in [#135](https://github.com/joeynguyen1412/werewolf-ui/pull/135) |
| `docs/release.md`, `packages/cli/consumers/` | Packed consumer/browser gate, CI matrix and publication handoff | E3 shipped in [#136](https://github.com/joeynguyen1412/werewolf-ui/pull/136); `werewolf-ui@0.1.0-alpha.0` published 2026-10-13 (dist tags `latest`, `alpha`) |
| `.github/workflows/publish.yml`, `packages/cli/scripts/release-candidate.mjs` | Manual staged npm publication: reruns the gate and every consumer layout, verifies the exact tarball, stages it for Joey's two-factor approval | Shipped in [#139](https://github.com/joeynguyen1412/werewolf-ui/pull/139) and [#140](https://github.com/joeynguyen1412/werewolf-ui/pull/140); published 0.1.0-alpha.0; consumer layouts added to Publish pending review |
| `.github/workflows/ci.yml`, `.github/workflows/consumers.yml` | CI runs `npm test` (Node 20 and 24) on pull requests and `main`; the seven consumer layouts run only by hand or from Publish | Pending review (Joey decided 2026-10-14 to save Actions minutes) |
| `.github/workflows/trigger-pro-rebuild.yml` | After a successful Vercel Production deployment, POSTs to the Pro project's Vercel Deploy Hook (secret `PRO_DEPLOY_HOOK_URL`) so Pro rebuilds against the new registry | Pending review (hook and secret not created yet) |
| `docs/component-backlog.md` | Build order for new components, props with priorities (P1, P2, P3), gaps in shipped components, shared prop names | Pending review |
| `packages/core/` | Private catalog workspace, shared registry builder and versioned package data | A1 shipped in [#117](https://github.com/joeynguyen1412/werewolf-ui/pull/117); A2 strict seed validation and pure theme generation shipped in [#118](https://github.com/joeynguyen1412/werewolf-ui/pull/118); A3 `buildTokens` shipped in [#119](https://github.com/joeynguyen1412/werewolf-ui/pull/119); B1 shared path policy shipped in [#120](https://github.com/joeynguyen1412/werewolf-ui/pull/120); B2 initialization assets shipped in [#121](https://github.com/joeynguyen1412/werewolf-ui/pull/121); B3 installation closure shipped in [#123](https://github.com/joeynguyen1412/werewolf-ui/pull/123); C1 internal style extraction shipped in [#126](https://github.com/joeynguyen1412/werewolf-ui/pull/126); C2 source-only lint shipped in #128; C3 bounded scanning and safe fixes shipped in [#129](https://github.com/joeynguyen1412/werewolf-ui/pull/129) |
| `packages/cli/` | CLI `werewolf-ui` | Help/version scaffold and packed-catalog checks shipped in #117; packed theme generation shipped in #118; A3 packed writer checks shipped in #119; B1 project/config detection and package-manager adapters shipped in #120; B2 idempotent init and reversible writes shipped in #121; B3 add shipped in #123; B4 theme and packed app acceptance shipped in [#124](https://github.com/joeynguyen1412/werewolf-ui/pull/124); C3 lint shipped in [#129](https://github.com/joeynguyen1412/werewolf-ui/pull/129); D2 MCP launch shipped in [#132](https://github.com/joeynguyen1412/werewolf-ui/pull/132); D3 packed equivalence and client docs shipped in [#133](https://github.com/joeynguyen1412/werewolf-ui/pull/133); E1 tokens build shipped in [#134](https://github.com/joeynguyen1412/werewolf-ui/pull/134); E2 `docs` command, per-command help, [docs/cli.md](docs/cli.md) and lint without a package-manager choice shipped in [#135](https://github.com/joeynguyen1412/werewolf-ui/pull/135); E3 release-candidate consumer gate shipped in [#136](https://github.com/joeynguyen1412/werewolf-ui/pull/136); `werewolf-ui@0.1.0-alpha.0` published on npm 2026-10-13 |
| `packages/mcp/` | Private MCP handlers, schemas and server factory | D1 shipped in [#131](https://github.com/joeynguyen1412/werewolf-ui/pull/131); D2 stdio, scoped reads, cancellation and CLI launch shipped in [#132](https://github.com/joeynguyen1412/werewolf-ui/pull/132); D3 packed equivalence and client docs shipped in [#133](https://github.com/joeynguyen1412/werewolf-ui/pull/133) |
| `skills/werewolf-design/` | Design skill shipped to users (DESIGN.md 15): `SKILL.md` routes the task, `references/` holds rules 1 to 31, the symptom table and the fresh-eye review. `evals/` stays in this repository | Pending review; the split into a router and references was kept by Joey on 2026-11-07 after the eval ([docs/vibe-test/2026-11-07-skill-routed.md](docs/vibe-test/2026-11-07-skill-routed.md)), pending review |
| `packages/cli/src/render-check.mjs`, `apps/docs/scripts/render-check.mjs`, `docs/proposals/render-check.md` | Render check: screenshots at desktop and phone in both themes and named findings static lint can't see. One module behind `npx werewolf-ui check <url...>`, the MCP `check_page` tool (loopback only) and the docs script (`npm run check:render -w @werewolf-ui/docs`). The browser is not bundled: `playwright-core` from the app, or `CHROME_PATH` | Joey chose all three 2026-11-02; merged in #291; command and tool shipped in 0.1.0-beta.0 |
| `docs/proposals/skill-distribution.md` | The design skill as the landing message, and a one-command install through public skill directories | Proposed, pending Joey |
| `components/spec.schema.json` | JSON Schema for component specs | Approved (Joey, 2026-10-14); specs stay draft |
| `components/screen-recipe.schema.json` | JSON Schema for screen recipes: shell, layout, intents, regions, fill points, states, data (Pro screens use it from `werewolf-pro`) | Decided by Joey 2026-10-27, pending review ([docs/proposals/pro-screen-gate.md](docs/proposals/pro-screen-gate.md)) |
| `components/registry-index.schema.json` | JSON Schema for a remote registry index: screens, effects and motion pieces, one entry per piece, metadata and usage only. MCP reads indexes through `packages/mcp/src/remote-index.mjs`; the docs site serves its registry description (with `related` from `WEREWOLF_RELATED_REGISTRIES`) at `/.well-known/werewolf-registry.json` | Built 2026-11-05, pending review ([spec](docs/specs/2026-11-05-registry-index-discovery-design.md)) |
| `components/<name>.spec.json` | Component specs: props, anatomy, states, token bindings, a11y, examples | One per registry component, all `draft` |
| `components/binding-properties.json`, `packages/core/scripts/audit-specs.mjs`, `packages/core/src/native/expr.mjs` | Closed binding roles, a spec audit, and token arithmetic for native codegen | Shipped in #328 |
| `registry.json`, `registry/werewolf/` | Registry source: `lib/utils.ts` (`cn`), `ui/<name>.tsx` | `utils` and all existing component files, including `separator`, `skeleton`, `spinner`, `progress`, `popover`, `dropdown-menu`, `sheet`, `slider`, `accordion`, `toast`, `breadcrumb`, `pagination`, `table`, `table-selection`, `tokenizer`, `combobox`, `metadata`, `color-picker` and `stepper`, exist on the verified `origin/main`; NumberInput and the Wave 1 components ScrollArea, HoverCard, ContextMenu, BottomNav and Rating are on main at `b32ec40` |
| `components.json` | Install config, declares the live `@werewolf` registry (`https://www.werewolf-ui.dev/r/{name}.json`) | Done |
| `registry/werewolf/ui/calendar.tsx`, `date-picker.tsx`, `sidebar.tsx` | Calendar, DatePicker (two components, two docs pages, single date or range with `mode`) and Sidebar navigation, with behavioral regression tests | Approved for the alpha (Joey, 2026-10-14) |
| `registry/werewolf/ui/alert.tsx`, `kbd.tsx`, `toggle.tsx`, `toggle-group.tsx`, `link.tsx`, `empty-state.tsx`, `command.tsx` | Seven new registry components with draft specs, docs and regression tests | On `main`; approved for the alpha (Joey, 2026-10-14) |
| `registry/werewolf/ui/rating.tsx`, `components/rating.spec.json` | Accessible star rating input and display with whole or half steps | On `main` at `b32ec40`; spec stays draft |
| `registry/werewolf/ui/data-trend.tsx`, `components/data-trend.spec.json` | Metric block with an optional label icon, current value, direction, automatic tone and comparison text | Joey approved the design 2026-10-16; up uses success, down uses danger, flat is neutral, with no tone override; shipped in [#169](https://github.com/joeynguyen1412/werewolf-ui/pull/169) at `cd754c3`; Chart follows in a separate draft PR |
| `registry/werewolf/ui/chart.tsx`, `registry/werewolf/lib/chart/`, `components/chart.spec.json` | Eleven chart forms with one typed API, including an activity calendar, accessible data views and interaction-only motion; dashboard screens moved to Pro on 2026-10-18 | Design and eight soft background chart aliases approved by Joey 2026-10-16; Joey also requests white 2px point rings with a light shadow and no line/bar outlines; presentation follows live theme radius; implementation pending review in draft #173, spec stays draft |
| `registry/werewolf/ui/context-menu.tsx`, `hover-card.tsx`, `bottom-nav.tsx`, `scroll-area.tsx` | Wave 1 components, draft specs and docs pages | Components, card previews, playgrounds and expanded examples are on `main` at `cd754c3`; BottomNav floating capsule redesign and `showLabels` are pending review |
| `registry/werewolf/ui/checklist.tsx`, `sortable-list.tsx`, `navbar.tsx`, `resizable-panels.tsx` | Wave 2 components with draft specs, EN and VI docs pages and regression tests; no new npm dependency. Navbar is links plus one submenu of links (not a menubar) and reuses Popover. FilterBar was removed on 2026-11-06 | Built 2026-10-22, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/message-list.tsx`, `message-bubble.tsx`, `message-actions.tsx`, `emoji-picker.tsx`, `composer.tsx`, `attachment-preview.tsx`, `conversation-list.tsx`, `avatar-stack.tsx`, `group-avatar.tsx`, `registry/werewolf/lib/emoji-data.ts` | Wave 4 chat components, plus AvatarStack and GroupAvatar beside Avatar, with draft specs, EN and VI docs pages and regression tests; TypingIndicator is part of MessageList; hover actions (react, reply, forward, pin, select), multi-select, delivery states and our own emoji data; no new dependency | Built 2026-10-23, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/file-upload.tsx`, `components/file-upload.spec.json` | FileUpload: a dropzone around a real file input (keyboard and drag and drop), accept, maxSize, maxFiles, multiple, controlled or uncontrolled list with progress, uploaded mark, retry and named remove buttons; reuses AttachmentPreview's tile, Button and Progress; no new dependency | Built 2026-10-24, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/timeline.tsx`, `components/timeline.spec.json` | Timeline: an ordered list of events with dot, icon or avatar markers colored by status, a connector, title, time, description and content; vertical or horizontal; no new dependency | Built 2026-10-24, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/button-group.tsx`, `components/button-group.spec.json` | ButtonGroup and ButtonGroupSeparator: a named row or column of Buttons, attached (shared edges, outer corners round) or spaced with `gap-sm`; group `size` (default `lg`) and `variant` (default `secondary`) reach direct Button children as defaults; stays a Server Component; no new dependency | Built 2026-10-24, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/logo.tsx`, `registry/werewolf/lib/logo-data.ts`, `registry/werewolf/lib/flag-data.ts`, `components/logo.spec.json` | Logo: marks of other products (80 across AI agents, Google, social networks and developer tools) and 68 country flags, at icon sizes; a brand is one outline in its own color, or the icon color with `colored={false}`, the Werewolf wolf head (from `apps/docs/app/icon.svg`) is the default mark; a flag keeps its colors in one 4:3 rectangle with one border and corner (`shape` removed 2026-10-27); the two data files are the only registry files allowed to hold hex colors; no new dependency | Built 2026-10-26, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/carousel.tsx`, `components/carousel.spec.json` | Carousel: one slide at a time, previous and next glass buttons, and a dot for each slide on a glass pill; `loop` wraps the ends; no new token | Built 2026-10-30, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/time-picker.tsx`, `components/time-picker.spec.json` | TimePicker: a field trigger that opens hours and minutes. A date and a range stay on DatePicker. A date with a time is the two fields beside each other | Built 2026-10-30, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/counter.tsx`, `components/counter.spec.json` | Counter: a compact whole-number count, minus then the value then plus, for guests, seats and items. Field examples add a date (DatePicker) and a time (Input type time) | Built 2026-10-30, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/rich-text-editor.tsx`, `components/rich-text-editor.spec.json` | RichTextEditor: Textarea's field box with a toolbar (marks, headings, lists, quote, code block, link, undo and redo), HTML in and out, a link row, a character count and limit, and a hidden input for forms; only the toolbar's formats can be applied or pasted. First registry component with an editor engine dependency (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` 3.32.0, MIT); 8 npm packages in total, at the ceiling | Built 2026-10-28, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `registry/werewolf/ui/code-block.tsx`, `components/code-block.spec.json` | CodeBlock with a header, copy feedback, line numbers, highlighted lines, wrap toggle and a small pluggable highlighter; no new dependency | Built 2026-10-24, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)) |
| `apps/docs/` | Next.js docs (`/components/<name>`, `/tokens`), serves the registry at `/r/<name>.json`, registry and spec tests | Approved (Joey, 2026-10-14); CLI as the primary installation path across EN/VI pages and agent Markdown is pending review |
| `apps/docs/app/[lang]/(library)/components/component-doc.tsx`, `apps/docs/lib/native-page.ts`, `apps/docs/lib/native-nav.ts` | Component page platform mode for components with native support: platform bar (Tabs, framework, status, coverage), native Preview in dark and light frames with real pt/dp size and always visible Swift or Kotlin code, "Different on {platform}" in the props panel, Platform support table (`#support`), native Examples, Accessibility and Install steps, "Native" label in the components sidebar; Do and don't uses soft status fills on every page | Built 2026-11-12, pending review ([docs/DECISIONS.md](docs/DECISIONS.md)); screenshots for Joey before any push |
| `apps/docs/lib/docs/` | Written docs pages as data (EN and VI): Introduction, Installation, Migrate an existing app, Design skill, Using components, Screen patterns, Theming, AI agents and MCP, Accessibility, Typography, Iconography, CLI, Troubleshooting and FAQ, Changelog, References. `release.ts` holds the published CLI version and its packed catalog; update it in the PR that publishes a new version | Docs section rewrite requested by Joey 2026-10-24, pending review |

Not in the repo yet: `.cursor/rules`.

## Commands

Node 20 or newer (`engines` in the root `package.json`). npm workspaces (`packages/*`).

```bash
npm ci                                   # install
npm run build:cli                        # build catalog and executable before core/CLI tests
npm test                                 # all workspaces, all must pass; counts grow with regression coverage
npm test -w @werewolf-ui/tokens          # token tests only
npm test -w @werewolf-ui/vibe-test       # vibe-test tests only
npm test -w @werewolf-ui/docs            # registry, spec, class and Button tests only

npm run build:tokens                     # build from tokens/seed.json (accent #111111)
node packages/tokens/src/build.mjs --seed tokens/fixtures/seed.violet.json --out dist/tokens   # build from another seed

npm run dev                              # docs at http://localhost:3100 (builds tokens, registry and theme variants first)
```

CI does not run automatically (see Workflow), except **Pro guard**, which runs on every pull request and push to `main` (no install, seconds). The CI workflow runs only by hand: Actions, **CI**, Run workflow. The consumer matrix (Linux and Windows, Node 20 and 24, npm, pnpm, yarn, bun) is expensive and runs only from the Publish workflow or by hand: Actions, **Consumers**, Run workflow. Run it by hand after a change to CLI runtime, path or process code. **Trigger Pro rebuild** runs on its own after each successful Vercel Production deployment and calls the Pro project's deploy hook (secret `PRO_DEPLOY_HOOK_URL`; it passes with a notice while the secret is missing).

Build output goes to `dist/tokens/` (git-ignored, never commit it):

| File | Content |
| --- | --- |
| `web/werewolf.css` | CSS variables. Dark on `:root, [data-theme="dark"]`, light on `[data-theme="light"]` |
| `web/dark.css`, `web/light.css` | The same, one mode per file |
| `web/tailwind.css` | Tailwind v4: the same variables, plus `@theme` utilities that point at them. Same `:root` / theme / `pointer: coarse` split as `werewolf.css`. Import after `@import "tailwindcss"` |
| `json/<mode>.json` | `{ tokens: { name: value }, chartPalette: [...] }` for CLI, MCP, docs |
| `ios/Werewolf<Mode>.swift` | SwiftUI `Color` and `CGFloat` constants plus `chartPalette` |
| `android/Werewolf<Mode>.kt` | Compose `Color`, `dp`, `sp` constants plus `chartPalette` (package `dev.werewolfui.tokens`) |

Vibe test commands are in [packages/vibe-test/README.md](packages/vibe-test/README.md). `packages/vibe-test/runs/` is git-ignored.

## Hard rules

### Product name and commands
- Always write `npx werewolf-ui ...` in docs, code, prompts and error messages.
- Never write `npx wolf`. An unrelated npm package named `wolf` exists, and `npx wolf` would run it.
- `wolf` is only a binary alias after a global install (`npm i -g werewolf-ui`). Do not use it in instructions a user copies.
- Some files on `main` (`docs/DECISIONS.md`, `tokens/seed.json`, `packages/tokens/README.md`) say `wolf theme` or `wolf lint` as shorthand. In anything a user runs, write `npx werewolf-ui theme` and `npx werewolf-ui lint`.

### Tokens
- Two DTCG layers only: `tokens/seed.json` and `tokens/alias.json`. Do not add a third public layer.
- No public numeric ramps. Never add `accent-1..12`, `gray-100..900` or similar.
- Every value in `alias.json` is a reference like `{_derived.neutral.page}`. A test enforces this.
- `_derived` is internal. It must never appear in any output (a test checks this).
- Only the theme command (shipped in #124) changes an existing consumer `seed.json`; init creates it only if absent. Changing the default seed is a decision for Joey, not a refactor.
- Adding, renaming or removing a public token is a design decision. Update `alias.json`, [DESIGN.md](DESIGN.md) and [docs/DECISIONS.md](docs/DECISIONS.md) in the same PR, and say so in the PR body.

### Naming
- Property first: `color-text-secondary`, `color-background-raised`, `radius-element`, `font-size-md`.
- Hue after property: `color-text-green`, never `color-green-text`.
- Plain status words: `danger`, `success`, `warning`, `info`. Their soft fill, text and border are aliases of red, green, yellow, blue. `color-success` and `color-warning` alias their hue; `color-danger` and `color-info` are their hue darkened just enough for white text (DESIGN.md 5.3).
- `*-on-*` tokens carry a property: `color-text-on-accent`, `color-icon-on-accent`, never `color-on-accent`.
- Property words are never abbreviated: `font-size-*`, `font-weight-*`, `font-family-*` (not `fs`, `fw`, `ff`). Short forms exist only for scale steps: `xs`, `sm`, `md`, `lg`, `xl` and `shadow-med`.
- Elevation names, not context names: `shadow-low/med/high`, never `shadow-card` or `shadow-dialog`.
- See the naming section in [DESIGN.md](DESIGN.md) for the full list and the reasons.

### Colors and styling in code
- Never hardcode a color (hex, `rgb()`, `hsl()`, `oklch()`, named colors) in components, docs examples or generated code. Use alias tokens, for example `var(--color-text-primary)`.
- Never invent a token name. Only names in `alias.json` (as built into `dist/tokens/json/<mode>.json`) exist.
- If no token fits, stop and raise it. Missing tokens make agents hardcode, so a gap is a bug to report, not a reason to inline a value.
- Text on a `color-<hue>` solid only with `color-text-on-<hue>` (solid Avatar fallback). Never icons on hue solids. Badges, banners, tags and soft initial avatars use `color-background-<hue>` with `color-text-<hue>`.
- BottomNav count exception (Joey, 2026-10-16; pending review): notification counters use solid `color-danger`, `color-text-on-danger` and `radius-full`. Standalone Badge variants keep soft fills.
- The only exception: `color-danger`, `color-success`, `color-warning` and `color-info` take text and icons with their own `color-text-on-<status>` and `color-icon-on-<status>` (for example a solid Delete button). Never pair an on-status token with another fill.
- On `color-accent`, text and icons use only `color-text-on-accent` and `color-icon-on-accent`. This covers every accent fill, not just buttons: logo marks, brand tiles, project icons, selected chips, unread counts. Never `color-text-primary` or `color-text-accent` there; with the default seed, dark accent equals text-primary, so that text is invisible (1.00:1). `color-accent-muted` is not a solid; use `color-text-on-muted` on it.
- Hover and pressed are overlays layered on the normal fill. Do not make new hover colors. On `color-accent`, `color-danger`, `color-success`, `color-warning` and `color-info` use that solid's own `color-overlay-hover-on-<solid>` / `color-overlay-pressed-on-<solid>`; `color-overlay-hover` / `-pressed` are for neutral fills.
- Disabled controls: `color-background-disabled`, `color-text-disabled`, `color-icon-disabled`.
- Charts use `chartPalette` in order, which returns `color-chart-1` through `color-chart-8`; each role alias follows its ordered hue. Red is reserved for series 8 (Joey, 2026-10-16). Gray is for "other" and "no data". Series 1 reaches 3:1 on page and surface in both modes. More than 4 series need direct labels or patterns.
- C2 source-only core lint shipped in #128. C3 `npx werewolf-ui lint [paths...] [--fix] [--json]` shipped in #129 and is part of the published `werewolf-ui@0.1.0-alpha.0`. It reports static styling violations and applies only proven edits. Ambiguous colors remain suggestions; dynamic styles remain warnings.

### Sizes, touch and breakpoints
- One size set for every screen. Never add per-breakpoint sizes like `size-element-md-mobile` or `md:h-10`. Size follows the input (finger or mouse), not the screen width.
- Control heights come only from `size-element-sm/md/lg/xl`: 28, 32, 36 and 44px on mouse, `md` is the default. On touch (`@media (pointer: coarse)`) `werewolf.css` and `tailwind.css` raise `md` to 36px, `lg` to 44px and `xl` to 48px in both themes; `sm` stays 28px. Do not write your own `pointer` or `hover` media queries for sizes.
- Dense or roomy UI is chosen per region, not by a global setting. Pick the `size` prop per region (`sm` for toolbars, tables and dense menus, `md` by default and for props panels, `lg` for roomy forms and settings, `xl` for the primary action and touch-first screens), and never put two neighbouring steps in one row. Each step fixes its text, icon, gap and padding (DESIGN.md 9).
- Any control shorter than 44px on touch (`sm`, `md`, checkbox, icon button, close button) keeps its look but extends its hit area to `size-target-min` (24px on mouse, 44px on touch) with a transparent `::before` or padding.
- `<input>` and `<textarea>` are replaced elements and can't paint `::before`, so Input has no hit-area extension: `sm` stays 28px and `md` is 36px on touch. Don't add `before:` classes to Input (a test fails); on touch-first screens use Input `lg` (44px on touch) or `xl` (48px). To grow a smaller field's target, wrap it in a padded `<label>` instead.
- Inputs, selects and textareas use `font-size-input` (14px on mouse, 16px on touch, so iOS Safari does not zoom the page on focus).
- Breakpoints are for layout only (columns, sidebar to tab bar, page padding). Use Tailwind's defaults `sm` 640, `md` 768, `lg` 1024px. Do not add custom breakpoints.

### Tailwind classes and components
- A color class is the utility plus the token name without `color-`: `bg-background-surface`, `bg-accent`, `text-text-on-accent`, `text-icon-primary`, `border-border`, `outline-focus-ring`. Each utility only knows the tokens made for its property, so `bg-text-primary` does not exist. The one exception is `ring-accent`, the 2px edge of a picked tile (RadioGroup card).
- Solid and soft fills differ by name: `bg-red` is the solid (text only with `text-text-on-red`), `bg-background-red` the soft fill for badges.
- Scales: `rounded-element`, `shadow-med`, `font-medium`, `text-sm` (from `font-size-sm`), `text-heading-1` (size, leading and weight in one), `h-element-md` (12 element size classes: `h-`, `w-` and `size-element-sm/md/lg/xl`), `duration-medium`, `ease-enter`, `backdrop-blur-lg`, `scale-pressed`, `opacity-pending`, `z-overlay`. Plain `border` is `border-width`.
- Tailwind's own palette, radius, shadow, font weight and type scales are cleared: `bg-red-500`, `text-white`, `rounded-lg`, `font-bold` produce no CSS.
- Glass: `material-thin` (bars), `material-thick` (sheets, popovers, dialogs, menus), `material-refract` (fixed-size elements only), `material-clear` (see-through showcase glass over Werewolf colors, primary text only, never over photos). One class draws fill, blur, saturation, the border and the solid fallbacks; the material colors have no `bg-*` class. Refraction only after `enableMaterialRefraction()` and `refractMaterial(element)` (`registry/werewolf/lib/material.ts`). Rules: DESIGN.md 7.2 and 15 rule 20.
- Gloss: `gloss-on-accent` and `gloss-on-danger` draw the sheen and inner edges of the glossy Button variants, with `shadow-med`. Only Button uses them; don't add gloss to other components or use `color-overlay-highlight-*` / `-shade-*` as fills.
- Hover and pressed: `hover:overlay-hover active:overlay-pressed` on neutral fills, `hover:overlay-hover-on-accent active:overlay-pressed-on-accent` (and `-on-danger`, ...) on solids. There is no `bg-overlay-hover`. Pair them with `transition-control` on the same element: an overlay is a gradient layer, and only `transition-control` fades it in and out.
- Focus: `focus-visible:focus-ring` (width, offset, color and style in one class). Don't build it from `outline-*` classes, and don't use `transition-colors` on focusable elements (it fades the ring in from the text color).
- Press feedback: `motion-safe:active:scale-pressed`, with `scale` in the transition property (`transition-control` includes it).
- Motion: a component that changes visible state is not done without motion. Interactive elements use `transition-control duration-fast ease-standard` (colors, shadow, press scale and overlays, never the focus ring); elements with no overlay may list their color properties. Things that arrive (dialogs, sheets, popovers, menus, tooltips, expanding rows, toasts) animate in with `duration-medium` (dialogs and sheets `duration-slow`, tooltips `duration-fast`) and `ease-enter` on the Sheet pattern (`transition-[translate,opacity] ... starting:opacity-0`, slides behind `motion-safe:starting:`). They leave with `data-[state=closed]:animate-exit-fade|scale|slide-<edge>|collapse` (keyframes with `ease-exit`, one step faster, a fade under reduced motion): a layer that unmounts on close stays only while an animation runs. Anchored layers grow from their trigger's side (`data-[side=bottom]:origin-top` and the three others). Nothing animates on a keyboard action repeated many times a day (CommandDialog opens at once); tooltips that sit together go in a `TooltipGroup`. Static containers (Card, Separator, Badge, Kbd, EmptyState, Metadata, Field) are exempt; components whose interactive children are other components (Pagination, ToggleGroup, TableSelection) inherit their motion. DESIGN.md 11 and 15 rule 21.
- Loading: never blank content while the next content loads. Keep it on screen with `pending` (TabsContent, Table, dims to `opacity-pending`) inside a transition; a Skeleton only for a first load, after about 150ms and for at least 300ms (`useSkeletonDelay`), wrapped in `SkeletonGroup`, shaped like the content. Images use `Image` with `ratio` and an inline blurred `placeholderSrc`. The pulse is `motion-safe:animate-pulse` on `duration-loop`; never write a raw animation duration. DESIGN.md 15, rules 17 and 18.
- Opacity: only the three role tokens, `opacity-pending` (content kept while the next loads), `opacity-disabled` (non-text content in a disabled control, such as a swatch or image), `opacity-subtle` (decorative imagery). Plus `opacity-0` / `opacity-100` as the ends of a fade. No other step (`opacity-60`), no arbitrary value, no color alpha (`text-text-primary/60`, `bg-accent/50`). Never make text lighter with opacity; secondary text uses `text-text-secondary` or `text-text-tertiary`. `apps/docs/test/registry-classes.test.ts` fails otherwise. DESIGN.md 7.3, skill rule 20.
- No `dark:` variants. Tokens switch with `data-theme`; `:root` follows the app's `colorMode` (dark in this repository).
- Spacing: `p-md`, `px-lg`, `gap-sm`, `m-xl`, `space-y-xs`, `top-md` (tokens `spacing-2xs` to `spacing-5xl`). They do not feed widths (`max-w-md` is still a container width); panel widths use `w-panel-sidebar`, `max-w-panel-sm` (tokens `size-panel-*`), other sizes the numeric scale (`size-4` is 16px). Safe area: add `--spacing-safe-<edge>` to the padding of the screen edge a component touches, `pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]`, the only arbitrary padding allowed. Stacking: `z-sticky`, `z-overlay`, `z-popover`, `z-toast`, `z-tooltip` only, never `z-50` (a test fails). Numeric and arbitrary padding, margin, gap and space classes (`p-4`, `px-2`, `gap-1.5`, `-mt-2`, `p-[13px]`) are not allowed in components (zero is fine: `p-0`, `pt-0`): Tailwind still generates them, but `apps/docs/test/registry-classes.test.ts` fails on any in `registry/`.
- Merge classes with `cn` from `@/registry/werewolf/lib/utils` (package `cn`, pinned to `0.4.0`, see DECISIONS). A new token that adds a class must be added there too; `apps/docs/test/utils.test.ts` fails until it is.
- Touch and icons in components: inputs use `text-input`; a control shorter than 44px on touch extends its hit area with `before:absolute before:min-h-(--size-target-min) before:min-w-(--size-target-min)` (see Button); icons are Tabler with `size`, 16px in sm, md and lg, 20px in xl.
- Every registry component has a spec. `apps/docs/test/button.test.tsx` checks that each token binding in the spec appears as a class in the component; copy that pattern for new components.

### Contrast and tests
- The contrast rules in [DESIGN.md](DESIGN.md) are enforced by `theme.mjs` (it throws on any failed check) and by `packages/tokens/test/`. Keep `npm test` green.
- Never lower a threshold, delete a check or loosen a test to make a change pass. Change the color math instead, or raise the conflict in the PR.
- If you change color math, run `npm test` and paste the pass count in the PR body.

### Sources, licenses and brand
- Never copy code, docs, text, logos, fonts, icons or screenshots from any other design system, product or company. Learn from structure only.
- Never name other design systems, libraries or products as a source or reference in code, docs, specs, tests or commit messages. Describe the behavior instead. Package names may appear only in imports and dependencies. `apps/docs/test/no-references.test.ts` enforces this.
  - Exception (repository owner, 2026-11-14; pending review): the References docs page, `apps/docs/lib/docs/references.ts`, and its test name what the repo builds on, each with its repository link and license. The test exempts exactly those two files. Add a row there only for something the repo imports, copies data from or follows; never describe a row as a source of inspiration or as an API copy.
  - Exception: a prop whose type comes from a package may name it where the type is the API, as the `locale` descriptions do ("A date-fns Locale object").
- APCA: use `colorjs.io` (MIT). Do not add `apca-w3` (license is web/WCAG use only, AGPL otherwise).
- Fonts: Geist (UI) and JetBrains Mono (code, technical text), both SIL OFL 1.1. Commercial use and bundling are allowed; ship the OFL text with any bundled font files and never sell the fonts on their own. Do not substitute or add other fonts. One exception (Joey, 2026-10-22; pending review): the docs homepage titles use Zalando Sans Expanded (SIL OFL 1.1) through the docs site class `font-display`. It is not a token and never appears in `registry/`, docs pages or generated output.
- Icons: the docs and registry use Tabler Icons (MIT, `@tabler/icons-react` for React). The system has no icon dependency: the docs tell users they can use any icon set or icon font. Keep Tabler's MIT notice with any copied icon code. Icon color comes from `color-icon-*` tokens, never a hardcoded fill.
- Icon variant and size: outline by default; the `*Filled` variant (e.g. `IconHomeFilled`) only for a selected or on state (active nav item, toggled button, filled star). Never change the `stroke` width. Size is 16px in inputs, selects and `sm`/`md`/`lg` controls, 20px in `xl` controls and navigation. Always pass `size` on every icon; do not rely on the default width and height.
- Icon imports: use the `Icon`-prefixed names (`IconHome`, `IconX`, `IconChevronDown`) from `@tabler/icons-react`, which works in both Server and client components. Full rules in `DESIGN.md` 9.1.
- Check the license of any new dependency before adding it and name it in the PR body.

### Writing docs
- English only.
- Never use the em dash character. Use commas, colons or parentheses. Before committing, check with `rg -n "\x{2014}" <files>` (should print nothing).
- Plain, direct sentences. No marketing filler in technical docs.
- Present tense only for what exists on `main`. Mark everything else as planned or pending. This applies strictly to public site pages and landing copy. Public pages in this repository must not list prices or sale dates.
- Never invent metrics, user counts, quotes or dates.

## Workflow

1. Never commit on `main` or push to it. If your checkout is shared with other agents, do not switch its branch or edit files in it.
2. Before any edit, create your own git worktree from the latest `origin/main`. Do not work in the main clone. Every worktree lives in one folder, `werewolf-ui.worktrees/`, next to the main clone. Never create `werewolf-ui-<topic>` folders beside the clone, and never put a worktree inside another checkout. From any checkout of the repo:
   ```bash
   cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."
   git fetch origin
   git worktree add ../werewolf-ui.worktrees/<topic> -b <type>/<topic> origin/main
   cd ../werewolf-ui.worktrees/<topic> && npm ci
   ```
   If your tool already put you in a worktree it manages (for example under `.claude/worktrees/`), stay there and rename the branch to `<type>/<topic>` before the first commit. Never copy untracked folders (`.claude/`, `node_modules/`, build output) from another checkout into yours; `npm ci` installs what you need.
   Do not touch other agents' worktrees.
3. Branch names are `<type>/<topic>` only. The type is `feat`, `fix`, `docs` or `chore` (the commit type of the main change). The topic is a few kebab-case words that say what changes: `feat/theme-generator`, `docs/color-rules`, `feat/button-loading-crossfade`. Never use a tool prefix, a random two-word name, a session id or a hash. `claude/relaxed-dirac-h4h3ng`, `claude/tabs-component-segmented-underline-463070`, `codex/05bd` and `feat/upbeat-ramanujan` are all wrong. If your tool created the branch, rename it with `git branch -m <type>/<topic>` before the first commit (Joey, 2026-11-02, restated 2026-11-14).
4. Commit messages: Conventional Commits with a scope where it helps, for example `feat(tokens): ...`, `docs(color): ...`, `chore(tokens): ...`.
5. Joey approves before every push (Joey, 2026-11-01: a push runs the pre-push hook and takes a long time). Work and commit locally, then show Joey the result (screenshots for UI) and wait. Push and open or update the PR only after he says it is final. This holds for follow-up commits on an open PR too.
   Open a draft PR. In the body say what changed, which tests ran with the pass count, what is still open, and "Do not merge before Chief of Staff review". Say if the PR is stacked on another branch.
6. Chief of Staff reviews. Joey merges. Agents do not merge their own PRs.
7. When the PR is merged (`gh pr view <number> --json state,mergedAt`), delete the worktree and the local branch in the same step. Do the same if the PR is closed with no further work. Do not leave merged worktrees or their branches on disk.
   ```bash
   cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."
   git worktree remove ../werewolf-ui.worktrees/<topic>
   git branch -D <type>/<topic>
   git worktree prune
   ```
   If the tool worktree is under `.claude/worktrees/` or `.codex/worktrees/`, pass that path to `git worktree remove` instead. Leave a worktree in place only while the PR is still open, or while it has uncommitted changes or commits that are not on `origin/main`.
8. CI does not run automatically on pull requests or pushes (only **Pro guard** does). Before merge, every PR description must paste local results: tests passed count (`npm test`), docs typecheck (`npm run typecheck -w @werewolf-ui/docs`) and build (`npm run build:cli`, plus `npm run build:tokens` when tokens change).
9. Install the pre-push hook once per clone or worktree: `git config core.hooksPath .githooks` (`npm ci` and `npm install` also set it through the `prepare` script). The hook first runs `node scripts/deslop-comments.mjs --diff origin/main --check` (fails on narrative comments in changed files; write why, not what; never `--strict`), then `npm run build:cli`, `npm test` and the docs typecheck before every push.
10. Never use `--no-verify` (or any other way to skip the hook). If the hook fails, fix the failure.
11. Record team decisions in `docs/DECISIONS.md` (append under a dated heading). Do not rewrite past entries.

## Status

Legend: **Shipped** = on `main`. **Pending** = decided or proposed but waiting on a person or PR. **Planned** = agreed scope, no code yet.

| Area | Status | Where |
| --- | --- | --- |
| Decision log | Shipped | [docs/DECISIONS.md](docs/DECISIONS.md), [#5](https://github.com/joeynguyen1412/werewolf-ui/pull/5) |
| Two-layer DTCG tokens (seed + alias), 75 color tokens per mode (57 + 12 status aliases + 6 on-status) | Shipped | `tokens/`, [#3](https://github.com/joeynguyen1412/werewolf-ui/pull/3) |
| Style Dictionary build: CSS, JSON, SwiftUI, Compose | Shipped | `packages/tokens/src/build.mjs`, [#3](https://github.com/joeynguyen1412/werewolf-ui/pull/3) |
| `radius-base` presets (sharp, default, round, pill) or px; `radius-inner` capped at 6px | Shipped (sharp, default, pill); `round`, new `pill` values and the cap pending review | `packages/tokens/src/radius.mjs`, [#3](https://github.com/joeynguyen1412/werewolf-ui/pull/3) |
| Theme generator (OKLCH, WCAG 2 + APCA, accent rule, gray-tint 0..1) | Shipped | `packages/tokens/src/theme.mjs`, [#2](https://github.com/joeynguyen1412/werewolf-ui/pull/2) |
| Chart palette order with CVD check | Shipped | `tokens/chart-palette.json`, [#2](https://github.com/joeynguyen1412/werewolf-ui/pull/2) |
| Chart series role aliases `color-chart-1..8` | Shipped in [#160](https://github.com/joeynguyen1412/werewolf-ui/pull/160) | `tokens/alias.json`, `packages/tokens/src/write.mjs`, `docs/DECISIONS.md` |
| Color foundations doc | Shipped | [docs/foundations/color.md](docs/foundations/color.md), [#4](https://github.com/joeynguyen1412/werewolf-ui/pull/4) |
| Vibe test harness | Shipped; round 1 ran 2026-10-04 (2 judges, no clear winner); round 2 2026-10-08 complete on GLM agent + a second-vendor judge (no variant beat noise, `class-current` kept); pairing-rules variant next | `packages/vibe-test/`, [#1](https://github.com/joeynguyen1412/werewolf-ui/pull/1) |
| Pro landing copy draft | Withdrawn: the stale `docs/landing/presale.md` draft ($149, not built yet) was removed. Live Pro copy lives on the Pro site. | [#6](https://github.com/joeynguyen1412/werewolf-ui/pull/6) |
| AGENTS.md, DESIGN.md | Shipped in #7; review closed (Joey, 2026-10-14) | [#7](https://github.com/joeynguyen1412/werewolf-ui/pull/7) |
| Default `seed.accent` | Shipped: `#111111`, exact in light with white text, inverted to `#f5f5f5` in dark with `#0a0a0a` text (#9, #11) | `tokens/seed.json` |
| Non-color values (sizes, type scale, shadows, motion) | Sizes, dark shadows and motion approved by Joey 2026-10-14; type scale, spacing, focus ring, material blur and light shadows approved 2026-10-15 (implementation pending review) | `packages/tokens/src/derive.mjs` |
| Unified size scale: `size-element-sm/md/lg/xl` (28, 32, 36, 44px on mouse; 28, 36, 44, 48px on touch), `density` removed from the seed, control components take `size` `sm`/`md`/`lg`/`xl` | Approved (Joey decided 2026-10-10; review closed 2026-10-14) | `packages/tokens/src/derive.mjs`, `tokens/alias.json`, DESIGN.md 9, [docs/DECISIONS.md](docs/DECISIONS.md) |
| Components library in the docs shell: a sidebar of collapsible groups with icons and every component, the index cards straight on the canvas, and a component page as a docs-style panel with Previous and Next (replaced the sideways row and the modal page card, Joey 2026-11-03), favorites in the user menu, borderless header | Pending review (Joey asked 2026-10-27, sidebar and page 2026-11-03) | `apps/docs/components/library/`, `apps/docs/lib/favorites.ts`, [docs/DECISIONS.md](docs/DECISIONS.md) |
| Pro demand target for the 30-day check | Pending (Joey) | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Team seats, update window, refund terms, Pro license terms, agent component list | Pending (Joey) for seats, update window, license terms and the agent list. Refund is 14 days after installation opens (Joey, 2026-11-10). Pro contents decided 2026-10-17. Solo list $99, a checkout code to $59 (40/99 off), team from $299, install open (Joey, 2026-11-10) | [docs/DECISIONS.md](docs/DECISIONS.md) |
| npm org `@werewolf-ui` reservation | Pending (Joey signs in to npm) | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Domain `werewolf-ui.dev` | Decided (Joey, 2026-10-17) | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Spacing, focus ring, motion (`duration-medium/slow`, `ease-enter/exit`, `scale-pressed`), blur tokens | Motion values approved by Joey 2026-10-14; spacing, focus ring and blur approved 2026-10-15 (implementation pending review) | `tokens/alias.json`, `packages/tokens/src/derive.mjs` |
| Loop duration `duration-loop` (the pulse of Skeleton and indeterminate Progress), loading states that never blank content, Image with a blurred placeholder | Approved (Joey, 2026-10-14) | `tokens/alias.json`, `registry/werewolf/ui/skeleton.tsx`, `image.tsx`, DESIGN.md 11 and 15 (rules 17, 18) |
| Opacity by role: `opacity-pending` 0.6, `opacity-disabled` 0.4, `opacity-subtle` 0.3, no free scale, never on text | Approved (Joey, 2026-10-14) | `tokens/alias.json`, `packages/tokens/src/derive.mjs`, DESIGN.md 7.3, skill rule 20 |
| Solid hover/pressed overlays, disabled and glass colors (12 more, 101 color tokens per mode with border-control, pink and text-on-<hue>) | Approved (Joey, 2026-10-14) | `packages/tokens/src/theme.mjs` |
| Gloss layers for the glossy Button variants (4 more, 105 color tokens per mode) and the `gloss-on-<solid>` utility | Approved (Joey, 2026-10-14) | `packages/tokens/src/theme.mjs`, `packages/tokens/src/tailwind.mjs` |
| Danger solid darkened for white text and icons; `info` status tokens from blue (8 more, 113 color tokens per mode) | Approved (Joey, 2026-10-14) | `packages/tokens/src/theme.mjs`, `tokens/alias.json` |
| Glass (material) levels: `blur-material-*`, `saturate-material-*`, 5 material colors (116 color tokens per mode), `material-*` utilities, the refraction check; replace the glass colors | Approved (Joey, 2026-10-14) | `packages/tokens/src/theme.mjs`, `packages/tokens/src/tailwind.mjs`, `registry/werewolf/lib/material.ts`, DESIGN.md 5.8, 7.2, 15 rule 20 |
| Glass closer to liquid glass: `material-clear` (alpha solved over Werewolf colors, primary text only), a real 1px border around every level (no inner highlight), saturation 1.6 / 1.8 / 2 / 2, `refractMaterial()` builds the displacement map | Asked by Joey 2026-10-26 (pending review) | `packages/tokens/src/theme.mjs`, `packages/tokens/src/tailwind.mjs`, `registry/werewolf/lib/material.ts`, `docs/specs/2026-10-26-material-clear.md` |
| Native touch token sizes | Joey decides 2026-10-13: sm 28, md 36, lg 44, xl 48, target 44, input text 16; E1 shipped in #134 | `packages/tokens/src/write.mjs`, DESIGN.md 9, decision log |
| Native overlay blend helper | Planned | not in build |
| Tailwind v4 output | Approved (Joey, 2026-10-14) | `packages/tokens/src/tailwind.mjs` |
| Display P3 output | Planned, after Pro has buyers (Joey, 2026-10-16); free core or Pro not decided | not in build |
| Portable CLI scaffold and offline catalog | A1 shipped in #117; published as `werewolf-ui@0.1.0-alpha.0` on 2026-10-13 | `packages/core/`, `packages/cli/` |
| Pure core theme generation and strict seed validation | A2 shipped in #118 | `packages/core/src/theme.mjs`, `packages/tokens/src/resolve.mjs` |
| Portable token writer | A3 shipped in #119; E1 rendered artifacts, staged CLI export and decided native touch sizing shipped in #134 | `packages/core/src/build-tokens.mjs`, `packages/tokens/src/write.mjs` |
| Consumer project/config detection and package-manager adapters | B1 shipped in [#120](https://github.com/joeynguyen1412/werewolf-ui/pull/120); B2 init shipped in [#121](https://github.com/joeynguyen1412/werewolf-ui/pull/121); B3 add shipped in [#123](https://github.com/joeynguyen1412/werewolf-ui/pull/123); B4 theme shipped in [#124](https://github.com/joeynguyen1412/werewolf-ui/pull/124) | `packages/cli/src/project.mjs`, `packages/cli/src/package-manager.mjs`, `packages/core/src/path-policy.mjs` |
| CLI `npx werewolf-ui`: `init`, `add`, `theme --accent`, `tokens build --platform web\|ios\|android`, `docs`, `lint [--fix]`, all with `--yes` and `--json` | B2 init and B3 add shipped in #121/#123; B4 theme and packed app acceptance shipped in [#124](https://github.com/joeynguyen1412/werewolf-ui/pull/124); C3 lint shipped in #129; D2 mcp launch shipped in #132; E1 tokens build and native touch sizing shipped in #134; E2 `docs [component]` and `<command> --help` shipped in #135; E3 release-candidate gate shipped in #136; published as `werewolf-ui@0.1.0-alpha.0` on 2026-10-13 through #139 and #140 | `packages/cli/`, [docs/cli.md](docs/cli.md) |
| Source-only lint | C1 extraction shipped in #126. C2 public core lint, token rules, generated utility validation and suggestions shipped in #128. C3 bounded file loading, CLI lint, safe fixes, reanalysis and rollback shipped in #129 | `packages/core/src/lint/` |
| MCP server, 7 tools: `list_components`, `search`, `get_component`, `get_skill_file`, `generate_theme`, `lint` and `check_page` (Joey added the sixth 2026-11-02, published in 0.1.0-beta.0; `get_skill_file` is the seventh, pending review) | D1 handlers, schemas, envelope and factory shipped in #131; D2 stdio/scoped reads/CLI launch shipped in #132; D3 packed equivalence and configured-client documentation shipped in #133 (CLI client verified, desktop registration untested) | `packages/mcp/` |
| `init` writes agent rules into the user's `AGENTS.md` and `.cursor/rules` | B2 shipped in [#121](https://github.com/joeynguyen1412/werewolf-ui/pull/121) | CLI |
| Component specs `components/<name>.spec.json` (props, variants, slots, states, token bindings, a11y role, examples) | Draft specs for every registry component; schema gains `compoundVariants`, `stateAttributes` and the checked states, approved (Joey, 2026-10-14) | `components/` |
| Motion in place: interrupted changes carry on, neighbours move with the change, marks cross-fade in one cell (CodeBlock copy, Input password toggle, MessageActions pin), feedback before the result | Pending review (Joey asked 2026-11-02) | DESIGN.md 11, `registry/werewolf/ui/`, [docs/DECISIONS.md](docs/DECISIONS.md) |
| Motion pass: `transition-control` (overlays fade), `animate-exit-*` exits, origin by side, sliding Tabs indicator, `TooltipGroup`, Toast swipe, compositor-only Progress | Pending review (Joey approved the list 2026-10-14) | `packages/tokens/src/tailwind.mjs`, `registry/werewolf/ui/`, DESIGN.md 11, [docs/DECISIONS.md](docs/DECISIONS.md) |
| Handwritten React components, published as the `@werewolf` registry (`components.json`) | On `main`: Button, Input, Select, Tabs, Card, Dialog, AlertDialog, Badge, Token, Avatar, Label, Field, Tooltip, Textarea, Checkbox, RadioGroup, Switch. Separator, Skeleton, Spinner, Progress, Popover, DropdownMenu, Sheet, Slider, Accordion, Toast, Breadcrumb, Pagination, Table, Tokenizer, Combobox, Metadata, ColorPicker, Image. Joey approved every registry component for the alpha on 2026-10-14 (specs stay draft). Next: the build order in `docs/component-backlog.md` | `registry/werewolf/` |
| Dependency counts per component (npm and registry, direct and total) in MCP, component pages, `/llms.txt` and component `.md`; ceiling of 8 npm packages and 9 registry items that only moves down | Counts shipped in [#199](https://github.com/joeynguyen1412/werewolf-ui/pull/199); ceiling decided by Joey 2026-10-19, pending review | `packages/core/src/dependency-count.mjs`, [docs/DECISIONS.md](docs/DECISIONS.md) |
| Basic components upgrade: raised form fields (light edge at rest, `border-control` on hover, focus halo), quieter Button secondary and ghost, gray Switch track, label-only hover on segmented Tabs, Input `leadingText`/`trailingText`, Textarea `showCount`, RadioGroup `variant="card"`, Required/Optional label notes, `ring-accent` | Approved by Joey 2026-10-20; implementation pending review | `registry/werewolf/ui/`, [docs/DECISIONS.md](docs/DECISIONS.md) |
| Inset app layout: `Sidebar inset` on the sunken canvas, page content in `SidebarInset` (one page-filled panel, `radius-page`, 32px padding, cards keep the surface fill), DESIGN.md 9.4 and rule 22 | Requested by Joey 2026-10-20; layer order decided 2026-11-04; pending review | `registry/werewolf/ui/sidebar.tsx`, [docs/specs/2026-10-20-inset-app-layout-design.md](docs/specs/2026-10-20-inset-app-layout-design.md) |
| Homepage redesign, shared header (search, account, one CTA), sidebar and site footer preferences, first-visit language by region; shared sign-in whenever the Pro zone is connected and the site footer card on the Pro aurora (2026-10-21) | Pending review | `apps/docs/components/home/`, `apps/docs/components/site-header.tsx`, `apps/docs/proxy.ts`, [docs/specs/2026-10-21-homepage-redesign-design.md](docs/specs/2026-10-21-homepage-redesign-design.md) |
| Homepage "Specimen" direction: measured hero Button, side by side compare with notes, Pro frame without the zone, Zalando Sans Expanded display titles; audit pass (inset hero panel, no section rules or eyebrows, setup section, guides off the page) | Decided by Joey 2026-10-22, shipped in [#217](https://github.com/joeynguyen1412/werewolf-ui/pull/217); audit pass requested 2026-10-23, pending review | `apps/docs/components/home/`, [docs/specs/2026-10-22-homepage-specimen-design.md](docs/specs/2026-10-22-homepage-specimen-design.md) |
| Homepage scroll scene: centered hero with the H1 phrase in a selection box, six dashboard blocks that fan out, fly into a bento beside the setup prompt, grow into one dashboard and shrink into the comparison (now a dashboard, with `public/demo/dashboard-before.html`); four "What's in the box" cells; smooth scrolling with `lenis` on the homepage only | Asked by Joey 2026-10-30, pending review | `apps/docs/components/home/home-scene.tsx`, `apps/docs/components/home/dashboard/`, [docs/DECISIONS.md](docs/DECISIONS.md) |
| Docs (Next.js) from specs | `/components/<name>` interactive docs, `/tokens` | `apps/docs/` |
| `/llms.txt`, a `.md` per page (`/docs/installation.md`, `/vi/...`) and a Copy page button | Approved (Joey, 2026-10-14) | `apps/docs/lib/docs/`, `apps/docs/app/llms.txt/` |
| Registry item that installs the tokens into a consumer app | Planned (with `npx werewolf-ui init`) | |
| Native component codegen (SwiftUI, Compose) from specs | Shipped (#328 to #381): Alert, Badge, Button, Card, EmptyState, Input, Kbd, Label, Separator, Skeleton, Spinner, Switch and Token; `init --platform` (#358) and `add --platform` (#359) | `components/binding-properties.json`, `packages/core/src/native/` |

## Where to read next

- [DESIGN.md](DESIGN.md): principles, the full token catalogue, color generation and contrast rules, naming, accessibility, open design questions.
- [docs/DECISIONS.md](docs/DECISIONS.md): dated decisions and open items. If DESIGN.md or this file disagrees with it, raise the conflict in your PR instead of picking one silently.
- [docs/foundations/color.md](docs/foundations/color.md): color rules written for users of the system.
- [packages/tokens/README.md](packages/tokens/README.md): token pipeline details.
