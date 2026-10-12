# B4 installation alpha evidence

Captured on 2026-10-12 from the owned B4 worktree based on main at
`b205e689b50fdcb774fc442259baddeb0b9db99d`. B4 is pending review.

## Verification

| Command or scenario | Result |
| --- | --- |
| `node --test packages/cli/test/theme.test.mjs packages/cli/test/add.test.mjs` | 39 passed, 0 failed |
| `npm test -w werewolf-ui` | 177 passed, 0 failed |
| `npm test -w @werewolf-ui/core` | 58 passed, 0 failed |
| `npm test` on Node 24.19.0 | 3,308 passed, 45 skipped, 0 failed |
| Node 20.20.2 CLI build, then `node --test packages/core/test/*.test.mjs packages/cli/test/*.test.mjs` | 234 passed, 0 failed; explicit globs exclude the helper file counted by default Node discovery |
| `npm run typecheck -w @werewolf-ui/docs` | Exit 0 |
| `npm run build -w @werewolf-ui/docs` | Exit 0 |
| `npm run build:cli` and `npm run build:tokens` | Exit 0 |
| `node packages/cli/scripts/acceptance.mjs` on Node 24.19.0 and 20.20.2 | Both real app layouts built and passed customization checks on each runtime |

Full-suite counts: CLI 177, core 58, tokens 93, vibe-test 42, docs 2,938 passed
and 45 skipped. No thresholds or checks are weakened.

Red evidence: the first invalid-input regression returned WW_COMMAND before theme
existed; the metadata/persistence cases failed before file planning existed.
The scoped-output regression exposed an unrelated configuration overwrite before
theme required a generated .css destination. The installation docs test failed
before the local alpha instructions were added.

## Packed applications

The acceptance script installs the actual local tarball outside the repository
with engine-strict npm, then runs init -> add button input dialog -> theme.
Applications use React 19.3.0, Tailwind CSS 4.3.3 and TypeScript 5.9.3; Next.js is
16.3.8 with src/app, and the Vite app resolves its 6.x dependency from the manifest.
Both use configured compiler aliases and actual component dependency installs.
The consumer manifest retains cn at exactly 0.4.0.

Equivalent repeated add/theme and second init write nothing. The script edits
Button and verifies that add refuses it, including when Dialog depends on it.
The edit survives theme and init. Add preserves custom seed and output, including
an edited stylesheet. Init and theme refuse that edited output with --yes; only
an explicit theme overwrite of the stylesheet replaces it. Seed descriptions
survive. Both application production builds pass after these checks.

The script prints retained temporary app roots. Build logs are retained alongside
the tarball. It is opt-in rather than part of the default unit suite.

## Rendered controls

The in-app browser inspected the built Node 24 applications. Each displays a
styled Input, Save project Button and settings trigger. The Button's computed
background resolves to the persisted accent, its height is 32px and its radius
is 6px. Dialog opens, displays a styled Input and Button, and restores focus to
its trigger after closing. Screenshots are of these original acceptance apps.

| Vite controls | Next app-router controls |
| --- | --- |
| ![Vite controls](vite-controls.png) | ![Next controls](next-controls.png) |

| Vite Dialog | Next app-router Dialog |
| --- | --- |
| ![Vite Dialog](vite-dialog.png) | ![Next Dialog](next-dialog.png) |

## Limits and review

Review is inline per Joey's instruction, with no reviewer/subagent dispatch.
Self-review covers parser routing, DTCG metadata, generated-file ownership,
rollback, concurrent byte edits, physical targets and root confinement. The
public-command regression retains B3's fixture-level regression.

The transaction provides in-process rollback, not crash or power-loss recovery.
Real four-manager and OS release acceptance remains E3. Lint, MCP, docs command,
native CLI export and publication remain planned. No dependency is added or
upgraded; bundled dependency notices remain checked by the build and tarball test.
No component API, public token, default seed, color math, threshold or native
size changes are made. Stop before C1 for Chief of Staff and Joey review.
