# D2 evidence

Scope: stdio lifecycle, CLI launch, canonical startup root, root-confined source reads, cancellation and clean shutdown. Base: `origin/main` at `83c274829a32cd60df11f32859bff4721df715e1`, freshly fetched on 2026-10-13. PR #131 is verified merged. The shared checkout and old D1/C3 worktrees are not edited. D3 remains outside this change.

## TDD and self-review

1. Path tests fail against D1's WW_UNAVAILABLE response before scoped reads exist. The adapter then reuses the C3 scanner and retains loader diagnostics and limit coverage rather than treating its result as an array. Direct supplied-source lint remains disk-free.
2. Launch tests fail against the old command router: startup JSON envelopes pollute stdout, the command is unsupported and SDK notices are missing from the CLI bundle. The launch dispatch now bypasses project/framework detection, retains protocol stdout even with --json, and uses the existing bundler/notice collector. The bundled CLI initializes a real SDK client and calls all five tools.
3. Broken-input tests fail with a SIGKILL test deadline because the SDK silently discards malformed JSON and a paused input pipe remains live after an error. Framing validation and owned-input destruction make those cases exit 1 with bounded WW_PROTOCOL stderr diagnostics. EOF, signals, invalid UTF-8 and incomplete frames are exercised.
4. Self-review finds a root replacement gap. A regression first reads an outside file after the configured canonical directory is replaced by a symlink. Confinement checks at entry, scanner realpath calls and completion reject the replacement; the regression passes. Original launch-root aliases can change without replacing the selected canonical root.
5. Lifecycle tests exercise delayed EOF responses, cancelled requests followed by successful ping, unfinished-request deadlines, broken output, output backpressure, idempotent close and signal-listener cleanup. Disk cancellation interrupts scoped loading. Existing D1 tests replace only their obsolete unavailable-path expectation with WW_PATH for a nonexistent root; validation and output-schema checks remain intact.

Layered self-review covers the core/transport boundary, root confinement, limits, cancellation, output ownership, cleanup and installed packaging. The unused routing line introduced during implementation is removed before final verification. No subagent, reviewer or Review Army is dispatched, following Joey's explicit instruction. Effective risk is M; the composition no-army override records that instruction. No Review Army is claimed.

## Protocol and packaging sources

Retrieved 2026-10-13: [official server setup](https://modelcontextprotocol.io/docs/develop/build-server). Installed server/client 2.3.1 stdio exports, public transport callbacks/send methods, request context signal (`context.mcpReq.signal`), EOF behavior and read-buffer implementation are inspected and exercised. The wrapper uses one SDK stdio transport and no private SDK method overrides.

No dependency is added or upgraded. The existing CLI bundler automatically includes the new launch module. Tests compare the complete installed SDK server/core LICENSE texts against the generated CLI notices, preserving Apache-2.0/MIT transition and documentation terms. The schema-validator MIT license is retained by the same collector. The client remains test-only. The CLI bundle has no UI framework imports.

The local tarball is installed in an independent consumer directory with spaces. Its executable initializes, lists exactly five tools and successfully calls catalog, search, component, theme and scoped lint operations. Source and executable configuration deliberately throw if evaluated; neither runs. Consumer bytes and directory entries remain unchanged. The installed public manifest has no unpublished workspace dependencies.

## Repository verification

| Check | Actual result |
| --- | --- |
| npm run build:cli | Exit 0 |
| npm test | 3,511 passed, 45 skipped, zero failed: CLI 204, core 166, MCP 68, tokens 93, vibe-test 42, docs 2,938 |
| npx -y node@20.20.2 --test packages/core/test/*.test.mjs packages/cli/test/*.test.mjs packages/mcp/test/*.test.mjs | 437 passed, zero skips/failures |
| node --test --experimental-test-coverage --test-coverage-include=packages/mcp/src/** packages/mcp/test/*.test.mjs | 68 passed; MCP source 99.47% lines, 90.42% branches, 98.21% functions |
| npm run typecheck -w @werewolf-ui/docs | Exit 0 |
| npm run build -w @werewolf-ui/docs | Exit 0 |
| Deslop | Exit 0, 16 .mjs files, zero narrative findings |
| Dynamic language legibility | Exit 0; .mjs has no registered checker |
| Format/lint | Not applicable: no scripts or formatter configuration in this repository. The generic gate incorrectly attempts absent Biome because it detects a worktree; it is not a repository lint failure |
| Whitespace and em-dash checks | No errors in authored code/docs |

Full tests and packed acceptance run on Node 24.19.0. The separate explicit test globs and installed-package acceptance also pass on Node 20.20.2. Existing CI additionally runs on Linux and builds tokens; final PR checks are verified separately against the exact head.

## Limits and review boundary

MCP accepts literal source files only, including .js, .jsx, .ts, .tsx, .mjs and .css. Absolute paths, traversal, directories, globs and symlinks (including ancestors) fail. Percent-encoded names are literal. Reads honor C3 ignore policies; ignored sources do not become checked files. Files and policy reads retain 1-MiB bounds, requests accept at most 500 selections, diagnostics remain bounded to 1,000 and framing is capped at 10 MiB/message. Loader failures and source truncation preserve explicit coverage. Source-only core.lint never reads disk.

EOF has a two-second response-drain deadline followed by at most two seconds for blocked closing/output flushing. Signals close and abort pending SDK requests; protocol cancellation propagates to reads and checks around analysis. Synchronous parsing and theme computation cannot be preempted within one event-loop turn. Confinement reuses C3 path and descriptor checks; it does not claim an OS sandbox or atomic directory-descriptor isolation against an adversarial filesystem changing between every syscall.

Stop before D3 for Joey review. CLI/MCP equivalence and an external configured application client remain D3. Public npm publication, production deployment, native sizing, public token changes, default seed, color math, contrast thresholds and component APIs remain outside D2.
