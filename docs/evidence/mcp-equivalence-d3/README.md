# D3 evidence

Scope: packed CLI/protocol lint comparisons, generated theme data and persisted CSS comparisons, client-neutral connection documentation and one separately configured compatible CLI client. Base: freshly fetched origin/main at `a98d6aebee13abd1eb1692fbc73fe03c17ebe860`. PR #132 is verified merged on 2026-10-13. The owned D3 worktree leaves the shared checkout and old worktrees untouched. D3 is pending review; stop before E1.

## Red/green and review

- The equivalence suite installs an actual npm tarball outside the repository, in a directory with spaces. It invokes the installed CLI subprocess and an SDK stdio client against that same installed executable, rather than comparing only handlers.
- A real red case combines a truncated core report with an oversized disk file. CLI and MCP preserve the same findings and coverage but emit different final WW_TRUNCATED messages. Aligning the MCP adapter with the CLI's counted message makes the complete diagnostic arrays agree. The 1,000-diagnostic cap, ordering, schema and source-only core are unchanged.
- A deliberate, schema-valid adapter mutation increments staticSites. The equivalence suite exits 1 with 9 failures out of its then 12 tests, including installed CLI/protocol comparisons. Restoring the adapter returns 12 passes. The final suite adds a consumer-seed boundary case and reports 13 passes. The mutation is not committed.
- Lint comparisons cover clean source, violations, dynamic styles, parser failure, CSS, BOM/CRLF/astral locations, rule filters, ignored files, invalid UTF-8, oversized reads, selection order and truncation. Reports include exact diagnostic messages, ranges, offsets, suggestions, fixes, checked files, coverage and data version. Only CLI envelope/write metadata is projected away.
- Three seeds cover packaged neutral defaults, the violet fixture and an adjusted chromatic accent with full gray tint and pill radius. MCP data equals the installed core's complete result, including checks. The CLI's persisted CSS equals the whole MCP artifact byte for byte. An independent CSS parse compares both token maps and touch overrides, excluding internal CSS shadow helper variables. MCP preserves the existing consumer seed and CSS.
- Every advertised input/output schema is compared with the existing D1 schema, and actual protocol results are validated against the advertised output schemas. Text content equals structuredContent. Exactly five tools remain registered.
- Inline layered self-review covers representation boundaries, pure core behavior, installed packaging, root confinement, limits, no source/config execution, subprocess cleanup and documentation status. Docs assertions that still described merged C3/MCP behavior as planned are updated to require the local server, explicit root, stderr/protocol split and unpublished-package status. No check is removed or threshold lowered.

No subagent, reviewer or Review Army is dispatched, as Joey explicitly requested. Effective risk is M. The composition no-army override records that instruction; no Review Army is claimed. No dependency is added or upgraded, and existing bundle notices remain covered by the packed tests.

## Independent configured client

Retrieved 2026-10-13: [official CLI-client documentation](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/cli) and [read-only session configuration](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/configuration). The reference protocol CLI client is version 2.10.1, executed separately from the repository's SDK test client. It runs on Node 24.21.0. Its Node floor is separate from the server's verified Node 20 floor.

The owner-authorized local connection uses an installed tarball and a temporary, read-only session config. No existing desktop/editor configuration or unrelated application setting is changed:

```json
{
  "mcpServers": {
    "werewolf": {
      "command": "npx",
      "args": ["--no-install", "werewolf-ui", "mcp", "--cwd", "/absolute/path/to/app"],
      "cwd": "/absolute/path/to/app"
    }
  }
}
```

After installing the locally built tarball in that app, save this config to a new session-only file and replace the paths. Reproduce initialization, listing and a tool call with the pinned client dependency:

```bash
npm exec --yes --package=@modelcontextprotocol/inspector@2.10.1 -- mcp-inspector --cli --config /absolute/path/to/session-mcp.json --server werewolf --method initialize --format json
npm exec --yes --package=@modelcontextprotocol/inspector@2.10.1 -- mcp-inspector --cli --config /absolute/path/to/session-mcp.json --server werewolf --method tools/list --format json
npm exec --yes --package=@modelcontextprotocol/inspector@2.10.1 -- mcp-inspector --cli --config /absolute/path/to/session-mcp.json --server werewolf --method tools/call --tool-name get_component --tool-args-json '{"name":"button"}' --format json
```

Initialization negotiates protocol 2025-11-25. Listing returns exactly five names. All five tools succeed; lint works both for scoped disk files and submitted content with a nonexistent relative display label. Escaping disk paths return WW_PATH; the client exits 5 for that tool failure. Successful client calls exit 0. Tool text and structuredContent agree. The session config remains byte-identical. A recursive SHA-256 snapshot, including installed package files and symlink targets, verifies that consumer contents remain unchanged.

[client-summary.json](client-summary.json) retains the client/server versions, inputs, exit codes, diagnostic codes and structured-result hashes, without machine-specific paths or raw source/artifact dumps. The full protocol payloads remain in the temporary local evidence directory. Persistent desktop/editor registration is untested; this evidence claims a real configured CLI client only. No public npm package availability is implied.

## Repository verification

| Check | Actual result |
| --- | --- |
| npm run build:cli | Exit 0 |
| npm test | 3,524 passed, 45 skipped, zero failed: CLI 204, core 166, MCP 81, tokens 93, vibe-test 42, docs 2,938 |
| Equivalence suite | 13 passed, zero failed/skipped |
| npx -y node@20.20.2 --test packages/core/test/*.test.mjs packages/cli/test/*.test.mjs packages/mcp/test/*.test.mjs | 450 passed, zero failed/skipped |
| node --test --experimental-test-coverage --test-coverage-include=packages/mcp/src/** packages/mcp/test/*.test.mjs | 81 passed; MCP source 99.47% lines, 90.42% branches |
| npm run typecheck -w @werewolf-ui/docs | Exit 0 |
| npm run build -w @werewolf-ui/docs | Exit 0 |
| npm run build:tokens | Exit 0 |
| Deslop and dynamic legibility | Exit 0; TypeScript checks apply to installation docs/tests, .mjs has no registered legibility checker |
| Format/lint | Not applicable: no project scripts or formatter configuration |
| Whitespace and authored em-dash checks | No errors |

Full verification runs on Node 24.21.0, with an additional explicit Node 20.20.2 core/CLI/MCP run. The coverage suite includes installed tarball comparisons. Final-head CI and Ready Preview are checked separately after creating the draft PR.

## Input and release boundaries

CLI theme returns file-write metadata, not token maps. Its artifact bytes and independently parsed maps are compared with MCP; the CLI envelope is not claimed to equal the MCP envelope. MCP generates without persistence.

MCP lint has no seed parameter and does not read a consumer seed; it uses packaged defaults. CLI lint reads a present consumer seed. A dedicated packed regression proves that custom-theme color suggestions can differ while each adapter matches its actual core inputs. Equivalence claims apply to identical source with default seed/default rules, rather than unlike seed inputs. No new schema field or additional consumer configuration read is introduced to hide that boundary. MCP has no fixes; CLI repairs remain a separate explicit command.

Native sizing and export, docs command, publication, production deployment, wider OS/package-manager/client matrices, public tokens, default seed, color math, thresholds and component APIs remain outside D3. Joey merges after review; agents never merge this PR. The coordinator starts the next numbered task in a fresh chat only after Joey merges.
