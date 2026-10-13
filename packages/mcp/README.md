# Private MCP workspace

D1 implements pure handlers, schemas, a result envelope and a server factory. It is pending review. The workspace is private and is not a published MCP executable.

`toolHandlers({core, projectRoot})` returns five asynchronous handlers: `list_components`, `search`, `get_component`, `generate_theme` and `lint`. `createServer({core, projectRoot})` registers exactly those tools with read-only annotations. The caller supplies an already loaded core. D1 does not connect a transport or inspect a project root; `projectRoot` is reserved for D2 startup and scoped reads.

| Tool | Input | Result data |
| --- | --- | --- |
| `list_components` | Optional category, status, cursor and limit | Core summaries and next cursor |
| `search` | Query, optional kind, cursor and limit | Ranked component, token or rule records and next cursor |
| `get_component` | Name | Core spec, files, usage, dependencies and rules, plus installCommand and proposed destinations |
| `generate_theme` | Seed object with optional accent, gray-tint and radius-base | Unchanged core modes, token maps, artifacts and checks |
| `lint` | Exactly one of files or paths, optional rules | Unchanged source-only core diagnostics, checkedFiles and coverage |

`get_component` retains examples in `spec.examples` and API status in both `status` and `spec.status`. File paths identify packaged source. `destinations` describes the default proposed consumer paths, not resolved paths from a consumer configuration. `installCommand` starts with `npx werewolf-ui add`. Unknown names return `WW_COMPONENT` and at most three catalog suggestions.

`lint.files` contains `{path,content}` records. The path is a display label; even an absolute or nonexistent label does not trigger a filesystem read. Valid `lint.paths` requests return `WW_UNAVAILABLE` in D1. Root canonicalization, confinement, cancellation, file loading, stdio lifecycle and `npx werewolf-ui mcp` remain planned for D2. CLI/protocol equivalence and client connection documentation remain planned for D3.

All inputs reject unknown fields. Search allows at most 500 characters. Page size defaults to 10 with a maximum of 50. Lint accepts at most 500 files and 1 MiB of UTF-8 content per file; core output retains its 1,000-diagnostic bound and truncation warning. Rule names come from the core rule inventory. Lint findings remain in `data.diagnostics`; `ok` describes tool execution, not a clean lint result or a full runtime accessibility check.

Every result has JSON text and identical `structuredContent`:

```js
{schemaVersion: 1, dataVersion, ok: true, data, diagnostics: []}
{schemaVersion: 1, dataVersion, ok: false, data: null, diagnostics: [diagnostic]}
```

Failures also set `isError: true`. Envelope diagnostics use stable codes, error severity, message, suggestions and `fix: null`. Unexpected exceptions and invalid core output return sanitized `WW_INTERNAL` diagnostics. No raw stack is returned.

The same strict schemas validate direct and protocol calls. Published JSON Schema includes the lint input exclusivity and success/failure envelope invariants. UTF-8 byte size, finite px values and uniqueness of file labels also require runtime checks. The SDK's default tools/call validation produces text-only failures before callbacks and skips output validation on errors. The factory uses the SDK's public request-handler API to route calls through the common validation/envelope boundary, then uses its public result projection API for protocol compatibility. Unknown tool names remain protocol errors.

The installed dependency APIs and Node 20 floor are verified for server/client 2.3.1 and schema validation 4.6.5. Registry metadata labels the SDK Apache-2.0, while its complete installed license retains the Apache-2.0/MIT transition and documentation terms. Full SDK and schema-validator license texts are retained in `THIRD-PARTY-NOTICES.txt`. The client is test-only. D1 does not add these dependencies to the public CLI bundle; D2/E3 packaging must preserve notices for the final bundled graph.

Run from the repository root:

```bash
npm run build:cli
npm test -w @werewolf-ui/mcp
```

Tests exercise pure handlers, limits, errors, every packaged component, and five-tool registration/calls through an in-memory SDK client. They validate actual successful and failed protocol outputs against the listed JSON Schemas. They do not claim stdio, disk confinement, packed MCP or an external client connection.
