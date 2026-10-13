# MCP and release implementation plan

> For agentic workers: use inline finishing-execution, one task and review at a time. Consume reviewed A-C interfaces. D1 shipped through PR #131. D2 shipped through PR #132; D3 shipped through PR #133. E1 shipped through PR #134; E2 shipped through PR #135. Joey authorizes E3 on 2026-10-13; it shipped through PR #136. The publish workflow shipped through PRs #139 and #140, and `werewolf-ui@0.1.0-alpha.0` was published on 2026-10-13. All tasks in this plan are complete.

**Goal:** expose five consistent local MCP tools and complete the CLI release candidate with packed-consumer evidence.

**Architecture:** private MCP workspace calls the same catalog/theme/lint core as the CLI. `npx werewolf-ui mcp` starts a stdio process with one explicitly scoped project root. The public package bundles the internal workspaces and their data; application dependency installation remains the CLI's responsibility.

**Tech stack:** ESM, Node.js 20+, `node:test`, protocol SDK and schema validation. Proposed dependencies: `@modelcontextprotocol/server` 2.3.1 and test-only `@modelcontextprotocol/client` 2.3.1 (Apache-2.0), `zod` 4.6.5 (MIT). Metadata and export entry points were checked 2026-10-11 at https://registry.npmjs.org/@modelcontextprotocol%2fserver/2.3.1, https://registry.npmjs.org/@modelcontextprotocol%2fclient/2.3.1 and https://registry.npmjs.org/zod/4.6.5. Check their retained notices before adding them. Do not substitute old SDK import paths without rechecking the selected version.

## Global constraints

All [parent plan](2026-10-11-cli-mcp.md) constraints apply. Exactly five tools, no arbitrary shell tool, no install tool, no filesystem-write tool. MCP lint can read submitted source or files within the launch root; theme generation returns content and never persists seed/output. Logs go to stderr. Catalog/rules are data, not executable instructions from a remote source.

## Protocol source verification

Official setup documentation: https://modelcontextprotocol.io/docs/develop/build-server, read 2026-10-11. Its server entry point is `@modelcontextprotocol/server`, its stdio entry is `@modelcontextprotocol/server/stdio`, and `registerTool` uses a schema object. Never log through `console.log` in the stdio process. Use the selected SDK's installed types and tests to confirm client/result APIs during D1 instead of assuming a different major version's surface.

No hosted service, external API price, API key or entitlement is required. Public npm publication depends on owner access and explicit approval in E3.

## Files and shared interfaces

Create:

- `packages/mcp/package.json`, `packages/mcp/src/{server,schemas,result,project-files}.mjs`.
- `packages/mcp/src/tools/{list-components,search,get-component,generate-theme,lint}.mjs`.
- `packages/mcp/test/{tools,stdio,path-policy,equivalence}.test.mjs`.
- `packages/cli/src/commands/{mcp,tokens-build,docs}.mjs`.
- `packages/cli/test/{mcp-command,tokens-build,docs,release}.test.mjs`.
- `packages/cli/test/fixtures/consumers/{next,vite}/` with app manifests, CSS, compiler configs and a page using installed controls.
- `packages/cli/scripts/test-consumers.mjs` and `packages/cli/README.md`.
- `docs/cli.md`, `docs/mcp.md`, `docs/release.md`.

Modify CLI build/dispatch/package manifest, core exports where needed, root scripts, `.github/workflows/ci.yml`, docs installation content and status records only after the corresponding code exists.

```js
// Documented interfaces, not executable JavaScript.
createServer({core,projectRoot}) -> McpServer
toolHandlers({core,projectRoot}) -> {
  list_components(args), search(args), get_component(args),
  generate_theme(args), lint(args)
}
// Every handler returns Promise<ToolResult>.
// Successful tools have content plus structuredContent matching output schemas.
// Operational errors return isError:true and a stable Werewolf diagnostic.
startStdio({core,projectRoot}) -> Promise<{close()}>
```

`projectRoot` is canonicalized at startup and cannot be replaced by per-tool input. Startup requires an explicit `--cwd` or uses the process cwd with clear documentation. An absent/invalid root fails before connecting. Catalog discovery can run in an empty existing directory; it does not require an initialized project.

## Tool contracts

| Tool | Input | Output | Effects |
| --- | --- | --- | --- |
| `list_components` | Optional category/status/cursor/limit | Versioned summaries and nextCursor | Read package catalog |
| `search` | query, optional kind/cursor/limit | Ranked component/token/rule records and nextCursor | Read package catalog |
| `get_component` | name | Spec, source, usage, dependencies, examples and design rules | Read package catalog |
| `generate_theme` | seed choices | Modes, artifacts, checks and dataVersion | Pure computation |
| `lint` | Exactly one of files or paths; optional rule filter | Diagnostics, coverage and checkedFiles | Supplied content or scoped reads |

`files` is an array of `{path,content}` where path is a display label, not a request to read disk. `paths` is an array of project-relative paths with extensions supported by C1. No glob input in MCP v1. Limits match the core: 1 MiB per file, 500 files, 1,000 diagnostics. Search query maximum 500 characters, limit default 10 and maximum 50. Reject unknown fields and mutually exclusive inputs rather than ignoring them.

Read-only annotations apply to all five tools. Do not use protocol annotations as a substitute for actual root confinement. `get_component` reports the current draft API status and install command, never fabricated production stability.

## Task D1: Pure tool handlers and schemas

**Files:** create MCP workspace manifest, schemas/result/server and five tool modules; create `packages/mcp/test/tools.test.mjs`.

**Consumes:** core catalog/theme/lint contracts and the selected protocol SDK.

**Produces:** factory, handlers, input/output schemas and exactly five registered tools.

Keep one handler per file. Each validates input through the same schema exposed to the protocol and maps operational errors into stable structured diagnostics. Text content is a concise serialized view of the structured result, not a competing data model. Return both according to the selected SDK's supported output-schema contract.

Register only the five names in the table; do not advertise unavailable commands. Source paths in get_component identify packaged source and proposed consumer destinations, not absolute author-worktree paths. Missing names include a small bounded set of possible component names and the error code `WW_COMPONENT`.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../core/src/index.mjs';
import { toolHandlers } from '../src/server.mjs';

test('MCP handlers expose exactly the catalog/theme/lint tool set', async () => {
  const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
  const handlers = toolHandlers({ core, projectRoot: process.cwd() });
  assert.deepEqual(Object.keys(handlers).sort(), ['generate_theme', 'get_component', 'lint', 'list_components', 'search']);
  const found = await handlers.get_component({ name: 'button' });
  assert.equal(found.structuredContent.data.spec.name, 'button');
  const missing = await handlers.get_component({ name: 'not-a-component' });
  assert.equal(missing.isError, true);
  assert.equal(missing.structuredContent.diagnostics[0].code, 'WW_COMPONENT');
});
```

Success `structuredContent` uses `{schemaVersion:1,dataVersion,ok:true,data,diagnostics:[]}`. Failure uses `ok:false,data:null,diagnostics:[...]`. This shares core diagnostic shapes but is not the CLI command envelope. Tool output schemas accept both variants. Integration tests also validate output schemas against actual tool results.

- [x] Add the failing test and input cases for limits, unknown fields, bad seed, stale cursor and mutually exclusive lint input. Run `npm test -w @werewolf-ui/mcp -- test/tools.test.mjs`.
- [x] Implement handlers and server registration with the selected installed SDK; keep full core computation outside transport modules.
- [x] Test all five successful handlers and error paths without spawning subprocesses.
- [x] Require MCP/core suites pass and commit `feat(mcp): expose five validated core tools`.

**D1 implementation note (2026-10-13):** SDK/schema pins and installed entry points are verified. Valid paths input returns `WW_UNAVAILABLE` until D2; no disk read or success stub is introduced. The SDK public request-handler API preserves structured validation errors, and result projection preserves its protocol mapping. Examples remain in `spec.examples`; proposed default destinations and an install command augment the unchanged core component record. [Evidence](../evidence/mcp-handlers-d1/README.md). Stop before D2 for review.

## Task D2: stdio lifecycle, CLI launch and root-confined reads

**Files:** create startStdio/project-files modules and CLI mcp command; create stdio/path-policy/launch tests; modify CLI bundling.

**Consumes:** D1 factory, core root-confinement helpers from B1/C3 and configured project root.

**Produces:** `npx werewolf-ui mcp [--cwd path]`, a functioning local server and lifecycle cleanup.

Protocol stdout takes precedence over the common CLI JSON formatter: on a valid MCP launch, `--json` is accepted but stdout remains protocol traffic, not a command envelope. Startup/argument failures before connection use stderr diagnostics and process exit codes. Document this explicit streaming-command exception in CLI help and tests.

Canonicalize root once; for each disk input resolve its actual path under that root. Reject absolute paths, traversal and escaping symlinks. Display relative paths in results. Read with file/size limits and cancellation; never execute consumer code or return arbitrary configuration contents. Content-supplied lint does not touch the filesystem.

Use one SDK stdio transport. Connect after assets and root validate. On EOF, SIGINT or SIGTERM close transport/server resources and terminate without hanging. Do not inject welcome banners or JSON status envelopes into stdout. CLI dispatch must avoid loading UI frameworks for MCP startup.

**Raw protocol smoke test starting point:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

test('server stdout contains protocol JSON and no startup banner', {timeout:15000}, async t => {
  const entry = new URL('../../cli/dist/cli.mjs', import.meta.url);
  const child = spawn(process.execPath, [fileURLToPath(entry), 'mcp', '--cwd', process.cwd()], { stdio: ['pipe', 'pipe', 'pipe'] });
  t.after(() => { if (child.exitCode === null) child.kill('SIGTERM'); });
  let stdout = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stdin.end(JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'werewolf-test',version:'1'}}}) + '\n');
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
  const messages = stdout.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  assert.ok(messages.some(message => message.id === 1 && message.result));
});
```

Use the SDK client for substantive integration tests, with a deadline and `t.after` cleanup. Keep stdin open through initialization, notification, tools/list and calls. The smoke test's EOF case must flush its response before exit; add a failing regression if lifecycle drops it. SDK negotiation may select a different protocol version; do not hardcode that the negotiated version equals the requested version.

Add path tests for `../outside.tsx`, absolute paths, encoded traversal strings treated literally, escaping symlinks, invalid extensions and size limits. Confirm supplied content never attempts to read its display path. Add clean SIGTERM and broken-input tests.

- [x] Add failures and run `npm run build -w werewolf-ui`, then `npm test -w @werewolf-ui/mcp -- test/stdio.test.mjs test/path-policy.test.mjs` and CLI launch tests.
- [x] Implement lifecycle and scoped reads; propagate cancellation and stable errors without raw stacks in normal tool content.
- [x] Require SDK initialization, exact tools/list, successful calls and clean shutdown from the bundled CLI.
- [x] Commit `feat(mcp): launch local stdio server with scoped file access`.

**D2 implementation note (2026-10-13):** Uses the installed SDK stdio entry and public callbacks, with explicit EOF draining and bounded cleanup. Scoped file reads retain C3 diagnostics and coverage; supplied content stays disk-free. CLI streaming stdout and bundled/installed SDK calls are exercised. [Evidence](../evidence/mcp-stdio-d2/README.md). Stop before D3 for Joey review.

## Task D3: CLI/MCP equivalence and real client documentation

**Files:** create `packages/mcp/test/equivalence.test.mjs`, `docs/mcp.md`; modify package README, relevant installation docs, status and decision records.

**Consumes:** packed executable, CLI JSON generation/lint outputs and actual protocol tool results.

**Produces:** documented connection snippet, schema-equivalence evidence and draft PR D.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../core/src/index.mjs';
import { toolHandlers } from '../src/server.mjs';

test('MCP returns the identical lint result for submitted source', async () => {
  const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
  const files = [{path:'src/App.tsx',content:'export const App = () => <div className="p-4" />;'}];
  const direct = await core.lint({files,options:{}});
  const result = await toolHandlers({core,projectRoot:process.cwd()}).lint({files});
  assert.deepEqual(result.structuredContent.data, direct);
});
```

In addition to the direct test, invoke the packed CLI and SDK-connected server on the same fixture/seed. Compare diagnostic arrays, coverage, token maps and artifacts, excluding CLI envelope command fields. A direct handler test alone is not transport coverage.

Connection docs show the client-neutral process config:

```json
{
  "command": "npx",
  "args": ["--yes", "werewolf-ui@0.1.0-alpha.0", "mcp", "--cwd", "/absolute/path/to/app"]
}
```

`0.1.0-alpha.0` is the proposed first alpha version, not an existing published release. Confirm availability in E3 and substitute the actual approved release version in shipped documentation. The planning example is not runnable until publication. Document configured root, five tool examples, stderr logging, offline catalog, draft APIs and read-only effects. Check one actual compatible client connection with owner-approved local configuration, without changing unrelated application settings automatically.

- [x] Add equivalence tests; run `npm test -w @werewolf-ui/mcp -- test/equivalence.test.mjs` and require failure for a deliberately altered adapter result before fixing it.
- [x] Correct mapping until packed CLI/protocol outputs agree and protocol schemas validate.
- [x] Run MCP/CLI/core suites, `npm test`, docs typecheck/build and whitespace checks. Record actual counts and any client verification limitation.
- [x] Commit `docs(mcp): document local tools and verify CLI equivalence`; open draft PR D (merged as [#133](https://github.com/joeynguyen1412/werewolf-ui/pull/133)).

## Task E1: Platform-selective token command and native sizing decision

**Files:** create CLI tokens-build module/test; modify core build writer, native writer tests and token docs as required by the recorded decision. Append accepted native sizing to `docs/DECISIONS.md` and update DESIGN.md together if semantics change.

**Consumes:** A3 writer, explicit platform/out arguments, project seed and Joey's native sizing decision.

**Produces:** `npx werewolf-ui tokens build --platform web|ios|android --out path`, default platform web. The command does not update the seed.

Pre-implementation gate: current native output uses mouse element heights. Do not silently ship this as touch-ready. Confirm the native output policy with Joey, record it, then write exact expected native-value tests from that decision. This gate is limited to E1; it does not stop reviewed A-D work.

Resolve output under explicit cwd, honor output conflicts and stage generated artifacts. Reject platform typos before touching files. Emit JSON artifact manifest through the standard CLI envelope. A successful platform export does not imply native component availability.

**Starting command test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';

test('invalid platform fails before writing output', async t => {
  const app = await consumer(t, {framework:'vite'});
  const core = await createCore({dataUrl:new URL('../../core/data/manifest.json',import.meta.url)});
  const io = {cwd:app.root,core,isTTY:false};
  await runCli(['init','--yes'],io);
  const result = await runCli(['tokens','build','--platform','desktop','--out','export','--json'],io);
  assert.equal(result.exitCode,2);
  assert.equal(result.result.diagnostics[0].code,'WW_PLATFORM');
  await assert.rejects(app.read('export/web/tailwind.css'));
});
```

- [x] Record the native decision before changing output semantics. Add writer tests asserting exact decided values, units and chart palette.
- [x] Add the failing command test and tests that selected platforms exclude unselected output directories.
- [x] Implement command routing and staged export. Run `npm test -w werewolf-ui -- test/tokens-build.test.mjs`, core writer tests and the full token suite.
- [x] Compare generated Swift/Kotlin/CSS/JSON with established format contracts and preserve contrast checks.
- [x] Commit `feat(cli): export tokens by platform` with the native decision reference.

**E1 implementation note (2026-10-13, shipped in #134):** Joey explicitly selects native touch values including input text 16, recorded in the decision log before native changes. The CLI reuses supported initialized app detection and the existing staged transaction; private core renderTokens avoids direct consumer writes during generation. CSS/JSON retain their established contracts, and native snapshot tests permit only the five approved constants to differ. [E1 evidence](../evidence/token-export-e1/README.md) and [implementation choices](2026-10-13-token-export-choices.md) record checks and boundaries. E2 ships separately in #135.

## Task E2: Docs command, complete command help and current status

**Files:** create CLI docs module/test, `docs/cli.md`; modify shared site origin, CLI README, installation docs, root README and relevant AGENTS.md rows.

**Consumes:** versioned docs origin, implemented command handlers and IO adapters.

**Produces:** `npx werewolf-ui docs [component]`, complete help, English machine error catalog and accurate installation docs.

Known component names map to `/components/<name>`; no name maps to `/docs/installation`. Use the origin shipped in current core data. In JSON/non-TTY mode return `{url}` without opening a browser. Interactive mode may open it through an injected platform adapter using an argument array, with fallback to displaying the URL if opening fails. Do not treat a browser-open failure as an invalid URL or a successful launch.

Document all commands, options, exit codes, seed restrictions, compatibility matrix, conflict behavior, limitations and the MCP streaming-output exception. Remove temporary install-command/schema naming exceptions only after all existing affected public docs/registry output are migrated and tests pass; do not break working registry consumers merely to remove a test exception.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';

test('docs JSON returns a known component URL without opening a browser', async () => {
  const core = await createCore({dataUrl:new URL('../../core/data/manifest.json',import.meta.url)});
  let opened = false;
  const result = await runCli(['docs','button','--json'],{cwd:process.cwd(),core,isTTY:false,openUrl:async()=>{opened=true;}});
  assert.equal(result.exitCode,0);
  assert.match(result.result.data.url,/\/components\/button$/);
  assert.equal(opened,false);
});
```

- [x] Add failing docs/help/unknown-name/open-failure tests. Run `npm test -w werewolf-ui -- test/docs.test.mjs`.
- [x] Implement docs URL/launch behavior; finish help and option validation for every command.
- [x] Run targeted tests and full CLI suite; check every copyable command starts with `npx werewolf-ui`.
- [x] Update shipped/planned rows only from actual merged behavior; commit `docs(cli): document complete command and compatibility contracts`.

## Task E3: Packed release candidate, consumer matrix and publication handoff

**Files:** create real consumer fixtures, consumer harness, release test and `docs/release.md`; modify package build/allowlist/root scripts and CI. Include license notice files for bundled dependencies.

**Consumes:** completed A-E2 code, versioned package data and owner access. No registry source or public token change is authorized just to make an installer pass.

**Produces:** tested local tarball, CI release-candidate gate and a reviewable publication checklist. Publication remains a separate owner-authorized action.

The consumer harness builds and packs locally, installs that exact tarball into temporary fixtures and invokes the installed binary via its absolute path. Do not run the development entry or resolve a public package with the same name. It records package version, node version, fixture, commands and test/build results. It cleans only directories it created.

For both layouts: install application dependencies, init, add button/input/dialog, customize theme, build and render a small screen, rerun init/add, edit a component and verify conflict preservation, lint bad code, safely fix and repeat. Check CSS-generated classes, keyboard focus and dialog focus return. Confirm no absolute checkout paths or private-workspace dependencies appear in the tarball. Run MCP initialization and five-tool calls from the installed package.

CI: preserve existing repository test/typecheck/docs-build/token-build checks. Add root `build:cli` and `test:consumers` scripts; run `build:cli` before `npm test` so core and transport tests have generated data and executables. Use Node 20 for the existing floor and Node 24 for the second compatibility job; verify other declared Node majors before broad claims. Add OS path/process tests on Windows and Linux. Package-manager adapters all have focused mocked tests; real smoke jobs exercise npm, pnpm, yarn and bun on a supported fixture with recorded versions and install commands. A manager not exercised must be marked unverified, not fully supported.

**Release test starting point:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { packedConsumer } from './helpers/packed.mjs';

test('installed tarball preserves custom theme after adding a second component', async t => {
  const app = await packedConsumer(t,{framework:'vite'});
  assert.equal((await app.cli(['init','--yes','--json'])).exitCode,0);
  assert.equal((await app.cli(['theme','--accent','#7c5cff','--yes','--json'])).exitCode,0);
  const themed = await app.read('styles/werewolf.css');
  assert.equal((await app.cli(['add','button','--yes','--json'])).exitCode,0);
  assert.equal((await app.cli(['add','dialog','--yes','--json'])).exitCode,0);
  assert.equal(await app.read('styles/werewolf.css'),themed);
  assert.equal((await app.build()).exitCode,0);
});
```

Define `packedConsumer` to pack/install/build the real fixture and expose `{cli(args),read(path),build()}` with isolated cleanup and bounded subprocess deadlines. These helpers produce actual process results, not simulated success objects.

- [x] Add the tarball tests and real fixture pages, then run `npm run build:cli` and `npm run test:consumers`; require failures before closing remaining packaging/integration gaps.
- [x] Check package contents with `npm pack --dry-run --json -w werewolf-ui`; allow only executables, data, README and license notices. Verify no unpublished workspace dependencies in public metadata.
- [x] Run `npm test`, docs typecheck/build, token build, packed-consumer and MCP transport checks. Record actual totals, skips and matrix limitations. Check `git diff --check` and em-dash absence.
- [x] Review all feature branch changes, rerun checks affected by fixes, and open draft PR E with pass counts, dependency licenses and `Do not merge before Chief of Staff review`. E3 shipped through [PR #136](https://github.com/joeynguyen1412/werewolf-ui/pull/136), merge commit `4bb8398d34906e6609b0feedb583beb8c94300b2`. Final head `72f0384` passes all nine CI jobs, including both Windows consumer jobs.
- [x] Verify npm package-name availability and owner authentication using read-only commands. Prepare version, provenance, package access and changelog for owner review; do not run publish without explicit authorization. Checks find an existing 0.0.0 package, no alpha.0 version and E401 authentication; access remains unverified and private stays true.
- [x] After owner approval, publish the reviewed artifact and verify a clean public install of the released version. Record the actual version and replace documentation's illustrative version label with it. Joey approves version `0.1.0-alpha.0`, tag `alpha` then `latest`, public access, the changelog and staged trusted publishing on 2026-10-13. The workflow from #139 and #140 stages the gate-tested tarball, Joey approves it with two-factor authentication, and `0.1.0-alpha.0` is published at 17:07:30 UTC with `latest` and `alpha` and `0.0.0` deprecated. A clean public install passes; see the [publication record](../release.md#publication-record).

## Completion boundary

Code implementation can be complete with a tested local release candidate while publication remains explicitly pending. Do not claim a public release before verifying it. Do not close the native export milestone without its recorded sizing decision. Keep all API status and compatibility claims tied to actual evidence.
