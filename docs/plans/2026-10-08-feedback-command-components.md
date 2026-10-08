# Feedback and Command components implementation plan

Approved design: docs/specs/2026-10-08-feedback-command-components-design.md. Joey approved implementation in chat on 2026-10-08.

Goal: publish seven registry components with behavior coverage, JSON specs and complete docs integration.
Architecture: semantic HTML for banners, hints, links and empty states; accessible toggle selection primitives; Command owns filtering and active descendants inside the existing Dialog.

## Global constraints

Follow AGENTS.md, DESIGN.md and the decision log. No public token changes, no copied code or prose, no new fonts or icon packs. All new dependencies must be MIT and identified in the PR. Specs and technical prose are English. Do not use em dashes. Work on separate feature branches in isolated worktrees, and open a draft PR requiring Chief of Staff review. Do not merge.

## Task 1: Presentational components

Files: registry/werewolf/ui/{alert,kbd,link,empty-state}.tsx, components/{alert,kbd,link,empty-state}.spec.json, apps/docs/test/{alert,kbd,link,empty-state}.test.tsx.
Interfaces: Alert, Kbd, KbdGroup, Link, EmptyState and public prop types exactly as approved in the design.

- [x] Write tests before implementation: Alert title names its section, no automatic live role, explicit dismissal callback; Kbd uses native markup; Link preserves its child anchor and merges safe rel values; EmptyState heading names its section.
- [x] Run `npm test -w @werewolf-ui/docs -- --run test/alert.test.tsx test/kbd.test.tsx test/link.test.tsx test/empty-state.test.tsx`, confirm missing-module failures.
- [x] Implement semantic wrappers and cva variants; add complete specs with native attributes and ref forwarding.
- [x] Repeat the targeted command, require all tests pass. Verify dismissal and icon naming types with tsc after integration.
- [x] Commit only this task's files using a scoped Conventional Commit.

## Task 2: Toggle and ToggleGroup

Files: registry/werewolf/ui/{toggle,toggle-group}.tsx, components/{toggle,toggle-group}.spec.json, apps/docs/test/{toggle,toggle-group}.test.tsx, apps/docs/package.json and package-lock.json.
Interfaces: Toggle, toggleVariants, ToggleGroup, ToggleGroupItem; iconOnly requires aria-label; group type discriminates string versus string[] values.

- [x] Add failing tests for pressed state/callback, default button type, disabled activation, single and multiple values, group naming, orientation and keyboard navigation.
- [x] Run `npm test -w @werewolf-ui/docs -- --run test/toggle.test.tsx test/toggle-group.test.tsx`, confirm failure before implementing.
- [x] Verify dependency licenses with registry metadata, install the two toggle primitives in the docs workspace, implement shared variant styling and group context.
- [x] Run targeted tests, exercise arrow/Home/End navigation with disabled items and RTL; add compile-only invalid-value and missing-name cases.
- [x] Commit the task including dependency manifest and lockfile.

## Task 3: Command

Files: registry/werewolf/ui/command.tsx, components/command.spec.json, apps/docs/test/command.test.tsx.
Interfaces: Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator, CommandShortcut and public prop types. Command supports required label, placeholder, emptyText, search/defaultSearch/onSearchChange and loop. Item value is unique; callback is onSelect(value: string).

- [x] Write tests for case-insensitive label/keyword filtering, mounted active descendants, disabled-item skipping and activation, empty results, IME and dialog dismissal/focus.
- [x] Run `npm test -w @werewolf-ui/docs -- --run test/command.test.tsx`, confirm missing-module failure.
- [x] Implement declarative item collection, pure filtering/navigation helpers, an input with combobox semantics and grouped listbox, and a Dialog wrapper that closes after activation. Reuse Combobox list styles and Kbd.
- [x] Run tests after each behavior change, include controlled search and changing results. Never persist active IDs that point to absent or disabled items.
- [x] Commit Command after its focused tests pass.

## Task 4: Docs and registry integration

Files: registry.json, apps/docs/lib/{specs,previews,usage}.ts, apps/docs/lib/example-scope.ts and apps/docs/app/[lang]/(docs)/components/component-doc.tsx, apps/docs/lib/dictionaries/preview-labels.ts, apps/docs/test/new-components-docs.test.tsx; root-owned changes to spec schema/mappings if required.

- [x] Add assertions that all seven names have previews, usage, examples and a shared spec entry.
- [x] Add seven registry items with categories and transitive dependencies; add runnable examples and preview controls that change visible output.
- [x] Translate new coded preview labels into Vietnamese and suppress invisible controls consistently with existing rules.
- [x] Run docs coverage tests after integrating component commits. Every example must render without unresolved scope references.
- [x] Commit registry and docs integration.

## Task 5: Verification and review

Files: AGENTS.md, docs/component-backlog.md, docs/DECISIONS.md, approved design and this plan.

- [x] Integrate all task branches; append pending-review decisions and fix stale component inventory for the actual base.
- [x] Run `npm test`, `npm run typecheck -w @werewolf-ui/docs`, `npm run build -w @werewolf-ui/docs`, and `git diff --check`.
- [x] Review complete branch for spec compliance and code quality; fix material findings and rerun affected tests.
- [x] Drive new docs previews and keyboard flows in the real browser in dark and light modes; record any verification limitations.
- [x] Commit, push this feature branch and open a draft PR with exact pass counts, dependency licenses and "Do not merge before Chief of Staff review". Attach the PR to this chat.

## Review and browser evidence

The plan auditor and maintainability reviewer approve the implementation. JavaScript, localization and red-team reviewers identify five P2 issues: composition Escape, disappearing Toast examples, untranslated selection feedback, nonmodal outside-focus restoration, and incomplete Unicode identifiers. All have reproducing regression tests and fixes. Earlier pointer-composition and unfocused-scroll findings also have regressions. A browser check finds and verifies the separator overflow fix.

Browser QA covers all seven pages, both themes, Command filtering/activation/dialog focus, Toggle and ToggleGroup keyboard activation, Alert dismissal, Link external indication and Vietnamese feedback. The final Command list has equal scrollWidth and clientWidth. Console checks report no errors or warnings. Native IME sessions, assistive technology announcements and touch-device hit testing remain manual verification limits; behavior guards and token classes have automated coverage.

Simplification reuses the existing Dialog, Kbd, selection styles and class merger. No speculative framework, token or shortcut listener is added. The repository has no lint/format script or Biome configuration, so the generic format/lint gate is not applicable; registry class, naming and token tests remain required.

Final verification: `npm test` passes 2,693 tests (66 tokens, 22 vibe-test, 2,605 docs), with 44 conditional docs skips and zero failures. Docs typecheck and production build pass. Whitespace, deslop and TypeScript legibility checks pass.

Delivery: draft PR [#93](https://github.com/joeynguyen1412/werewolf-ui/pull/93), attached to the requesting chat. Chief of Staff review and Joey merge remain pending.
