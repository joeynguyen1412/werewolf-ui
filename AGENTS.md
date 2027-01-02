# AGENTS.md

Operational guide for AI coding agents (Cursor, Claude Code, Codex and others) working on this repo. Read this file first, then [DESIGN.md](DESIGN.md) for design rules. The dated decision log is `docs/DECISIONS.md` in the private `joeynguyen1412/werewolf-pro` repository, not in this one (Joey, 2026-12-16): read it there when your session can reach that repository.

Owner: Joey (product designer). Docs language: English.

Shipped, pending and planned state lives in [docs/STATUS.md](docs/STATUS.md). If the repo has moved on, trust the repo over these files and fix them in the same PR.

## What Werewolf is

- A commercial design system for anyone in tech who builds UI with AI coding agents: designers, design engineers and engineers.
- npm package name: `werewolf-ui`. The plain name `werewolf` and the scope `@werewolf` are taken on npm.
- Registry namespace: `@werewolf`, live and declared in `components.json` (`https://www.werewolf-ui.dev/r/{name}.json`; independent of npm).
- Handwritten React components for the web. SwiftUI and Compose get tokens, the theme runtime and components generated from specs (Joey, 2026-11-08): Alert, Badge, Button, Card, DataTrend, EmptyState, Input, Kbd, Label, Separator, Sheet (bottom edge), Skeleton, Spinner, Switch, Timeline (vertical events with a marker and a connector, 2026-11-19, pending review) and Token, Select (a trigger that opens a bottom Sheet of List rows, 2026-11-19, pending review), Slider (a single-thumb horizontal control with a value bubble and a throttled step haptic, 2026-11-22, pending review), Table (a record list, never a column grid: a scrolling List of cards with `pending`, an empty slot and a selection bar pinned above the bottom inset, 2026-11-24, pending review), AvatarStack (overlapping Avatars and a +N circle, optional press, 2026-11-19, pending review), plus AlertDialog and Dialog on the `dialog` layer (2026-11-16, pending review), installed with `init --platform` and `add --platform`.
- Source of truth: neutral JSON (DTCG tokens now, component specs later).
- Dark is the default mode of this repository and the docs site. User projects choose their own: init installs both modes, a new app starts light, and an existing app keeps the mode it shows today (`colorMode` in `werewolf.json`; Joey, 2026-11-03).
- Business: free core (tokens, CLI, MCP server). Primitives are free under MIT; screens and large agent components are Pro (Joey, 2026-10-17). The site calls Pro "Templates", and its screens are grouped into Apps. One license costs $29 once through Polar and is for one developer (Joey, 2026-12-27); no subscription, install is open, full refund within 14 days after installation opens (Joey, 2026-11-10; history in the decision log). Joey changes prices in Polar; on the public docs site only Terms section 7 states the price.
- Domain: `werewolf-ui.dev` (Joey, 2026-10-17).
- License: MIT since `werewolf-ui@0.1.0-alpha.1` ([#171](https://github.com/joeynguyen1412/werewolf-ui/pull/171)), see [LICENSE](LICENSE); earlier versions were `UNLICENSED`. Everything in this repository is MIT, so never put Pro code here. The Pro guard (`packages/cli/scripts/pro-guard.mjs`, workflow **Pro guard**) fails on any path segment `pro`, `pro-*` or `werewolf-pro*`, the `LicenseRef-Werewolf-Pro` identifier, the `@werewolf-pro/` namespace (placeholder) or a registry item with `meta.pro` or a non-MIT `license`; its test packs the npm tarball and scans it too. Markdown under `docs/` and at the root may describe Pro. Pro screens, blocks and effects live in the private werewolf-pro repository under their own license.

## Repo map

| Path | What is there |
| --- | --- |
| `tokens/seed.json` | User choices: `accent`, `gray-tint`, `radius-base` (`density` was removed on 2026-10-10; the build throws if a seed still sets it) |
| `tokens/alias.json` | Public role tokens (including chart series order `color.chart.1` through `color.chart.8`). Every value is a reference, never a raw value |
| `tokens/fixtures/seed.violet.json` | Test seed: `#7c5cff`, gray-tint 0.25, radius 8px |
| `packages/tokens/src/theme.mjs` | Theme generator: OKLCH color math, WCAG 2 and APCA checks, chart CVD analysis |
| `packages/tokens/src/derive.mjs` | Seed to internal `_derived` tokens (colors from `theme.mjs`, radius, size, type, motion, shadow) |
| `packages/tokens/src/build.mjs` | Style Dictionary build to CSS, JSON, SwiftUI, Compose, Tailwind |
| `packages/tokens/src/write.mjs` | Writer using supplied seed, alias and chart data, with selected platforms |
| `packages/tokens/src/tailwind.mjs` | Tailwind v4 output: `@theme` utilities that point at the token variables |
| `packages/font/` | Werewolf Dot, the dot-matrix display face: glyph bitmaps in `src/werewolf-dot.json`, a fontTools build (`scripts/build.py`, Python) to variable fonts in `fonts/`, committed: a TTF (`wght`, `ROND`, and `GRID` through COLRv1) and the web font without color tables (Safari on iOS 27 draws COLRv1 glyphs as solid boxes); the test checks the fonts match the source |
| `packages/vibe-test/` | Token and class naming vibe test harness (agents, blind judges, linter numbers, Tailwind class mode) |
| `axis/` | AXIS benchmark kit (`@netlify/axis`): three coding agents build four screens under three configs. Own `package.json`, not a workspace and not published. See `axis/README.md` |
| `docs/cli.md` | CLI reference: commands, options, exit codes, every `WW_*` diagnostic code, compatibility, limitations (a CLI test fails if a code is missing) |
| `docs/release.md`, `packages/cli/consumers/` | Packed consumer/browser gate, CI matrix and publication handoff |
| `.github/workflows/publish.yml`, `packages/cli/scripts/release-candidate.mjs` | Manual staged npm publication: reruns the gate and consumer layouts, verifies the tarball, waits for Joey's two-factor approval |
| `.github/workflows/snapshot.yml`, `packages/cli/scripts/snapshot.mjs` | Automated development snapshots on `main`: builds and packs an immutable `<version>-dev.<sha>.tgz` tarball plus `latest.json` onto the `cli-snapshots` GitHub prerelease, without touching npm |
| `.github/workflows/ci.yml`, `.github/workflows/consumers.yml`, `.github/workflows/native.yml` | Automated CI (`deslop`, `npm test` on Node 20 and 24, docs typecheck/build, tokens), path-filtered consumer layouts, and native compiles plus snapshot verification; see Commands for triggers |
| `.github/workflows/interaction-checks.yml`, `.claude/skills/verify/playground/` | Interaction checks: the shared scenario lists and the layer and page checks in Chromium, for React, Vue, Svelte and, in part, Angular, when related files change. How to add one: `.claude/skills/verify/interaction-scenarios.md` |
| `apps/docs/wrangler.jsonc`, `apps/docs/open-next.config.ts`, `apps/docs/scripts/deploy.mjs`, `docs/cloudflare-hosting.md` | Cloudflare Workers hosting for the docs site (OpenNext adapter). `npm run deploy -w @werewolf-ui/docs` builds, deploys, then calls the Pro deploy hook (`PRO_DEPLOY_HOOK_URL`). Runbook and cutover steps in the doc |
| `docs/component-backlog.md` | Build order for new components, props with priorities (P1, P2, P3), gaps in shipped components, shared prop names |
| `packages/core/` | Private catalog workspace, shared registry builder and versioned package data |
| `packages/cli/` | CLI `werewolf-ui` |
| `packages/mcp/` | Private MCP handlers, schemas and server factory |
| `skills/werewolf-design/` | Design skill shipped to users (DESIGN.md 15): `SKILL.md` routes the task, `references/` holds the rules. `evals/` stays in this repository |
| `packages/cli/src/render-check.mjs`, `apps/docs/scripts/render-check.mjs`, `docs/proposals/render-check.md` | Render check: desktop and phone screenshots in both themes, with findings static lint can't see. Behind `npx werewolf-ui check <url...>`, the MCP `check_page` tool and `npm run check:render -w @werewolf-ui/docs`. Browser not bundled (`playwright-core` or `CHROME_PATH`) |
| `.github/workflows/render-check.yml`, `apps/docs/scripts/nightly-render-*` | The same check every night on every page of the docs site. Result and pictures: the `render-check` branch, one commit replaced each night. Rules and how to leave out an intended finding: `docs/proposals/render-check.md` |
| `.claude/skills/verify/` | How to see a change working in the real product, by what changed: a browser playground for the React, Vue and Svelte components, a new app for the Angular ones, the docs site, the CLI and MCP server in a fresh app, native. Claude Code runs it as `/verify`; other agents read `SKILL.md` |
| `components/spec.schema.json` | JSON Schema for component specs |
| `components/screen-recipe.schema.json` | JSON Schema for screen recipes: shell, layout, intents, regions, fill points, states, data (Pro screens use it from `werewolf-pro`) |
| `components/registry-index.schema.json` | JSON Schema for a remote registry index (screens, effects, motion pieces). MCP reads it through `packages/mcp/src/remote-index.mjs`; the docs site serves `/.well-known/werewolf-registry.json` |
| `components/<name>.spec.json` | Component specs: props, anatomy, states, token bindings, a11y, examples |
| `components/binding-properties.json`, `packages/core/scripts/audit-specs.mjs`, `packages/core/src/native/expr.mjs` | Closed binding roles, a spec audit, and token arithmetic for native codegen |
| `registry.json`, `registry/werewolf/` | Registry source: `lib/utils.ts` (`cn`), `ui/<name>.tsx` |
| `registry/werewolf/ui/<name>.tsx`, `registry/werewolf/lib/`, `components/<name>.spec.json` | One component and one draft spec per registry component, with EN and VI docs and tests. Per-component details: [docs/STATUS.md](docs/STATUS.md) |
| `registry/werewolf/vue/ui/<name>/`, `packages/vue/` | Vue components: one folder per component with an `index.ts` (parts, class recipes, prop types) and one `.vue` file per part. Props keep the React names, node props are slots, state is `v-model:<prop>`. `packages/vue` type checks them and tests each against its React component (same `data-slot` parts, classes, ARIA and text); conventions in `packages/vue/README.md` |
| `registry/werewolf/svelte/ui/<name>/`, `packages/svelte/` | Svelte 5 components (runes): one folder per component with an `index.ts` (parts, class recipes, prop types) and one `.svelte` file per part. Props keep the React names, node props are snippets, state is a bindable prop (`bind:checked`) next to the React callback. `packages/svelte` type checks them with `svelte-check` and tests each against its React component (same `data-slot` parts, classes, ARIA and text); conventions in `packages/svelte/README.md` |
| `registry/werewolf/angular/ui/<name>.ts`, `packages/angular/` | Angular 21 and 22 components (standalone, signals): one file per component. A part around your content is an attribute (`<button wwButton>`), a component with its own insides an element (`<ww-switch />`), node props are templates, state is a two-way binding (`[(checked)]`). `packages/angular` compiles them with strict templates and tests each against its React component (same `data-slot` parts, classes, ARIA and text); conventions, and why they are built on their own overlay code, in `packages/angular/README.md` |
| `apps/docs/` | Next.js docs (`/components/<name>`, `/tokens`), serves the registry at `/r/<name>.json`, registry and spec tests |
| `apps/docs/app/[lang]/(library)/components/component-doc.tsx`, `apps/docs/lib/frameworks.ts`, `apps/docs/lib/native-page.ts`, `apps/docs/lib/native-nav.ts` | Component pages: every demo is a Preview tab that renders React and a Code tab with a framework switch (React, then SwiftUI and Compose for native components; a new web framework is one entry in `lib/frameworks.ts` plus its code). The framework picked in any Code tab drives every cell, Install and Accessibility, and is kept for the next page. Platform support table, native examples |
| `apps/docs/lib/docs/` | Written docs pages as data (EN and VI). `release.ts` holds the published CLI version and its packed catalog; update it in the PR that publishes a new version |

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

npm run verify                           # CLI build, all tests, docs typecheck; opens nothing, see .claude/skills/verify/ for that
npm run dev                              # docs at http://localhost:3100 (builds tokens, registry and theme variants first)
```

**CI** (comment hygiene via `deslop-comments.mjs`, CLI build, `npm test` on Node 20 and 24, docs typecheck and build, token build), **Pro guard**, **Native fixtures** and **Gitleaks** run automatically on every pull request and push to `main`. **Native** (iOS `swiftc` and `xcodebuild test` snapshots on `macos-latest`, Android `compileDebugKotlin` and `verifyPaparazziDebug` snapshots on `ubuntu-latest`) runs automatically when native codegen, specs, tokens or fixtures change, and from Publish or by hand. **Interaction checks** (`interaction-checks.yml`) runs the scenario lists and the layer and page checks in Chromium for React, Vue, Svelte and, in part, Angular when the components, the checks, the tokens or the lockfile change, and by hand. **Consumers** runs one Ubuntu/Node 24/npm (`next,vite`) smoke check on pull requests and all seven layouts (Linux and Windows, Node 20 and 24, npm, pnpm, yarn, bun) on `main`, Publish and manual runs (every layout installs the native files, only Ubuntu/Node 24/npm compiles them) when CLI, core, MCP, tokens, registry or skills change. **CLI Snapshot** (`snapshot.yml`) runs automatically on `main` when CLI, core, MCP, tokens, components, registry or skills change: it stamps `<version>-dev.<short-sha>` in the runner, runs `npm run build:cli`, `pro-guard.mjs` and `npm pack`, and uploads an immutable `.tgz` plus `latest.json` to the `cli-snapshots` GitHub prerelease (never npm). Downstream consumers (`werewolf-pro` via `npm run sync:cli`) pull from `cli-snapshots` for day-to-day work instead of running **Publish** on every change; reserve **Publish** for public npm releases to external users. A merge to `main` deploys the docs site through Cloudflare Workers Builds, not GitHub Actions; other branches build a preview only if the Previews Base tab is set up (`docs/cloudflare-hosting.md`).

Build output goes to `dist/tokens/` (git-ignored, never commit it): CSS (`web/werewolf.css`, `dark.css`, `light.css`, `tailwind.css`), JSON, SwiftUI and Compose. The file list is in [packages/tokens/README.md](packages/tokens/README.md).

Vibe test commands are in [packages/vibe-test/README.md](packages/vibe-test/README.md). `packages/vibe-test/runs/` is git-ignored.

## Hard rules

### Product name and commands
- Always write `npx werewolf-ui ...` in docs, code, prompts and error messages.
- Never write `npx wolf`. An unrelated npm package named `wolf` exists, and `npx wolf` would run it.
- `wolf` is only a binary alias after a global install (`npm i -g werewolf-ui`). Do not use it in instructions a user copies.
- Some files on `main` (`tokens/seed.json`, `packages/tokens/README.md`) say `wolf theme` or `wolf lint` as shorthand. In anything a user runs, write `npx werewolf-ui theme` and `npx werewolf-ui lint`.

### Tokens
- Two DTCG layers only: `tokens/seed.json` and `tokens/alias.json`. Do not add a third public layer.
- No public numeric ramps. Never add `accent-1..12`, `gray-100..900` or similar.
- Every value in `alias.json` is a reference like `{_derived.neutral.page}`. A test enforces this.
- `_derived` is internal. It must never appear in any output (a test checks this).
- Only the theme command (shipped in #124) changes an existing consumer `seed.json`; init creates it only if absent. Changing the default seed is a decision for Joey, not a refactor.
- Adding, renaming or removing a public token is a design decision. Update `alias.json` and [DESIGN.md](DESIGN.md) in the same PR, record the decision in the decision log in werewolf-pro, and say so in the PR body.

### Naming
- Property first: `color-text-secondary`, `color-background-raised`, `radius-element`, `font-size-md`.
- Hue after property: `color-text-green`, never `color-green-text`.
- Plain status words: `danger`, `success`, `warning`, `info`. Their soft fill, text and border are aliases of red, green, yellow, blue. `color-success` and `color-warning` alias their hue; `color-danger` and `color-info` are their hue darkened just enough for white text (DESIGN.md 5.3).
- `*-on-*` tokens carry a property: `color-text-on-accent`, `color-icon-on-accent`, never `color-on-accent`.
- Property words are never abbreviated: `font-size-*`, `font-weight-*`, `font-family-*` (not `fs`, `fw`, `ff`). Short forms exist only for scale steps: `xs`, `sm`, `md`, `lg`, `xl` and `shadow-med`.
- Elevation names, not context names: `shadow-low/med/high`, never `shadow-card` or `shadow-dialog`. `shadow-inset` is the recessed rail of a tactile control, not an elevation. Exception (Joey, 2026-12-05, pending review): `shadow-panel`, `shadow-seat`, `shadow-picked` and `shadow-glow-accent` are the shadow half of the `surface-panel`, `surface-seat`, `surface-picked` and `glow-accent` utilities, named for the surface they finish. Use the utilities: `surface-seat` for a lifted key or segment, `surface-picked` for the picked row of a panel (Joey, 2026-12-22, pending review).
- See the naming section in [DESIGN.md](DESIGN.md) for the full list and the reasons.

### Colors and styling in code
- Never hardcode a color (hex, `rgb()`, `hsl()`, `oklch()`, named colors) in components, docs examples or generated code. Use alias tokens, for example `var(--color-text-primary)`.
- Never invent a token name. Only names in `alias.json` (as built into `dist/tokens/json/werewolf.resolver.json` and `*.tokens.json`) exist.
- If no token fits, stop and raise it. Missing tokens make agents hardcode, so a gap is a bug to report, not a reason to inline a value.
- Text on a `color-<hue>` solid only with `color-text-on-<hue>` (solid Avatar fallback). Never icons on hue solids. Badges, banners, tags and soft initial avatars use `color-background-<hue>` with `color-text-<hue>`.
- BottomNav count exception (Joey, 2026-10-16; pending review): notification counters use solid `color-danger`, `color-text-on-danger` and `radius-full`. Standalone Badge variants keep soft fills.
- The only exception: `color-danger`, `color-success`, `color-warning` and `color-info` take text and icons with their own `color-text-on-<status>` and `color-icon-on-<status>` (for example a solid Delete button). Never pair an on-status token with another fill.
- On `color-accent`, text and icons use only `color-text-on-accent` and `color-icon-on-accent`. This covers every accent fill, not just buttons: logo marks, brand tiles, project icons, selected chips, unread counts. Never `color-text-primary` or `color-text-accent` there; with the default seed, dark accent equals text-primary, so that text is invisible (1.00:1). `color-accent-muted` is not a solid; use `color-text-on-muted` on it.
- Hover and pressed are overlays layered on the normal fill. Do not make new hover colors. On `color-accent`, `color-danger`, `color-success`, `color-warning` and `color-info` use that solid's own `color-overlay-hover-on-<solid>` / `color-overlay-pressed-on-<solid>`; `color-overlay-hover` / `-pressed` are for neutral fills. One exception, BottomNav (Joey, 2026-11-30; pending review): no hover overlay; hover recolors the label and icon of an item that is not selected, on a fine pointer, and press only scales. The selected pill is a frosted `overlay-pressed` layer (v2, 2026-12-04) (DESIGN.md 5.6).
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
- A color class is the utility plus the token name without `color-`: `bg-background-surface`, `bg-accent`, `text-text-on-accent`, `text-icon-primary`, `border-border`, `outline-focus-ring`. Each utility only knows the tokens made for its property, so `bg-text-primary` does not exist. The one exception is `ring-accent`, the 2px edge of a picked swatch (ColorPicker).
- Solid and soft fills differ by name: `bg-red` is the solid (text only with `text-text-on-red`), `bg-background-red` the soft fill for badges.
- Scales: `rounded-element`, `shadow-med`, `font-medium`, `text-sm` (from `font-size-sm`), `text-heading-1` (size, leading and weight in one), `h-element-md` (12 element size classes: `h-`, `w-` and `size-element-sm/md/lg/xl`), `duration-medium`, `ease-enter`, `backdrop-blur-lg`, `scale-pressed`, `opacity-pending`, `z-overlay`. Plain `border` is `border-width`.
- Tailwind's own palette, radius, shadow, font weight and type scales are cleared: `bg-red-500`, `text-white`, `rounded-lg`, `font-bold` produce no CSS.
- Glass: `material-thin` (bars), `material-thick` (sheets, popovers, dialogs, menus), `material-refract` (fixed-size elements only), `material-clear` (see-through showcase glass over Werewolf colors, primary text only, never over photos), `material-chrome` (liquid glass for floating controls: BottomNav by default, Button and Card `variant="glass"`; contrast holds only over the system's own surfaces, so BottomNav takes `material="thin"` over photos, video or user content). Every level turns solid under `prefers-reduced-transparency: reduce` and `prefers-contrast: more`. One class draws fill, blur, saturation, the border and the solid fallbacks; the material colors have no `bg-*` class. Refraction only after `enableMaterialRefraction()` and `refractMaterial(element)` (`registry/werewolf/lib/material.ts`). Rules: DESIGN.md 7.2 and 15 rule 20.
- Gloss: `gloss-on-accent` and `gloss-on-danger` draw the sheen and inner edges of the glossy Button variants, with `shadow-med`. Only Button uses them; don't add gloss to other components or use `color-overlay-highlight-*` / `-shade-*` as fills.
- Bevel: `bevel-raised` is paused (Joey, 2026-11-16, pending review): no component uses it, so don't add it to one. The utility and its two tokens stay in the build so nothing else moves. Knobs and thumbs are `bg-background-raised shadow-low`; selected segments and neutral keys are `surface-seat`.
- Rail: `shadow-inset` with `bg-background-track` (translucent) is the recessed channel of Switch, segmented Tabs, Slider and Progress (v2, 2026-12-04). Never on a card, a field or a floating layer. The active part of a rail uses `surface-heat-track` (Switch on, Slider range, Progress fill). One exception: Slider `variant="inline"` prints its label inside the fill, so its fill is `surface-seat` in a segmented Tabs list (DESIGN.md rule 32).
- Hover and pressed: `hover:overlay-hover active:overlay-pressed` on neutral fills, `hover:overlay-hover-on-accent active:overlay-pressed-on-accent` (and `-on-danger`, ...) on solids. There is no `bg-overlay-hover`. Pair them with `transition-control` on the same element: an overlay is a gradient layer, and only `transition-control` fades it in and out.
- Focus: `focus-visible:focus-ring` (width, offset, color and style in one class). Don't build it from `outline-*` classes, and don't use `transition-colors` or `transition-all` on focusable elements (it fades the ring in from the text color; lint reports `WW_TRANSITION`).
- Press feedback: `motion-safe:active:scale-pressed`, with `scale` in the transition property (`transition-control` includes it).
- Motion: a component that changes visible state is not done without motion. Interactive elements use `transition-control duration-fast ease-standard` (colors, shadow, press scale and overlays, never the focus ring); only a part that latches (Switch thumb, RadioGroup dot) uses `duration-tactile ease-tactile`, and only a part that slides (Tabs indicator, BottomNav pill, Progress fill) uses `duration-seat ease-seat`; elements with no overlay may list their color properties. Things that arrive (dialogs, sheets, popovers, menus, tooltips, expanding rows, toasts) animate in with `duration-medium` (dialogs and sheets `duration-slow`, tooltips `duration-fast`) and `ease-enter` on the Sheet pattern (`transition-[translate,opacity] ... starting:opacity-0`, slides behind `motion-safe:starting:`). They leave with `data-[state=closed]:animate-exit-fade|scale|slide-<edge>|collapse` (keyframes with `ease-exit`, one step faster, a fade under reduced motion): a layer that unmounts on close stays only while an animation runs. Anchored layers grow from their trigger's side (`data-[side=bottom]:origin-top` and the three others). Nothing animates on a keyboard action repeated many times a day (CommandDialog opens at once); tooltips that sit together go in a `TooltipGroup`. Static containers (Card, Separator, Badge, Kbd, EmptyState, Metadata, Field) are exempt; components whose interactive children are other components (Pagination, ToggleGroup, TableSelection) inherit their motion. DESIGN.md 11 and 15 rule 21.
- Loading: never blank content while the next content loads. Keep it on screen with `pending` (TabsContent, Table, dims to `opacity-pending`) inside a transition; a Skeleton only for a first load, after about 150ms and for at least 300ms (`useSkeletonDelay`), wrapped in `SkeletonGroup`, shaped like the content. Images use `Image` with `ratio` and an inline blurred `placeholderSrc`. The pulse is `motion-safe:animate-pulse` on `duration-loop`; never write a raw animation duration. DESIGN.md 15, rules 17 and 18.
- Opacity: only the three role tokens, `opacity-pending` (content kept while the next loads), `opacity-disabled` (non-text content in a disabled control, such as a swatch or image), `opacity-subtle` (decorative imagery). Plus `opacity-0` / `opacity-100` as the ends of a fade. No other step (`opacity-60`), no arbitrary value, no color alpha (`text-text-primary/60`, `bg-accent/50`). Never make text lighter with opacity; secondary text uses `text-text-secondary` or `text-text-tertiary`. `apps/docs/test/registry-classes.test.ts` fails otherwise. DESIGN.md 7.3, skill rule 20.
- No `dark:` variants. Tokens switch with `data-theme`; `:root` follows the app's `colorMode` (dark in this repository).
- Spacing: `p-md`, `px-lg`, `gap-sm`, `m-xl`, `space-y-xs`, `top-md` (tokens `spacing-2xs` to `spacing-5xl`). They do not feed widths (`max-w-md` is still a container width); panel widths use `w-panel-sidebar`, `max-w-panel-sm` (tokens `size-panel-*`), other sizes the numeric scale (`size-4` is 16px). Safe area: add `--spacing-safe-<edge>` to the padding of the screen edge a component touches, `pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]`, the only arbitrary padding allowed. Stacking: `z-base`, `z-sticky`, `z-overlay`, `z-popover`, `z-toast`, `z-tooltip`. A numeric or arbitrary z-index fails the registry test and lint reports `WW_Z_INDEX`. `z-(--z-index-toast)` stays valid. `after:-z-1` under a label stays allowed. Numeric and arbitrary padding, margin, gap and space classes (`p-4`, `px-2`, `gap-1.5`, `-mt-2`, `p-[13px]`) are not allowed in components (zero is fine: `p-0`, `pt-0`): Tailwind still generates them, but `apps/docs/test/registry-classes.test.ts` fails on any in `registry/`.
- Merge classes with `cn` from `@/registry/werewolf/lib/utils` (package `cn`, pinned to `0.4.0`, see the decision log). A new token that adds a class must be added there too; `apps/docs/test/utils.test.ts` fails until it is.
- Touch and icons in components: inputs use `text-input`; a control shorter than 44px on touch extends its hit area with `before:absolute before:min-h-(--size-target-min) before:min-w-(--size-target-min)` (see Button); icons are Tabler with `size`, 16px in sm, md and lg, 20px in xl.
- Every registry component has a spec. `apps/docs/test/button.test.tsx` checks that each token binding in the spec appears as a class in the component; copy that pattern for new components.

### Contrast and tests
- The contrast rules in [DESIGN.md](DESIGN.md) are enforced by `theme.mjs` (it throws on any failed check) and by `packages/tokens/test/`. Keep `npm test` green.
- Never lower a threshold, delete a check or loosen a test to make a change pass. Change the color math instead, or raise the conflict in the PR.
- If you change color math, run `npm test` and paste the pass count in the PR body.

### Sources, licenses and brand
- Never copy code, docs, text, logos, fonts, icons or screenshots from any other design system, product or company. Learn from structure only.
- Never name other design systems, libraries or products as a source or reference in code, docs, specs, tests or commit messages. Describe the behavior instead. Package names may appear only in imports and dependencies. `apps/docs/test/no-references.test.ts` enforces this.
  - Exception (repository owner, 2026-11-14; pending review): the References docs page, `apps/docs/lib/docs/references.ts`, and its test name what the repo builds on, each with its repository link and license. The test exempts exactly those two files. Add a row there only for something the repo imports, copies data from or follows; keep rows factual and never claim an API copy. The page intro may say the projects were referenced, learned from or took inspiration from (owner wording, 2026-11-14).
  - Exception: a prop whose type comes from a package may name it where the type is the API, as the `locale` descriptions do ("A date-fns Locale object").
- APCA: use `colorjs.io` (MIT). Do not add `apca-w3` (license is web/WCAG use only, AGPL otherwise).
- Fonts: Geist (UI) and JetBrains Mono (code, technical text), both SIL OFL 1.1. Commercial use and bundling are allowed; ship the OFL text with any bundled font files and never sell the fonts on their own. Do not substitute or add other fonts. One exception (Joey, 2026-10-22, face replaced 2026-12-05; pending review): the docs site display titles (homepage titles and the H1 of every page) use Werewolf Dot, the repository's own dot-matrix face (MIT, `packages/font/`), through the docs site class `font-display`. It is not a token and never appears in `registry/`, docs page bodies or generated output. Keep its letter spacing at 0 and its glyphs on whole grid columns (`packages/font/README.md`).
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

## Working principles

- **Fix the root cause.** Reproduce the bug before you change code. Don't silence it with a guard. Then search for the same pattern and fix every instance, or list the ones you leave in the PR body.
- **Turn a repeated lesson into a check.** When the same mistake or correction comes up a second time, add a test, a lint rule or a script. Add a sentence to this file only when the rule needs judgment.
- **Remove before you add.** Delete dead code and needless complexity in the part you are changing before you build on it. Larger cleanups get their own PR.
- **Don't keep two internal APIs.** When a new one replaces an old one, move every caller and delete the old one in the same PR. This does not cover what users depend on (CLI, MCP server, registry, tokens, component props): changing those needs Joey's approval first.
- **Check the artifact, not the report.** Verify work from a subagent or another session by its diff, files and running behavior, never by its summary.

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
5. What you may push on your own depends on what the change touches (Joey, 2026-12-23; replaces "Joey approves before every push"). Sort every push, follow-up commits on an open PR included:
   - **Push without asking:** docs, tests and small bug fixes. Commit, run the checks for what you changed, push, and open or update a draft PR.
     - Docs: written pages, guides, READMEs, `docs/` and code comments. Not docs: the layout or look of the docs site, a design rule in DESIGN.md, or anything the next two groups name.
     - Tests: adding or correcting them. Loosening or deleting a check is never in this group (see Contrast and tests).
     - A small bug fix makes one behavior match what the spec, docs or types already say, with a test that fails without it. It adds no prop, option or feature, and touches nothing in the next two groups.
   - **Joey approves first:**
     - UI: anything that changes how a component, the docs site or generated native code looks, moves or is laid out, a visual bug included. If a screenshot or a snapshot baseline would change, it is UI.
     - Public tokens: adding, renaming or removing one, or changing its value or the default seed.
     - Prices: any amount, discount or plan, wherever it is written.
   - **Ask first, as before:** everything in neither list, such as CI workflows, dependencies, releases, refactors, new features, the public surface of the CLI, MCP server, registry or shipped design skill, and these approval rules.
   - A mixed change follows its strictest part. Split it if the rest can ship alone. If you can't tell which group a change is in, ask.

   To ask, work and commit locally, show Joey the result (screenshots for UI) and wait. Push and open or update the PR only after he says it is final.

   PRs open as drafts. In the body say what changed, which tests ran with the pass count, and what is still open. Say if the PR is stacked on another branch.
6. Joey merges. An agent merges a PR only when Joey tells it to merge that PR, and that word covers no other PR (Joey, 2026-12-23).
7. When the PR is merged (`gh pr view <number> --json state,mergedAt`), delete the worktree and the local branch in the same step. Do the same if the PR is closed with no further work. Do not leave merged worktrees or their branches on disk.
   ```bash
   cd "$(git rev-parse --path-format=absolute --git-common-dir)/.."
   git worktree remove ../werewolf-ui.worktrees/<topic>
   git branch -D <type>/<topic>
   git worktree prune
   ```
   If the tool worktree is under `.claude/worktrees/` or `.codex/worktrees/`, pass that path to `git worktree remove` instead. Leave a worktree in place only while the PR is still open, or while it has uncommitted changes or commits that are not on `origin/main`.
8. **CI**, **Pro guard**, **Native fixtures** and **Gitleaks** run automatically on every pull request and push to `main`. **Native**, **Consumers** and **Interaction checks** also run automatically on pull requests and `main` when their relevant paths change (and can still be triggered by hand from Actions). Wait for all required checks to go green before merge.
9. All checks formerly in `.githooks/pre-push` now run in `.github/workflows/ci.yml` (`deslop-comments.mjs --check`, `npm run build:cli`, `npm test`, docs typecheck and build, and token build). To run them locally before pushing, use `npm run check:comments` (never `--strict`; write why, not what) and `npm run verify`.
   Sitemap lastmod: when a branch changes a file that a docs page is dated from (a `components/*.spec.json`, its `apps/docs/lib/dictionaries/vi-copy/specs/*.json`, a page module in `apps/docs/lib/docs/`, a blog post, a legal page or `skills/werewolf-design/SKILL.md`; the full list is `sourcesFor` in `apps/docs/lib/sitemap-lastmod.ts`), run `npm run sitemap-lastmod -w @werewolf-ui/docs` after the last such commit and commit `apps/docs/lib/sitemap-lastmod.json` on the same branch. The **Sitemap lastmod** job runs only on `main`, so a missed refresh fails after the merge, once a page's date is more than 3 days behind its git history. The script refuses a shallow clone: run `git fetch --unshallow` first.
10. Record decisions in `docs/DECISIONS.md` of the private werewolf-pro repository (append under a dated heading, in its own werewolf-pro PR). Do not rewrite past entries. Never add a decision log, or a decision found only there, to this public repository. Plans, specs, code comments and tests here that cite "DECISIONS" with a date, or `docs/DECISIONS.md`, mean that log.

## Where to read next

- [DESIGN.md](DESIGN.md): principles, the full token catalogue, color generation and contrast rules, naming, accessibility, open design questions.
- [docs/STATUS.md](docs/STATUS.md): what is shipped, pending or planned, per path and per area.
- `docs/DECISIONS.md` in the private werewolf-pro repository: dated decisions and open items. If DESIGN.md or this file disagrees with it, raise the conflict in your PR instead of picking one silently.
- [docs/foundations/color.md](docs/foundations/color.md): color rules written for users of the system.
- [packages/tokens/README.md](packages/tokens/README.md): token pipeline details.
