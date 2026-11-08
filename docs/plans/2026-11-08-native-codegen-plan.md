# Native components generated from specs: implementation plan

Date: 2026-11-08. Status: proposed, pending Joey's review. Updated the same day with Joey's answers to the eight open questions (spec, "Decisions on the open questions"). Spec: [docs/specs/2026-11-08-native-codegen-design.md](../specs/2026-11-08-native-codegen-design.md). Checked against `origin/main` at `c033d3c`.

Each implementation phase gets its own branch from the latest `origin/main` (`feat/native-spec-layer`, `feat/native-generator`, `feat/native-cli`) and its own draft PR. Every task is test first: write the failing test, run it and see it fail, write the code, run it and see it pass, commit locally with a Conventional Commit. Run the touched workspace's tests after each task (`npm test -w <workspace>`), and the whole suite before asking Joey to approve a push. Nothing is pushed before Joey says it is final (AGENTS.md workflow 5).

Sizes: **S** up to half a day, **M** one to two days, **L** three to five days, for one agent with review time included.

Gates: Joey reviews at the end of each phase, and at two checkpoints inside phase 0 and phase 1 (marked **Checkpoint**). No open question blocks phase 0 or phase 1.

Owners: tasks marked **Lane: Rex** are small, pure and independent; they go to the Grok session in Rex (Joey, 2026-11-08), on one branch `feat/native-spec-tooling` from `origin/main`, local commits only. Every other task stays with the main Claude session. Lane Rex tasks touch no file another lane touches, so the branches merge without conflicts.

## Phase 0: spec audit, neutral layer and theme runtime

Goal: the four pilot specs are complete enough to generate from, and an app can read Werewolf light and dark tokens through one theme object in SwiftUI and Compose. No component is generated yet.

### Task 0.0: inline size tokens, own PR (M)

Joey's answer to question 2. A web change that native depends on, so it ships first and on its own: branch `feat/inline-size-tokens`, draft PR, screenshots before and after.

- Test: `packages/tokens/test/tokens.test.mjs`: `size-inline-xs`, `size-inline-sm`, `size-inline-md` are 16, 20 and 24px in both modes, sit in the shared `:root` block, are absent from the touch block, and appear in the Swift and Kotlin files. `packages/tokens/test/tailwind.test.mjs`: `h-inline-*`, `w-inline-*`, `size-inline-*`, `min-h-inline-*`, `min-w-inline-*` exist. `apps/docs/test/utils.test.ts`: `cn` knows the new classes. Component tests: Badge `sm`/`md`, Kbd `sm`/`md`, Token, ConversationList count, MessageBubble reaction, Input group button use the new classes and no longer use `h-4`, `h-5`, `h-6`, `min-w-*` numeric steps; the spec binding check covers the new `height` bindings.
- Code: `tokens/alias.json`, `packages/tokens/src/derive.mjs`, `packages/tokens/src/tailwind.mjs`, `registry/werewolf/lib/utils.ts`, the six components and their specs (Badge gains its missing `size` variant with `sm` padding `spacing-xs`, as `badge.tsx` already does; Token drops `padding-block` for an explicit height), DESIGN.md (size section, token catalogue), `docs/DECISIONS.md` entry, docs token page if it lists sizes.
- Check: rendered heights are unchanged (docs render check at desktop and phone, both themes, on the six component pages); the PR body says a public token was added (AGENTS.md "Tokens").
- Commit: `feat(tokens): inline size tokens for badges, keys, tokens and counts`.

### Task 0.1: decision entry and wording (S, Lane: Rex for the wording)

- Code: append the dated entry below to `docs/DECISIONS.md` (done in the design PR, pending review). In the same PR as task 0.8, update AGENTS.md (the "v2" line in "What Werewolf is", the status row "Native component codegen", the repo map) and DESIGN.md ("Shadows and easing are web only in v1" becomes "web only in v1 for CSS; native files carry them from phase 0").
- Check: `rg -n "\x{2014}"` on changed docs prints nothing.
- Commit: `docs(decisions): native components generated from specs, staged`.

### Task 0.2: spec audit script (S, Lane: Rex)

- Test: `packages/core/test/spec-audit.test.mjs`. Over a fixture folder, the script reports distinct binding keys with counts, props by type, states, `platforms` use, specs whose bound parts are missing from `anatomy`, and `node`/`function` props without signatures. On the real `components/` it reports 77 specs and 48 binding keys (the numbers in the spec; the test pins them so a change is noticed).
- Code: `packages/core/scripts/audit-specs.mjs` (pure function plus a CLI wrapper printing JSON). No dependency.
- Commit: `chore(core): component spec audit report`.

### Task 0.3: binding property vocabulary (S, Lane: Rex)

- Test: `apps/docs/test/binding-properties.test.ts`. Every key used in any spec's `tokens` is in `components/binding-properties.json`; every entry has a `role` from the closed list; `native` is `skip`, `deferred` or absent; unused entries fail.
- Code: `components/binding-properties.json` with all 48 keys and their roles (spec section "Binding roles").
- Commit: `feat(schema): closed binding property vocabulary with roles`.

### Task 0.4: schema additions (M)

- Test: `apps/docs/test/specs.test.ts` additions (Ajv 2020, strict). All 77 specs still pass. Valid: `structure` with each `kind`, `when` forms, `{ "expr" }` binding values, `params`, `behavior` with each known key, the `native` block. Invalid: unknown `kind`, unknown behavior key, `expr` with a disallowed character, `params` on a non-function prop, `native.status` value outside the lifecycle, a raw number as a binding value.
- Code: `components/spec.schema.json` (optional fields only), `apps/docs/lib/spec.ts` types, and `bindingsFor` skips `expr` bindings in the class check with a test proving it.
- Commit: `feat(schema): structure, expressions, params, behavior and native blocks`.

### Task 0.5: shared spec resolver in core (M)

- Test: `packages/core/test/spec-resolve.test.mjs`. For Button, the flattened bindings for each `(variant, size)` equal the ones `apps/docs/lib/spec.ts` produces today (read from a committed fixture generated by the current docs function), ignoring `className`.
- Code: `packages/core/src/spec/resolve.mjs` (pure), exported from core. `apps/docs` keeps its own `classFor` mapping and may later call the core resolver; that switch is a separate, optional task so this one does not touch docs runtime behavior.
- Commit: `feat(core): platform-neutral spec binding resolver`.

### Task 0.6: expression parser and evaluator (S, Lane: Rex)

- Test: `packages/core/test/expr.test.mjs`. Precedence, parentheses, `${prop}` substitution, unknown token, unknown prop, division by zero, rejection of anything outside the grammar. Emits Swift and Kotlin arithmetic strings over token references.
- Code: `packages/core/src/native/expr.mjs`. No dependency.
- Commit: `feat(core): token arithmetic for computed geometry`.

### Task 0.7: completeness checks (M)

- Test: `packages/core/test/native-spec.test.mjs`. Crafted fixtures fail with `WW_NATIVE_SPEC` and a precise message for each rule in the spec section "Completeness checks"; a fixture with no `native` block is skipped.
- Code: `packages/core/src/native/check.mjs`; add `WW_NATIVE_SPEC` to `packages/core/src/errors.mjs` and `docs/cli.md` (the CLI test fails when a code is missing from the docs).
- Commit: `feat(core): completeness checks for native-ready specs`.

### Task 0.8: native token outputs for the theme (M)

- Test: `packages/tokens/test/tokens.test.mjs` additions. `WerewolfDark.swift`, `WerewolfLight.swift`, `WerewolfDark.kt`, `WerewolfLight.kt` are byte-identical to today's (SHA snapshot taken before the change). New `ios/WerewolfTokens.swift` and `android/WerewolfTokens.kt` list exactly the public, non-web-only tokens, light and dark instances match `json/<mode>.json` values, shadow layers and easing points are present, `_derived` never appears.
- Code: `packages/tokens/src/write.mjs` (new formats `werewolf/swift-theme`, `werewolf/kotlin-theme`; shadow and cubic bezier values for native), `packages/core/src/build-tokens.mjs` passes them through, `packages/cli` `tokens build --platform ios|android` lists the extra file (update `docs/cli.md` and the CLI test of listed artifacts).
- Commit: `feat(tokens): native token struct with light and dark, shadows and easing`.

### Task 0.9: theme runtime, Swift (M)

- Test: `packages/core/test/native-runtime.test.mjs`. The runtime files are emitted from `packages/core/src/native/runtime/ios/`, pass the structural lint (spec Testing item 6), reference only tokens that exist in `WerewolfTokens.swift`, and contain the required public API names (`WerewolfRoot`, `werewolfTheme`, `WerewolfMotion.reduced` for reduce motion, `werewolfOverlay`, `werewolfFocusRing`, `werewolfHitArea`, `WerewolfFonts`, `WerewolfIcons`). The font resolver picks the app font, then Geist or JetBrains Mono when installed, then the system font, per role; the icon set has SF Symbol defaults and every glyph is replaceable.
- Code: `WerewolfTheme.swift` (environment key, root view following color scheme and `colorMode`), `WerewolfModifiers.swift` (overlay compositing, focus ring, hit area, press scale with reduce motion), `WerewolfFonts.swift`, `WerewolfIcons.swift`.
- Manual gate: `swiftc -typecheck` against the iOS simulator SDK on Joey's Mac (task 1.9 fixture can start here with only the runtime).
- Commit: `feat(native): SwiftUI theme runtime and helpers`.

### Task 0.10: theme runtime, Compose (M)

- Test: same file, Android cases (`WerewolfTheme`, `LocalWerewolf`, `rememberReduceMotion`, `Modifier.werewolfOverlay`, `werewolfFocusRing`, `werewolfHitArea` measuring at least `sizeTargetMin`, `LocalWerewolfContentColor`, `WerewolfFonts` with the same resolution order, `WerewolfIcons` with outline glyphs built in code as `ImageVector`, no copied artwork). No import from a Compose component library.
- Code: `packages/core/src/native/runtime/android/WerewolfTheme.kt`, `WerewolfModifiers.kt`, `WerewolfFonts.kt`, `WerewolfIcons.kt`. Imports only `androidx.compose.ui`, `foundation`, `animation`, `runtime` (Apache-2.0; license check recorded in the PR body).
- Manual gate: compile in the Android fixture (task 1.9).
- Commit: `feat(native): Compose theme runtime and helpers`.

### Task 0.11: pilot specs, native-ready (L)

- Test: `native-spec.test.mjs` runs the completeness checks on `button`, `switch`, `input`, `badge` and passes; `apps/docs` tests for the four components still pass; a new numeric equivalence test parses the `calc(...)` strings in `registry/werewolf/ui/switch.tsx` and compares them with the spec `expr` values at every size.
- Code:
  - `button.spec.json`: `structure`, `onPress` (native), `accessibilityLabel` requirement for `iconOnly`, `behavior.busy`, `native` block with glossy deferred.
  - `switch.spec.json`: `structure`, `expr` for track height and thumb size and offset, `params` on `onCheckedChange`, `behavior.toggle`, `native` block.
  - `input.spec.json`: `structure` with `field`, `value` and `onValueChange` (native), `keyboard` and `secure` (native), `behavior.clear`, `behavior.reveal`, `behavior.busy`, `native` block with compounds deferred.
  - `badge.spec.json` (size variant and `size-inline-*` heights already from task 0.0): `structure` with the dot, `native` block.
  - Fix any other drift the audit report shows for these four, and say each one in the PR body.
- Commit: one per component, for example `feat(spec): native-ready button spec`.

**Checkpoint:** Joey reviews the four pilot specs and the theme runtime screenshots (a hand-made SwiftUI and Compose sample screen showing tokens in both modes) before phase 1 starts.

### Task 0.12: phase 0 verification and PR (S)

- Run and paste: `npm ci`, `npm run build:cli`, `npm test` (pass count), `npm run typecheck -w @werewolf-ui/docs`, `npm run build:tokens`, `node packages/cli/scripts/pro-guard.mjs`, `node scripts/deslop-comments.mjs --diff origin/main --check`, em-dash check, and the manual `swiftc` and Gradle results.
- Draft PR body: what changed, test counts, open questions answered or still open, "Do not merge before Chief of Staff review".

## Phase 1: generator for the four pilots

Goal: `core.native.generate({ name, platform })` emits SwiftUI and Compose source for Button, Switch, Input and Badge that compiles in the fixtures, with golden and token-binding tests in `npm test`.

### Task 1.1: generator skeleton and IR (M)

- Test: `packages/core/test/native-resolve.test.mjs`. `core.native.list({ platform })` returns the four pilots with status; `resolve({ name })` returns props, parts and per `(variant, size, state)` bindings with resolved values from the built token JSON (touch sizes). Unknown name throws `WW_COMPONENT` (existing code in `catalog.mjs`).
- Code: `packages/core/src/native/index.mjs` (`createNativeGenerator(assets)`), `resolve.mjs`, wired into `createCore`. The catalog data build (`build:data`) includes `components/binding-properties.json`.
- Commit: `feat(core): native generator entry and intermediate model`.

### Task 1.2: mapping tables (M)

- Test: `packages/core/test/native-mapping.test.mjs`. Every role has a Swift and Kotlin emitter; every state in the schema enum has a row in the state table (or is explicitly unsupported); every ARIA role used by a native-ready spec has a native mapping; naming rules (enum cases, `disabled` to `enabled`, `onPress` to `action` / `onClick`, `Werewolf` prefix, token to camelCase reference) are reversible for tokens.
- Code: `packages/core/src/native/mapping/roles.mjs`, `states.mjs`, `a11y.mjs`, `naming.mjs`.
- Commit: `feat(core): native role, state, accessibility and naming tables`.

### Task 1.3: Swift emitter, shared parts (L)

- Test: golden files for two fixture specs under `packages/core/test/fixtures/native/` (a static box with fills and text; a pressable box with overlay and scale), plus the structural lint.
- Code: `packages/core/src/native/swift/emit.mjs` (structure tree to view body, bindings to modifiers, variant switch, state reads, motion, hit area, accessibility), `swift/format.mjs` (stable indentation and ordering).
- Commit: `feat(native): SwiftUI emitter`.

### Task 1.4: Kotlin emitter, shared parts (L)

- Test: same fixtures, Kotlin goldens and lint.
- Code: `packages/core/src/native/kotlin/emit.mjs`, `kotlin/format.mjs`.
- Commit: `feat(native): Compose emitter`.

### Task 1.5: token-binding and output checks (M)

- Test: `packages/core/test/native-bindings.test.mjs`, the native twin of `apps/docs/test/button.test.tsx`, parameterized over every native-ready spec: each expected token reference is present in the branch of its variant and state; no unbound token is referenced; every referenced token exists in the generated `WerewolfTokens` file; every interactive root calls the hit-area helper; press scale goes through the reduce-motion helper; no hardcoded color or unlisted number; determinism (two runs, reordered keys).
- Code: `packages/core/test/helpers/native-source.mjs` (finds variant and state branches in emitted code by the markers the formatter writes).
- Commit: `test(native): token bindings and output rules for generated components`.

### Task 1.6: Badge (M)

- Test: goldens `Badge.swift`, `Badge.kt`; binding checks pass for 15 variants by 2 sizes, with and without `dot`.
- Code: emitter support for the `shape` kind (the dot) as needed.
- Commit: `feat(native): generated Badge`.

### Task 1.7: Button (L)

- Test: goldens; binding checks for 7 variants by 4 sizes by states; `iconOnly` requires an accessibility label in the generated signature; `loading` keeps focus and removes the action; glossy variants absent and reported in `deferred`.
- Code: `busy` behavior template, label cross-fade with `duration-fast`, spinner part (a small runtime `WerewolfSpinner`, or the generated Spinner once it is native-ready; the runtime one is the default for the pilot).
- Commit: `feat(native): generated Button`.

### Task 1.8: Switch and Input (L)

- Test: goldens; Switch geometry numbers in the IR; `toggle` behavior in controlled and uncontrolled forms; Input focus border, invalid border, add-on segments, clear and reveal buttons with their hit areas, `keyboard` and `secure` mapping.
- Code: `toggle`, `clear`, `reveal` templates; the `field` kind over `TextField` / `SecureField` and `BasicTextField`.
- Commit: `feat(native): generated Switch` and `feat(native): generated Input`.

**Checkpoint:** Joey reviews the generated source (goldens) and simulator and emulator screenshots of a gallery screen with all four pilots, both modes, before the generator is considered stable.

### Task 1.9: native compile fixtures and manual workflow (M)

- Code: `packages/cli/consumers/native/ios` (SwiftPM package that includes the runtime and generated pilots plus a gallery view), `packages/cli/consumers/native/android` (Gradle module with the same), `scripts/native-gate.mjs` that regenerates into the fixtures and runs `swiftc -typecheck` / `./gradlew compileDebugKotlin` when the toolchain is present, and skips with a clear message when it is not. `.github/workflows/native.yml` runs it by hand only (macOS and Linux runners), like Consumers.
- Test: a node test checks the gate script's skip path and that the fixture lists every native-ready component.
- Commit: `test(native): compile fixtures and manual native gate`.

### Task 1.10: build script and catalog data (S)

- Test: `packages/core/test/build-data.test.mjs` addition: `build:data` writes the generated pilots and runtime for both platforms into the catalog data, and the packed CLI tarball contains them (existing tarball test).
- Code: `packages/core/scripts/build-data.mjs`, `packages/cli/scripts/build.mjs`.
- Commit: `build(core): bundle generated native components in the catalog`.

### Task 1.11: phase 1 verification and PR (S)

Same checklist as 0.12, plus the native gate output from Joey's machine.

## Phase 2: CLI, rollout, docs and MCP

Goal: an app installs native components with the CLI, the docs site and MCP show them, and more components become native-ready in waves.

### Task 2.1: native project detection (L)

- Test: `packages/cli/test/native-project.test.mjs` with fixtures: a SwiftPM package, an Xcode project, a Gradle app module, a Gradle multi-module root (ambiguous, rejected like a workspace root), a folder with both web and native markers (allowed, `--platform` decides), nothing (`WW_NATIVE_PROJECT`). No guessing beyond `--cwd`.
- Code: `packages/cli/src/native-project.mjs`; `project-config.mjs` validates the new `werewolf.json` fields (`platforms`, `native.ios.directory`, `native.android.directory`, `native.android.package`).
- Commit: `feat(cli): detect SwiftPM, Xcode and Gradle app projects`.

### Task 2.2: `init --platform` (M)

- Also: prints how to add Geist and JetBrains Mono (with the OFL text) when neither is found in the project; never adds font files itself.

- Test: `packages/cli/test/init-native.test.mjs`. Writes `werewolf.json`, seed (kept when present), tokens, runtime; idempotent; existing write-plan, ledger and `--overwrite` behavior; `--json` output lists files with platform; a web project keeps its config and gains the native section.
- Code: `packages/cli/src/commands/init.mjs`, help text, `docs/cli.md`.
- Commit: `feat(cli): init for iOS and Android apps`.

### Task 2.3: `add --platform` (L)

- Test: `packages/cli/test/add-native.test.mjs`. `add button --platform ios` writes `WerewolfButton.swift` into the configured folder; conflicts and `--overwrite` as for web; `WW_NATIVE_UNSUPPORTED` for a component without native status, with the status and the deferred list in the message; `--platform` on remote registry items is rejected for now; no package-manager process runs.
- Code: `packages/cli/src/commands/add.mjs`, `managed-files.mjs` (platform field), `docs/cli.md` (new codes `WW_NATIVE_PROJECT`, `WW_NATIVE_UNSUPPORTED`).
- Commit: `feat(cli): add native components with --platform`.

### Task 2.4: packed consumer acceptance (M)

- Test: `packages/cli/consumers/` gains native layouts that install the packed tarball, run `init --platform` and `add` into copies of the native fixtures and then run the native gate when the toolchain exists. Joey runs it before the release that ships native.
- Code: consumer suite, `docs/release.md` (native checklist: VoiceOver, TalkBack, largest text size, both modes).
- Commit: `test(cli): packed native consumer layouts`.

### Task 2.5: docs site pages (M)

- Test: `apps/docs/test` additions: the component page renders a Web / iOS / Android switch only for components with `native.status`; native Usage shows `native.examples`; props table marks platform-only and deferred props; the install block shows `npx werewolf-ui add <name> --platform ios`; the page `.md` and `/llms.txt` include native status. EN and VI.
- Code: `apps/docs/components/library/`, `apps/docs/lib/docs/` (Installation and CLI pages get a native section), screenshots from the native gate under `apps/docs/public/native/`.
- Commit: `feat(docs): native usage and install on component pages`.

### Task 2.6: MCP (M)

- Test: `packages/mcp/test` additions: `list_components` and `search` accept `platform`; `get_component` returns `native.status`, `deferred` and, with `platform`, the generated source; schemas updated; packed equivalence test still passes.
- Code: `packages/mcp/src/schemas.mjs`, `tools/list-components.mjs`, `tools/search.mjs`, `tools/get-component.mjs`, `docs/mcp.md`.
- Commit: `feat(mcp): native platform filter and generated source`.

### Task 2.7: design skill and agent rules (S)

- Test: `packages/cli/test/rules.test.mjs`: the managed block tells the agent to use `--platform` in native apps and never to handwrite a Werewolf component that has native status.
- Code: `packages/cli/src/rules.mjs`, `skills/werewolf-design/references/` (one native section: tokens through `WerewolfTokens`, hit area, reduce motion).
- Commit: `feat(rules): native install guidance for agents`.

### Task 2.8: rollout waves (L per wave)

Each component in a wave is its own commit: make the spec native-ready (task 0.11 pattern), add goldens and binding checks, extend templates only through the closed vocabularies, update the docs page. A component that needs a new `kind` or `behavior` adds it in a separate commit first, with its own tests. Order follows reuse:

1. Wave A, static and simple controls: Label, Separator, Spinner, Skeleton, Progress, Avatar, Token, Kbd, Card, Checkbox, RadioGroup, Textarea, Alert, EmptyState, Link.
2. Wave B, composite controls: Tabs, ToggleGroup, Toggle, Slider, Counter, Rating, ButtonGroup, Field, Metadata, AvatarStack, Breadcrumb, Pagination.
3. Wave C, layered surfaces, mapped to platform presentation (sheet, dialog, snackbar, menu): Dialog, AlertDialog, Sheet, Toast, Tooltip, Popover, DropdownMenu, Select, BottomNav. Needs `ease-enter`, `ease-exit` and the exit motion mapping, so it starts with a spec addendum for Joey.
4. Not planned for native (status `none`, recorded in each spec): components whose value is a web engine or layout (RichTextEditor, CodeBlock, Chart, Sidebar, ResizablePanels, Table, Command, ColorPicker), until Joey decides otherwise.

### Task 2.9: release (S)

- `docs/release.md` and the Publish workflow run the native consumer layouts when native files changed; `apps/docs/lib/docs/release.ts` records the version that first ships native; changelog entry.
- Commit: `docs(release): native components in the release gate`.

## Order and dependencies

```
Lane Rex:   0.1 wording, 0.2, 0.3, 0.6           (in parallel, one branch)
Main:       0.0 tokens PR ─────────────┐
            0.8 native token struct ─┬─ 0.9 ─┐
                                     └─ 0.10 ┤
            0.4 schema (after 0.3) ─ 0.5 ─ 0.7 (after 0.6) ─ 0.11 (after 0.0) ─ Checkpoint ─ 0.12
Phase 1:    1.1 ─ 1.2 ─┬─ 1.3 ─┐
                       └─ 1.4 ─┴─ 1.5 ─ 1.6 ─ 1.7 ─ 1.8 ─ Checkpoint ─ 1.9 ─ 1.10 ─ 1.11
Phase 2:    2.1 ─ 2.2 ─ 2.3 ─ 2.4 ─ 2.9; 2.5, 2.6, 2.7 after 2.3; 2.8 waves after 1.11
```

### Recommended order of work

1. **Now, in parallel:** Lane Rex starts 0.2, 0.3, 0.6 and the 0.1 wording. The main session starts 0.0 (inline size tokens): it is the only task with a visible web change and a public token, so Joey reviews it early and on its own.
2. **Joey reviews and merges 0.0** (screenshots show no height change). Native work does not wait for the merge except 0.11.
3. **Main session: 0.8, then 0.9 and 0.10** (token struct and theme runtime). This gives Joey something to see on a simulator and an emulator early, and it does not depend on the schema work.
4. **Merge Lane Rex's branch into the phase 0 branch**, then 0.4, 0.5, 0.7 on top of 0.3 and 0.6.
5. **0.11 pilot specs**, then the phase 0 **Checkpoint** with Joey (specs plus runtime screenshots), then 0.12 and the phase 0 PR.
6. **Phase 1** in the listed order: Badge first (pure bindings) to prove the emitters, then Button, then Switch and Input. Checkpoint on goldens and screenshots, then the compile gate and bundling.
7. **Phase 2**: CLI (2.1 to 2.4) before docs and MCP (2.5 to 2.7), so the docs show a command that works. Release (2.9) once 2.4 passes on Joey's machine. Rollout waves start after phase 1 and run beside phase 2; Lane Rex can take Wave A spec upgrades once the pattern from 0.11 is merged.

Rough total: phase 0 about two weeks (one with Lane Rex in parallel), phase 1 about three weeks, phase 2 about two weeks before waves, then one to two weeks per wave.

## `docs/DECISIONS.md` entry

Appended in the design PR under `## 2026-11-08: Native components generated from specs, staged (Joey 2026-11-08; pending review)`, including Joey's answers to the eight questions. Task 0.0 adds its own entry for the inline size tokens.
