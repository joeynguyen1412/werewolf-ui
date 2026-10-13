# E3 release candidate evidence

Implementation ships in #136, merge commit 4bb8398. E1 ships in #134 and E2 in
#135. Base is origin/main b6b5125. Publication and production deployment are
not performed.

## Fresh local checks

| Command or scenario | Result |
| --- | --- |
| npm test | 3,603 passed, 45 skipped, zero failed |
| Node 20.20.2 explicit core/CLI/MCP/token test globs | 622 passed, zero failed/skipped |
| Path/import/manager/process/pack focused tests | 39 passed, zero failed/skipped |
| npm run test:consumers, Node 24.21.0 | Next/npm and Vite/npm pass, 3 tests including parent |
| Node 20.20.2 consumer suite | Next/npm and Vite/npm pass, 3 tests including parent |
| Node 24.21.0 Vite with pnpm/yarn/bun | Three cases pass, 4 tests including parent |
| CLI build, token build, docs typecheck/build | Exit 0 |
| Deslop, dynamic TypeScript legibility, whitespace | Exit 0 |

[Verification summary](verification.json) records actual manager/dependency
versions, package hashes and computed browser styles. The final local npm
candidate is the Node 24 report's sha256 artifact. Earlier matrix tarballs
precede a README clarification; their distinct hashes remain explicit. CI packs
and tests the reviewed head again, and retains that head's exact artifacts.
Reports, complete process logs, locks and screenshots remain in ignored
dist/release. Linux/Windows claims rest on the [final-head CI](#final-head-ci).

## Red/green checks

- A stale dist file initially enters the tarball and fails release.test.mjs.
  The explicit artifact allowlist excludes it; the regression passes.
- Missing process helper fails the runner suite. The implementation passes
  argument boundaries, nonzero exits, missing executables, deadlines and output
  limits. Tests added for retained deadline/limit diagnostics fail before the
  rejection metadata fix and pass after it.
- Node 20 on macOS reveals group-kill EPERM on a zombie. A separate three-run
  probe confirms stat Z and its process group. Direct child fallback on Darwin
  handles this observed race; Node 20 and 24 process tests pass.
- An exited launcher with a descendant retaining output pipes returns within
  the deadline. Failed tree lookup on Windows is an explicit cleanup error;
  the regression cleans its own known descendant. Final Windows CI verifies it
  after the fixture fix in [final-head CI](#final-head-ci).
- The original focus assertion accepts a transparent outline; the negative
  experiment fails with Missing expected rejection. It now compares visible
  color, width and offset and must reject that mutation.
- The original theme probe checks mode-identical violet colors. Exported JSON
  now supplies independent expectations, including differing page fill/text.
  A negative experiment that substitutes the dark page fill in light mode must
  reject, then restored styles pass. Neither mutation touches registry source.
- Browser focus return waits for dialog closure rather than assuming synchronous
  restoration. A function extraction briefly omits framework; real consumers
  fail at screenshot, the parameter is restored and the matrix passes again.

## Review

Review Army runs a coordinator and five read-only specialists: plan-auditor,
security-sentinel, javascript-reviewer, maintainability-specialist and red-team.
Initial verdict WARNING, no P1. Parent fixes every P2: real new-component add
following theme, independent mode checks, startup rejection handling, guaranteed
bounded teardown, retained failed-command evidence and touch-page exceptions.
Plan, security and JavaScript specialists recheck their findings and approve.
The other findings are checked in the parent diff and executable regressions.
Parent/specialist pack IDs are retained in the local review record; packs are
not public package data.

No existing dependency is upgraded. New test-only playwright/playwright-core
1.64.0 are Apache-2.0; the fixture's Vite 6.4.4 is MIT. Existing bundled notices
remain verified. Format/lint are not applicable: this repository has no such
scripts or formatter config; the generic worktree helper incorrectly selects
absent Biome. Component APIs, public tokens, default seed, color math, contrast
thresholds and native sizes stay unchanged. Abrupt external termination, other
Node majors, other browsers and persistent editor MCP registration remain
unverified. [Release handoff](../../release.md) records the publication gate.

## Windows build follow-up

Initial CI run 38415576955 at b81a4ea passes all seven Linux jobs, including
full tests on Node 20 and 24, but both Windows builds fail before the consumer
gate. Git's CRLF checkout of CLI LICENSE breaks its LF-only notice delimiter.
The build helper now normalizes newlines for extraction, retains the exact
original complete LF license body and fails closed if the template is missing.
Two regressions reproduce the old failure and pass on Node 20/24 after the fix.
Full local checks now report 3,603 passed/45 skipped; Node 20 explicit globs
622 passed; focused checks 39 passed. The rebuilt local tarball has the same
sha256 as the already-tested final local npm candidate. The new Windows CI
run must verify the actual host build and consumer checks; its reviewed-head
result belongs in PR #136.

## Final-head CI

CI run 38417518175 at a5d3b1f builds the CLI on Windows, then fails one host
process test on Node 20 and 24: the exited-launcher regression reports Missing
expected rejection after about 70 ms. Windows ends a non-detached descendant
together with its launcher, so the output pipes close before the deadline and
the regression never reaches the exited-launcher path. Commit 72f0384 starts
that descendant detached on Windows only. The runner itself is unchanged, and
POSIX keeps the same fixture. Local macOS process tests pass 5 of 5.

CI run 38418878570 at final head 72f0384 passes all nine jobs: full tests on
Node 20 and 24, five Linux consumer jobs and both Windows consumer jobs. On
Windows Node 20 and 24, the host path/process step passes 37 of 37, with the
exited-launcher regression returning at the deadline after about 1.06 s and
reporting the expected cleanup error. The installed Vite/npm consumer suite
passes, 2 tests including parent. PR #136 merges as 4bb8398.
