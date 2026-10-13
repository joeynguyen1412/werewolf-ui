# D1 evidence

Scope: pure MCP handlers, input/output schemas, envelope and five-tool server factory. Base: latest `origin/main` at `fd56b73d7340c2bb5f124bd939a584a12eaab712`, verified after fetching on 2026-10-13. PR #129 is merged at that commit. The shared checkout and the C3 worktree are not edited.

## TDD evidence

1. The first handler test fails with `ERR_MODULE_NOT_FOUND` for the missing server module. Expanded invalid-input tests remain red before implementation.
2. Handlers pass after implementation. Theme schema initially rejects the core's string-valued gamut checks; the schema is corrected to retain actual core values. The component response gains an install command because the core spec has no such field.
3. SDK tests fail because serialized envelope invariants are missing and retained notices do not exist. The published JSON Schema gains conditional envelope constraints and lint input exclusivity; complete installed licenses are retained. Both regressions pass.
4. Proposed consumer-destination test fails before mapping is implemented, then passes. Further tests cover all packaged component results, the three search kinds, exact 500-file/1-MiB boundaries, parser failures and the 1,000-diagnostic truncation warning.

The MCP suite has 35 passing tests with zero skips or failures. Protocol tests use the installed SDK client and in-memory transport, with deadlines and cleanup. They validate actual outputs using the schemas returned by tools/list and verify stable structured validation/operational errors. This is D1 registration and call coverage, not D2 stdio coverage.

## Dependency verification

Retrieved 2026-10-13: [official server setup](https://modelcontextprotocol.io/docs/develop/build-server), [official SDK repository](https://github.com/modelcontextprotocol/typescript-sdk), and registry metadata for [server 2.3.1](https://registry.npmjs.org/@modelcontextprotocol%2fserver/2.3.1), [client 2.3.1](https://registry.npmjs.org/@modelcontextprotocol%2fclient/2.3.1) and [schema validator 4.6.5](https://registry.npmjs.org/zod/4.6.5).

Installed entry points, registerTool, public request-handler/result-projection APIs, in-memory transport and client calls are inspected and exercised. SDK metadata requires Node >=20. Complete installed SDK licenses retain Apache-2.0 and earlier MIT contributions; schema validation is MIT. Exact license text retention is tested. New dependencies are confined to the private workspace; no existing dependency is upgraded.

## Review boundary

Latest main advances through PR #130 to `041aba3` during D1. The owned branch merges that commit and reruns the full suite and docs checks before the final PR head. Upstream home-page changes are retained.

Inline self-review follows Joey's no-dispatch instruction. No subagent, reviewer or Review Army is called. Risk is M because this adds MCP contracts; the composition no-army override reflects the explicit inline instruction.

Paths input returns WW_UNAVAILABLE. Project-root startup validation, disk reads, cancellation, transport lifecycle and CLI MCP launch remain D2. Packed CLI/MCP equivalence and a real configured client remain D3. npm publication, production deployment, native sizing, default seed, public tokens, color math, contrast thresholds and component APIs are outside D1.

## Repository verification

| Check | Actual result |
| --- | --- |
| `npm run build:cli` | Exit 0, catalog and unchanged public CLI bundle built |
| `npm test` | 3,470 passed, 45 skipped, zero failed: CLI 196, core 166, MCP 35, tokens 93, vibe-test 42, docs 2,938 |
| `npx -y node@20.20.2 --test packages/core/test/*.test.mjs packages/cli/test/*.test.mjs packages/mcp/test/*.test.mjs` | 396 passed, zero skips/failures |
| `npm run typecheck -w @werewolf-ui/docs` | Exit 0 |
| `npm run build -w @werewolf-ui/docs` | Exit 0 |
| Deslop | Exit 0, ten .mjs files, zero narrative findings |
| Dynamic language legibility | Exit 0, .mjs has no registered checker |
| Format/lint | Not applicable: no scripts or formatter configuration in this repository |
| Composition | Effective M; no-army override follows Joey's explicit inline-only instruction |
| Whitespace/em-dash checks | No errors or new em dashes in authored code/docs |

The full suite runs on Node 24.19.0. Installed SDK licenses are retained verbatim, including their own punctuation. No external MCP client or stdio executable is claimed as verified.
