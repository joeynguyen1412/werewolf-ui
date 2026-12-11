# Private MCP workspace

D1 handlers, schemas, result envelope and server factory shipped in PR #131. D2 stdio launch and scoped reads ship through PR #132. D3 packed equivalence and configured CLI-client documentation shipped in PR #133. The workspace is private and is not a published MCP executable.

`toolHandlers({core, projectRoot, browser})` returns eight asynchronous handlers: `list_components`, `search`, `get_component`, `get_skill_file`, `generate_theme`, `lint`, `check_page` and `operate_page`. `createServer({core, projectRoot, browser, unreleased})` registers those tools except the ones in `UNRELEASED_TOOLS` (`operate_page` for now), all read-only; with `unreleased: true` it registers all eight, with read-only annotations except `operate_page`. `browser` (`{chromium, env}`) is optional and replaces the browser `check_page` finds on its own; tests pass a fake one. The caller supplies an already loaded core. `startStdio({core, projectRoot})` validates and canonicalizes the selected directory before connecting one SDK stdio transport. It returns `{close, closed, projectRoot}`; `closed` resolves to the exit code. Direct path handlers expect the canonical root supplied by startup.

| Tool | Input | Result data |
| --- | --- | --- |
| `list_components` | Optional category, status, cursor and limit | Core summaries and next cursor |
| `search` | Query, optional kind, cursor and limit | Ranked component, token or rule records and next cursor |
| `get_component` | Name | Core spec, files, usage, dependencies, plus installCommand and proposed destinations |
| `get_skill_file` | Optional path | `SKILL.md` and the reference list, or that one skill file |
| `generate_theme` | Seed object with optional accent, gray-tint and radius-base | Unchanged core modes, token maps, artifacts and checks |
| `lint` | Exactly one of files or paths, optional rules | Unchanged source-only core diagnostics, checkedFiles and coverage |
| `check_page` | One `url` on this computer (localhost, *.localhost, 127.0.0.1, ::1) | `screenshotsDir` and four pages (desktop and phone, dark and light), each with its screenshot path and named findings. Uses `packages/cli/src/render-check.mjs` |
| `operate_page` | One `url` on this computer and up to 20 `actions` (`name`, `action`, optional `value`) | `bridge`, the agent bridge snapshot as `controls`, each action's result and the snapshot `after` them, with `busy: true` where the page was still loading after a 5 second wait. Uses `packages/cli/src/page-bridge.mjs` |

`get_component` retains examples in `spec.examples` and API status in both `status` and `spec.status`. File paths identify packaged source. `destinations` describes the default proposed consumer paths, not resolved paths from a consumer configuration. `installCommand` starts with `npx werewolf-ui add`. Unknown names return `WW_COMPONENT` and at most three catalog suggestions.

`lint.files` contains `{path,content}` records. The path is a display label; even an absolute or nonexistent label does not trigger a filesystem read. `lint.paths` selects literal project-relative source files, never directories or globs. Supported extensions are .js, .jsx, .ts, .tsx, .mjs and .css. Traversal, absolute paths, symlinks (including ancestors), invalid extensions and replaced roots fail with WW_PATH. Encoded traversal is treated literally. Reads reuse the shared scanner, including ignore policies, UTF-8 checks, bounded reads and explicit limit coverage. The source-only core remains disk-free. [Connection documentation](../../docs/mcp.md) covers the local process config and client boundary. MCP lint uses packaged default seed choices; CLI lint reads the consumer seed for color suggestions.

All inputs reject unknown fields. Search allows at most 500 characters. Page size defaults to 10 with a maximum of 50. Lint accepts at most 500 files and 1 MiB of UTF-8 content per file; core output retains its 1,000-diagnostic bound and truncation warning. Rule names come from the core rule inventory. Lint findings remain in `data.diagnostics`; `ok` describes tool execution, not a clean lint result or a full runtime accessibility check.

Every result has JSON text and identical `structuredContent`:

```js
{schemaVersion: 1, dataVersion, ok: true, data, diagnostics: []}
{schemaVersion: 1, dataVersion, ok: false, data: null, diagnostics: [diagnostic]}
```

Failures also set `isError: true`. Envelope diagnostics use stable codes, error severity, message, suggestions and `fix: null`. Unexpected exceptions and invalid core output return sanitized `WW_INTERNAL` diagnostics. No raw stack is returned.

The same strict schemas validate direct and protocol calls. Published JSON Schema includes the lint input exclusivity and success/failure envelope invariants. UTF-8 byte size, finite px values and uniqueness of file labels also require runtime checks. The SDK's default tools/call validation produces text-only failures before callbacks and skips output validation on errors. The factory uses the SDK's public request-handler API to route calls through the common validation/envelope boundary, then uses its public result projection API for protocol compatibility. Unknown tool names remain protocol errors.

The installed dependency APIs and Node 20 floor are verified for server/client 2.3.1 and schema validation 4.6.5. Registry metadata labels the SDK Apache-2.0, while its complete installed license retains the Apache-2.0/MIT transition and documentation terms. Full SDK and schema-validator license texts are retained in `THIRD-PARTY-NOTICES.txt`. The client is test-only. D2 bundles the server and schema dependencies into the public CLI. The existing notice collector retains the full installed license texts, including the SDK transition terms. No dependency is upgraded or newly added in D2.

Run from the repository root:

```bash
npm run build:cli
npm test -w @werewolf-ui/mcp
```

Tests exercise pure handlers, limits, errors, every packaged component, and six-tool registration/calls through an in-memory SDK client (`check_page` with a fake browser). They validate actual successful and failed protocol outputs against the listed JSON Schemas. D2 tests also exercise stdio through the bundled CLI and an installed local tarball, root confinement, EOF response flushing, cancellation, signals, broken input/output and bounded cleanup. D3 tests compare actual installed CLI lint reports and persisted theme CSS with stdio results, including every advertised schema. D3 also verifies a separately configured CLI client; persistent desktop/editor registration remains untested.

## Local streaming command

Launch `npx werewolf-ui mcp [--cwd <path>] [--yes] [--json]` from the published alpha (`werewolf-ui` on npm) or a locally installed build. The root defaults to the current directory, may be empty, and does not require init, framework detection or consumer config execution. Theme generation returns artifacts without writing them.

MCP is a streaming exception to CLI JSON formatting: stdout contains protocol JSON only, including when --json is present. Invalid arguments, missing assets and invalid roots fail on stderr before connection. Normal tools preserve the D1 structured result contract. Lint execution success can still contain source errors or partial coverage in data.

EOF drains outstanding responses before closing. The drain deadline is two seconds, followed by at most two seconds for closing/flushing a blocked output stream. Deadline expiry returns exit 1. SIGINT and SIGTERM abort in-flight requests and close normally with exit 0. Protocol cancellation propagates the SDK request signal to scoped reads and checks around analysis; a cancelled request is not answered as successful. Synchronous parsing/theme computation cannot be preempted within one event-loop turn.

Malformed JSON, incomplete EOF frames, invalid UTF-8, invalid protocol messages and broken pipes close with exit 1 and a bounded WW_PROTOCOL stderr diagnostic. Framing is bounded to 10 MiB per protocol message, alongside the tool's 500-file, 1-MiB/file and 1,000-diagnostic bounds. The wrapper validates JSON framing because the installed SDK silently skips syntactically invalid lines and closes stdin before pending responses drain. It uses public transport callbacks and methods only.
