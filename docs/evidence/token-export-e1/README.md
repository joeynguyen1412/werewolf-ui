# E1 token export evidence

Implemented inline in an owned worktree from main at cd1eea0, pending review.
No subagent or reviewer is dispatched. E2 is not started.

## Native decision

Joey explicitly chooses touch, including font-size-input 16, in the E1 chat on
2026-10-13. The decision is recorded in docs/DECISIONS.md before native code
changes. Swift and Compose emit sm 28, md 36, lg 44, xl 48, target 44 and input
text 16 in both modes. Points, dp and sp retain their existing meanings.
Web CSS and mode JSON keep the existing contracts. Native components remain v2.

## TDD and inline findings

- Missing command routing returns WW_COMMAND instead of WW_PLATFORM in the
  first red test. The renderer API is also absent before implementation.
- Command tests fail for missing artifacts, output selection, initialization
  and conflict behavior before the command module is implemented.
- Native tests fail for mouse constants before the touch formatting change.
  Exact value/unit tests cover two seeds, both modes and both native formats.
- A changed seed selection after project detection initially escapes the
  planner. The regression now rejects it before output mutation.
- A selected artifact can initially replace the configured app CSS. A failing
  regression adds stylesheet guards, protecting it even with explicit overwrite.
- The installed tarball initially rejects tokens build with WW_COMMAND. After
  bundling, real subprocesses export each platform outside the checkout.
- The docs test catches the old planned-native sentence. The assertion now
  requires the accurate E1 pending-review status, without removing the check.

The original A3 hashes remain intact. Test-only normalization restores exactly
five approved native lines before comparing them with those historical hashes.
Separate tests require the exact new native values. Any other byte change in
Swift/Kotlin, and any byte change in CSS/JSON, still fails the snapshots.
No engine check or contrast threshold is weakened.

## Verification

- npm run build:cli: pass, with packaged license notices validated.
- npm test: 3,544 passed, 45 skipped, zero failures (CLI 221, core 167, MCP 81,
  tokens 95, vibe-test 42, docs 2,938), on Node 24.19.0.
- Node 20.20.2 CLI build and explicit core/CLI/MCP/token test globs: 563
  passed, zero failures/skips, including real installed-tarball exports.
- Focused command/core-writer/token-writer suites: 35 passed, zero failures.
- Docs typecheck/build and token build: pass.
- Installed-tarball coverage includes all three platform selections, both JSON
  maps, native touch constants, seed/CSS preservation, repeated export, edited
  output conflict and invalid platform rejection. The tarball retains its
  allowlist and contains no private workspace dependency or checkout path.
- Focused command/writer tests cover root escape, unrecorded output, scoped
  overwrite, generation failure, stage/commit/ledger failure, concurrent seed
  and config edits, cancellation and unrelated/unselected output preservation.

## Boundaries

Export requires an initialized supported React app and uses its configured seed.
It does not initialize standalone native projects or supply native components.
JSON describes the mouse base maps; native constants use touch. Rebuild every
platform after changing the seed. Only the selected platform and shared JSON
are refreshed. Rollback is in-process, not crash recovery.

No dependency is added or upgraded. Format/lint scripts and formatter config are
absent. Deslop and dynamic TypeScript legibility checks pass. Risk is M; the
composition no-army override follows Joey's explicit inline-only instruction.
No Review Army is claimed. npm publication and production deployment remain
unauthorized.
