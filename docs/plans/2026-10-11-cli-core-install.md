# Portable core and installation alpha implementation plan

> For agentic workers: execute inline, one task and one review at a time. A1-A3 and B1 are merged; B2 is authorized and implemented in the current PR, pending review. B3 and later tasks remain planned. The checkboxes retain the planned procedure; execution evidence is recorded below.

**Goal:** deliver a locally packed CLI whose `init`, `add` and `theme` commands work outside the Werewolf repository.

**Execution status (2026-10-11):** A1 shipped in [PR #117](https://github.com/joeynguyen1412/werewolf-ui/pull/117), merge `b844166cd262465e6fb50bff97c6193f259fd9f9`. A2 shipped in [PR #118](https://github.com/joeynguyen1412/werewolf-ui/pull/118), merge `388d6b17aec5252ab15bd0a3982083cd275a55bf`. A3 shipped in [PR #119](https://github.com/joeynguyen1412/werewolf-ui/pull/119), merge `55c305454b0dc17c3768fd587f5320fc518f8eb2`. B1 shipped in [PR #120](https://github.com/joeynguyen1412/werewolf-ui/pull/120), merge `4d20f850b7a95d3b7f733447a947a31e88236f6a`. Joey authorized B2 after that merge. B2 is implemented in the current PR, pending review. B3 and later tasks remain planned.

**Architecture:** versioned assets feed a private core; a project detector and deterministic write planner adapt source to a consumer app. The CLI owns terminal interaction and package-manager execution. Token calculation remains in the existing engine.

**Tech stack:** ESM JavaScript, Node.js 20+, npm workspaces and `node:test`. Dependency manifests may add `esbuild` 0.28.2 (MIT) for executable bundles; metadata was checked on 2026-10-11 at https://registry.npmjs.org/esbuild/0.28.2. This is a proposed dependency, not installed by this plan.

## Implementation evidence (2026-10-11)

- A1's recorded validation is 3,084 passed, 45 skipped, Node 20 core/CLI 24 passed, and green CI and deployment checks. A1 installed the proposed build dependency.
- A2 tests were added before implementation and failed for the absent API/checks. Validation: `npm test` reports 3,095 passed and 45 skipped (core 30, CLI 4, tokens 81, vibe-test 42, docs 2,938). Node 20 core/CLI reports 34 passed. CLI build, docs typecheck and docs build pass.
- A2 compares default/violet CSS byte for byte and public mode JSON against the existing token build. Tests verify actual engine records, rejection of failed checks, packaged default inheritance, strict input shapes, mutation isolation, no generation I/O and packed execution outside the repository. Existing color dependencies are bundled with their MIT notices; no dependency is added.
- A2 shipped in PR #118. A3 extracts a writer with explicit packaged data and selected platforms, and retains the repository wrapper. Default and violet SHA-256 snapshots cover all ten legacy files; platform, malformed data, contrast and concurrent chart tests cover the writer. Pack/install checks exercise the bundled writer outside the repository, including an engine-strict install.
- A3 includes generated license texts and notices for the serialization dependencies in the tarball. No dependency version is added or changed. A3 shipped in PR #119, completing milestone A. Installation commands, MCP and publication remain planned; installation alpha acceptance remains open.
- A3 validation: 3,111 tests passed, 45 skipped (core 34, CLI 4, tokens 93, vibe-test 42, docs 2,938). Node 20.20.2 CLI build and 38 core/CLI tests pass. CLI build, docs typecheck and docs build pass. The starting API test and validation tests failed before implementation.

- B1 shipped in PR #120. Project/config/version detection, root-confined paths, compiler alias mapping, package-manager adapters and the no-install consumer fixture helper are covered by regression tests. The starting suites failed for missing modules; subsequent red tests exposed invalid baseUrl diagnostics, input/output collisions, missing packaged modules and subprocess stderr handling. Self-review is inline, as requested by Joey.
- B1 validation: 3,195 passed, 45 skipped (CLI 74, core 48, tokens 93, vibe-test 42, docs 2,938). Node 20.20.2 CLI build and 122 core/CLI tests pass, including engine-strict tarball installation outside the repository. CLI build, docs typecheck/build, deslop and whitespace checks pass. Windows native/shim resolution uses fixtures; real package-manager installs remain E3. This records B1 validation before B2.

- B2 is implemented in the current PR, pending Chief of Staff review. Init consumes B1 detection and core getInitAssets() copies of the selected package's DTCG seed and rules. Generated file hashes live in the internal .werewolf/managed.json record. It preflights conflicts and every path, preserves existing seed/config bytes, inserts one relative CSS import and manages only Werewolf agent instructions. No dependency subprocess runs during init.
- B2 tests first failed for missing APIs and then meaningful assertions. Inline review added red regressions for read guards changed after the first rename, styling imports after CSS rules, Windows-style paths, inline markers, invalid UTF-8, bare relative imports and opposite quotes in import paths. All findings are fixed; no reviewer or subagent is dispatched.
- B2 validation: focused write-plan/init tests 48 passed. `npm test` reports 3,243 passed and 45 skipped (CLI 122, core 48, tokens 93, vibe-test 42, docs 2,938). Node 20.20.2 CLI build and 170 core/CLI tests pass, including engine-strict tarball install and repeated init outside the repository. CLI build, docs typecheck/build, deslop, legibility, whitespace and em-dash checks pass. No dependency is added or upgraded. B3 and later tasks and publication remain planned.

## Global constraints

All global constraints in [the parent plan](2026-10-11-cli-mcp.md) apply. No public token changes, no implicit overwrite, no change to the repository default seed, no code copied from another product. Package names appear only as dependency identifiers or imports. Keep source/spec status truthful.

## File responsibilities

| Path | Responsibility |
| --- | --- |
| `packages/core/package.json` | Private workspace, exports, test script |
| `packages/core/src/assets.mjs` | Load and validate a supplied package data URL |
| `packages/core/src/catalog.mjs` | List, get and search validated catalog records |
| `packages/core/src/theme.mjs` | Validate seed choices and call existing theme engine |
| `packages/core/src/index.mjs` | Public private-workspace factory and exports |
| `packages/core/scripts/build-data.mjs` | Build versioned manifest from repository source |
| `packages/cli/package.json` | Public `werewolf-ui` package and bin mappings |
| `packages/cli/src/bin.mjs` | Process entry, argument parsing and exit handling |
| `packages/cli/src/run.mjs` | Command dispatch and injected IO |
| `packages/cli/src/output.mjs` | JSON envelope or human output |
| `packages/cli/src/project.mjs` | Project/root/config detection and validation |
| `packages/core/src/path-policy.mjs` | Shared root-confined target/read resolution |
| `packages/cli/src/paths.mjs` | CLI adapter for the shared path policy |
| `packages/cli/src/write-plan.mjs` | Preflight, staging, commit and rollback of owned files |
| `packages/cli/src/rules.mjs` | Managed agent-rules blocks and installed skill |
| `packages/cli/src/package-manager.mjs` | Lockfile detection and process invocation |
| `packages/cli/src/imports.mjs` | Syntax-aware mapping of component imports |
| `packages/cli/src/commands/init.mjs` | Initial configuration and generated CSS |
| `packages/cli/src/commands/add.mjs` | Dependency closure and component installation |
| `packages/cli/src/commands/theme.mjs` | Seed update and theme regeneration |
| `packages/cli/scripts/build.mjs` | Bundle CLI and copy complete data assets |
| `packages/cli/test/helpers/consumer.mjs` | Temporary consumer fixture and cleanup |
| `packages/cli/test/helpers/packed.mjs` | Pack/install in temporary directories |

Tests are Node test files in each workspace's `test/` directory. `npm test` runs them through the root workspace command. Use `node --test` through workspace test scripts. Helpers register cleanup with `t.after`; they never write in the developer's real consumer project.

## Interface contracts

```js
// Async factory in packages/core/src/index.mjs.
// dataUrl points to the packaged data/manifest.json, never to the docs server.
// list/get/search are synchronous after this factory completes.
// generateTheme is pure; buildTokens writes only to an explicitly supplied out directory.
createCore({ dataUrl }) -> Promise<{
  dataVersion,
  listComponents({ category?, status?, cursor?, limit? }),
  getComponent({ name }),
  search({ query, kind?, cursor?, limit? }),
  generateTheme({ seed }),
  buildTokens({ seed, out, platforms }),
  getInitAssets(), // isolated copies of packaged DTCG seed and design rules (B2)
}>
```

Notation above documents signatures; it is not executable JavaScript. `kind` is `component`, `token`, `rule` or `all`; omitted means `all`. Limits default to 10 and cap at 50. Cursors encode dataVersion, filters and offset; invalid/stale cursors produce `WW_CURSOR`, not an empty page.

Catalog records have `name`, `title`, `description`, `status`, `categories`, `spec`, `usage`, `files`, `dependencies` and `registryDependencies`. Files contain `path`, `type`, optional `target` and `content`. `getComponent` includes dependency closure and the shared design rules, not only JSX. Catalog results report the executable's `dataVersion`.

```json
{
  "schemaVersion": 1,
  "framework": "vite",
  "packageManager": "npm",
  "css": "src/index.css",
  "seed": "tokens/seed.json",
  "output": "styles/werewolf.css",
  "aliases": {
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "directories": {
    "ui": "src/components/ui",
    "lib": "src/lib",
    "hooks": "src/hooks"
  }
}
```

This proposed `werewolf.json` example maps import specifiers and filesystem directories separately. `framework` is `vite` or `next`; `packageManager` is one of the four documented choices. All filesystem paths are relative to the explicitly selected root. Validate the mappings against compiler config rather than assuming `@/` exists. Existing compatible registry config can supply initial paths; unknown config fields are not silently discarded.

## Task A1: Versioned catalog, core workspace and portable CLI scaffold

**Files:** create the core manifest/scripts/assets/catalog/index modules, CLI manifest/build/bin/run/output modules, `packages/core/test/catalog.test.mjs`, `packages/cli/test/portable.test.mjs`. Modify root `package.json`, `apps/docs/package.json` and `package-lock.json` for workspace build scripts and explicit private-workspace dependencies; modify `apps/docs/scripts/build-registry.mjs` to use a shared item builder from `packages/core/src/registry.mjs`.

**Consumes:** `registry.json`, `components/*.spec.json`, registry source files, seed/alias/chart JSON, design skill and current public origin.

**Produces:** `createCore`, `data/manifest.json`, `runCli(argv, {cwd, core, stdout, stderr, isTTY, confirm})`, and a packed executable with `--help`/`--version`.

**Implementation specification:**

- Manifest schemaVersion is 1 and dataVersion is the public CLI package version, read from `packages/cli/package.json`, not the private core workspace version. Propose `0.1.0-alpha.0` for the local alpha; E3 confirms the actual publication version. Include full component records, registry-only utility items, token data, English usage and rules. Derive the component list from registry `registry:ui` items and validate a spec for each; do not hardcode 45.
- Build source items before URL substitution for consumers. Preserve their short internal dependency names in the manifest; keep published registry URL behavior byte-compatible through the shared builder.
- Reject duplicate/missing specs, duplicate item names, missing source, unresolved local dependencies and dependency cycles at data build time. Validate every token binding against built public token names.
- Compile executable code; copy package data adjacent to `dist/`. Use `files` allowlisting in the public manifest and bin mappings for `werewolf-ui` and `wolf`. Keep all internal workspaces private.
- Expose `build:data` in the core workspace and `build` in the CLI workspace; root `build:cli` runs data generation before executable bundling. Node-based workspace test scripts use `node --test` so the documented targeted file arguments are supported. Focused tests that read generated assets run after `build:data`; CI runs `build:cli` before new workspace tests.
- Bundle private workspace code. Do not publish dependencies on private workspace names. Runtime third-party dependencies are declared; retain their licenses/notices in the distribution. Do not package credentials, docs build output or run logs.
- `--help` exits 0 without reading a consumer config. An unimplemented command reports `WW_COMMAND` and exit 2, never a success stub.

**Failing test starting point:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/index.mjs';

test('catalog returns source, spec and transitive dependencies together', async () => {
  const core = await createCore({ dataUrl: new URL('../data/manifest.json', import.meta.url) });
  const button = core.getComponent({ name: 'button' });
  assert.equal(button.spec.name, 'button');
  assert.equal(button.status, button.spec.status);
  assert.ok(button.files.some(file => file.content.includes('function Button')));
  assert.ok(button.registryDependencies.includes('utils'));
  assert.ok(button.registryDependencies.includes('tokens'));
  assert.throws(() => core.getComponent({ name: 'missing-component' }), { code: 'WW_COMPONENT' });
});
```

Add independent cases for dependency cycles and missing source to ensure asset validation protects installation, not merely serialization. Portable tests pack/install to a temporary unrelated directory, run the installed `--help` and `--version`, and assert no references to the checkout in results or package metadata.

- [ ] Add the catalog test; `npm test -w @werewolf-ui/core` must fail until the factory/data exist. Initial failure may be a missing module; rerun after scaffolding to require meaningful assertion failures.
- [ ] Implement asset validation and read operations; generate package data with `npm run build:data -w @werewolf-ui/core`.
- [ ] Add CLI portable tests; implement the scaffold and `npm run build -w werewolf-ui`.
- [ ] Run `npm test -w @werewolf-ui/core`, `npm test -w werewolf-ui`, and the existing docs registry tests. Require no failed tests and identical published registry content.
- [ ] Self-review dependency direction and pack contents; commit `feat(core): package component catalog and portable CLI scaffold`.

## Task A2: Pure theme generation and strict seed validation

**Files:** create `packages/core/src/theme.mjs`, `packages/core/test/theme.test.mjs`; modify `packages/core/src/index.mjs` and A1's existing `packages/core/src/errors.mjs` to add optional `details` without changing `code`, `message`, `cause` or `exitCode`. Extend the existing resolver with isolated engine check records, its regression tests, packed CLI tests and bundled license notices.

**Consumes:** packaged DTCG seed/alias/chart; existing `resolveTheme` and generator contrast checks.

**Produces:** `validateSeed(seed)`, `generateTheme({seed})` and shared structured errors.

`validateSeed` accepts a plain object with `accent` as 3/6-digit hex, `gray-tint` in [0,1], and `radius-base` as a supported preset or a finite non-negative px string. Missing choices inherit the packaged seed's values. Reject `density`, unknown keys, non-finite numbers and wrong types. Report the field and allowed shape. Preserve generator rejection of failed contrast checks.

Return `{schemaVersion:1,dataVersion,seed,modes:{dark,light},touch,artifacts,checks}`. `artifacts` initially contains `web/tailwind.css` as `{path,content}`; `checks` is the engine's actual check records, never a fabricated success list. No filesystem writes or network calls occur in this API.

Implementation detail: `validateSeed(seed, defaults)` receives plain defaults extracted from the selected package manifest. `core.generateTheme({seed})` supplies those defaults; `{seed:{}}` inherits all three choices. Explicit `undefined` values are invalid. Accepted hex casing and shorthand remain in the returned seed while the existing engine normalizes them for generation. The existing resolver adds copied `checks`; its previous result fields and stylesheet bytes stay compatible.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/index.mjs';

test('theme generation is validated and exposes only public token names', async () => {
  const core = await createCore({ dataUrl: new URL('../data/manifest.json', import.meta.url) });
  const result = core.generateTheme({ seed: { accent: '#7c5cff', 'gray-tint': 0.25, 'radius-base': '8px' } });
  assert.ok(result.checks.length > 0);
  assert.ok(result.checks.every(check => check.pass));
  assert.ok(result.modes.dark['color-accent']);
  assert.ok(!JSON.stringify(result.modes).includes('_derived'));
  assert.throws(() => core.generateTheme({ seed: { accent: '#111111', density: 'compact' } }), { code: 'WW_SEED' });
});
```

Add boundary/type/unknown-field cases and compare stylesheet bytes with existing token output for the default and violet fixtures. Ensure generating a second seed cannot mutate a prior result or the default data.

- [ ] Add failing tests and run `npm test -w @werewolf-ui/core -- test/theme.test.mjs`.
- [ ] Implement validation and adapters around existing math; do not duplicate color generation.
- [ ] Run the targeted tests plus `npm test -w @werewolf-ui/tokens` and the core suite. Require all engine thresholds intact.
- [ ] Review JSON consistency with the parent contract; commit `feat(core): expose validated theme generation`.

## Task A3: Token writer usable from a packed package

**Files:** modify `packages/tokens/src/build.mjs`, `packages/tokens/package.json`; create `packages/tokens/src/write.mjs`, `packages/tokens/test/portable-build.test.mjs` and output hash fixtures, `packages/core/src/build-tokens.mjs`, `packages/core/test/build-tokens.test.mjs`; modify core exports and data build. Bundle the writer in the CLI core artifact and include dependency license notices.

**Consumes:** validated plain seed and packaged alias/chart objects. No default paths into the checkout are permitted in the reusable writer.

**Produces:** `writeTokens({seed,alias,chart,out,platforms}) -> Promise<{out,files}>`; preserve the existing `build({seedPath,out})` wrapper for repository callers.

Split data loading from serialization. Existing formats and generator bytes stay unchanged. `platforms` is a non-empty unique subset of `web`, `ios`, `android`; validate before creating output directories. Include JSON for selected output builds so callers can inspect values. The root wrapper retains its current all-platform behavior and existing tests. Resolve native sizing in E1, not as a silent change here.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCore } from '../src/index.mjs';

test('web export requires no checkout and emits only requested platform artifacts', async t => {
  const out = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-build-'));
  t.after(() => fs.rm(out, { recursive: true, force: true }));
  const core = await createCore({ dataUrl: new URL('../data/manifest.json', import.meta.url) });
  const result = await core.buildTokens({ seed: { accent: '#111111' }, out, platforms: ['web'] });
  assert.ok(result.files.includes('web/tailwind.css'));
  await assert.rejects(fs.access(path.join(out, 'ios')));
  await assert.rejects(fs.access(path.join(out, 'android')));
});
```

- [ ] Run this test before implementing `buildTokens`; require failure.
- [ ] Extract the writer and keep the old wrapper. Confirm malformed data/failed contrast creates no partial output.
- [ ] Run `npm test -w @werewolf-ui/tokens` and `npm test -w @werewolf-ui/core`; compare all legacy output formats for unchanged seeds.
- [ ] Rebuild and run portable CLI tests to catch unbundled token assets.
- [ ] Commit `refactor(tokens): separate packaged data from output writers` and open draft PR A with actual counts.

## Task B1: Project detection, config and package-manager adapters

**Files:** create CLI project/paths/package-manager modules, `packages/core/src/path-policy.mjs` and `packages/core/test/path-policy.test.mjs`; create `packages/cli/test/{project,paths,package-manager}.test.mjs` and `test/helpers/consumer.mjs`.

**Consumes:** explicit cwd, package manifests, lockfiles, compiler alias config, optional consumer config.

**Produces:** `detectProject({cwd,overrides}) -> Promise<Project>`, `resolveProjectPath({root,relativePath,mustExist}) -> Promise<string>` in the shared path-policy module, and `installDependencies({project,specs,spawn})`. `mustExist` selects read versus new-target validation; both reject escaping ancestors.

`Project` contains `root`, `framework`, `packageManager`, `config`, `reactVersion`, `tailwindVersion` and resolved CSS/seed/output/alias directories. Runtime validation checks Node 20+, React 19 and styling version 4 from installed metadata when present, then declared ranges. A declared range that cannot establish compatibility produces an actionable diagnostic instead of being treated as compatible.

Support next app-router `app/globals.css` or `src/app/globals.css`, and Vite `src/index.css`. If multiple candidates exist, require an explicit CSS override. Recognize existing aliases; do not change compiler aliases silently. Roots with multiple app manifests/lockfiles require `--cwd` or an explicit package-manager choice. Do not guess the monorepo app.

Use `spawn`/`execFile` argument arrays without a shell. Resolve the platform-appropriate package-manager executable, including `.cmd` on Windows. Implement npm `install`, pnpm `add`, yarn `add`, and bun `add`; sort/deduplicate dependency specs and preserve exact pins. A conflict between requested versions fails before install. Integration test each adapter's arguments with an injected runner and exit-code/error propagation; real release fixtures are in E3.

Create `consumer(t,{framework})` returning `{root,read,write,cleanup}`. It writes a minimal compatible manifest, single lockfile and CSS with the styling import, creates the expected alias config, and registers cleanup automatically. It does not install application dependencies in unit tests.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { detectProject } from '../src/project.mjs';

test('ambiguous lockfiles require an explicit package-manager choice', async t => {
  const app = await consumer(t, { framework: 'vite' });
  await app.write('pnpm-lock.yaml', 'lockfileVersion: 9\n');
  await assert.rejects(detectProject({ cwd: app.root, overrides: {} }), { code: 'WW_PROJECT_AMBIGUOUS' });
  const project = await detectProject({ cwd: app.root, overrides: { packageManager: 'npm' } });
  assert.equal(project.packageManager, 'npm');
});
```

- [ ] Add the project ambiguity, unsupported-version, missing-alias, wrong-root and path-escape tests; run `npm test -w werewolf-ui -- test/project.test.mjs test/paths.test.mjs test/package-manager.test.mjs` and require failure.
- [ ] Implement detection and schemas. Reject absolute config targets, `..`, drive/UNC escapes, null bytes and symlink ancestors that resolve outside root. Bound all consumer writes to the selected root.
- [ ] Implement package-manager adapters with no shell; test paths containing spaces and failed subprocesses.
- [ ] Require the targeted suite passes on supported OS paths; commit `feat(cli): detect supported consumer projects`.

## Task B2: Idempotent init and reversible file writes

**Files:** create CLI write-plan/rules/init modules and `packages/cli/test/{write-plan,init}.test.mjs`; modify run/argument parsing and build.

**Consumes:** `Project`, core theme generation, packaged default DTCG seed and skill.

**Produces:** `planInit({project,core}) -> Promise<WritePlan>`; `applyWritePlan({project,plan,overwrite}) -> Promise<{changedFiles,skippedFiles}>`; init command.

`WritePlan` is `{files,conflicts}` with ordered file entries `{path,before,after,ownership}`. B2 adds an internal `.werewolf/managed.json` SHA-256 record for generated-file ownership; it does not extend werewolf.json or the public token layers. `before` is the exact bytes or null; `after` is exact bytes; ownership is `generated`, `component` or `user-managed-block`. Preflight every entry and compare current bytes again immediately before commit. Stage content beside destinations and rename; on failure restore already-written originals and remove created files. No package-manager subprocess occurs until file/path/conflict preflight succeeds.

Write `werewolf.json`, create `tokens/seed.json` only if absent, generate configured CSS, and insert one relative CSS import after the styling import. Existing CSS imports are parsed, not matched by global replacement. Preserve BOM/newline style, user comments and unrelated rules. Existing valid seeds are read, never replaced by the default. An invalid existing seed reports an error before files change.

Install `.agents/skills/werewolf-design/SKILL.md`. Insert a delimited Werewolf block in `AGENTS.md` and create a Werewolf-only `.cursor/rules/werewolf.mdc`. Update only its own block, preserving surrounding bytes. Explain draft component status and how to invoke the CLI. Init does not inject MCP client config into unrelated applications.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';

test('init is idempotent and preserves existing agent instructions', async t => {
  const app = await consumer(t, { framework: 'vite' });
  await app.write('AGENTS.md', '# App rules\nKeep existing rules.\n');
  const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
  const invoke = () => runCli(['init', '--yes', '--json'], { cwd: app.root, core, isTTY: false });
  const first = await invoke();
  assert.equal(first.exitCode, 0);
  assert.match(await app.read('AGENTS.md'), /Keep existing rules\./);
  const second = await invoke();
  assert.equal(second.exitCode, 0);
  assert.deepEqual(second.result.data.changedFiles, []);
});
```

Define `runCli` test mode to return `{exitCode,result}` without writing to real process streams. Inject streams for output assertions. Production `bin` serializes once and assigns the returned exit code.

- [ ] Add tests above and for a failed second rename, changed files between plan/apply, symlink escape, custom existing seed, missing styling import and a non-TTY conflict.
- [ ] Run `npm test -w werewolf-ui -- test/write-plan.test.mjs test/init.test.mjs`; require failing assertions before implementing.
- [ ] Implement managed blocks, CSS import insertion and staged writes. Treat unknown/incompatible existing configuration as a conflict with exact remediation.
- [ ] Require targeted suites and all CLI tests pass; packed init also works in an unrelated temporary root.
- [ ] Commit `feat(cli): initialize tokens and agent rules idempotently`.

## Task B3: Add components and preserve consumer customization

**Status:** shipped in PR #123 at `b205e689b50fdcb774fc442259baddeb0b9db99d`. B2 shipped in PR #121. The historical 2026-10-12 decision entry records B3 verification.

**Files:** create CLI imports/add modules and `packages/cli/test/{imports,add}.test.mjs`; modify command routing and dependency runner.

**Consumes:** validated catalog and dependency closure, `Project`, write plans and dependency installer.

**Produces:** `planAdd({project,core,names}) -> Promise<{writes,dependencySpecs,componentNames}>`; `add` command supports one or more names.

Resolve registry dependencies topologically and install each once. Map UI, lib and hooks files into their configured directories. Rewrite only parsed import/export module specifiers beginning with the known registry prefix. Preserve `use client` and server icon import paths. Do not rewrite comments, strings or unrelated package imports. Every requested file destination passes root confinement.

If initialized, skip the token registry item's default content and regenerate from the existing seed only when necessary. If uninitialized, return `WW_NOT_INITIALIZED` with the copyable `npx werewolf-ui init` action, rather than performing a hidden init. Compare existing component bytes: identical files skip; different files conflict unless explicitly selected for overwrite. `--overwrite` applies to named component/generated targets, not unrelated configuration.

Preflight before invoking the package manager. Dependencies install first, then staged component files commit. A package-manager failure commits no component files; report any manifest/lockfile changes the package manager made. File rollback does not claim to undo the external dependency installation. Do not delete node_modules or regenerate an unrelated lockfile as compensation.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';

test('add keeps customized theme bytes and refuses an edited component', async t => {
  const app = await consumer(t, { framework: 'vite' });
  const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
  const io = { cwd: app.root, core, isTTY: false, installDependencies: async () => ({ installed: [] }) };
  await runCli(['init', '--yes'], io);
  const generated = core.generateTheme({ seed: { accent: '#7c5cff' } });
  const seed = JSON.parse(await app.read('tokens/seed.json'));
  seed.seed.accent.$value = '#7c5cff';
  await app.write('tokens/seed.json', JSON.stringify(seed, null, 2) + '\n');
  await app.write('styles/werewolf.css', generated.artifacts.find(file => file.path === 'web/tailwind.css').content);
  const css = await app.read('styles/werewolf.css');
  assert.equal((await runCli(['add', 'button', '--yes'], io)).exitCode, 0);
  assert.equal(await app.read('styles/werewolf.css'), css);
  await app.write('src/components/ui/button.tsx', '// User-owned edit\n');
  const conflict = await runCli(['add', 'button', '--yes', '--json'], io);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('src/components/ui/button.tsx'), '// User-owned edit\n');
});
```

The setup above writes a valid fixture seed and CSS without depending on the future theme command. After B4 lands, add a second end-to-end regression that uses the public theme command. Do not implement a fake successful command to satisfy an upstream test.

- [x] Add dependency-order, cycles, missing names, exact pin conflicts, import preservation, custom CSS and edited-file tests. Run `npm test -w werewolf-ui -- test/imports.test.mjs test/add.test.mjs`; require failures.
- [x] Implement planning and dependency invocation; verify `utils` and `tokens` do not appear as external npm dependencies.
- [x] Check equivalent repeats install no new files or unnecessary dependencies. A mocked package-manager failure produces exit 1 with actionable error detail and no component writes.
- [x] Run targeted and full CLI/core suites; commit `feat(cli): install components with dependency and conflict checks`.

## Task B4: Persist themes, finalize alpha and review

**Status:** implemented on 2026-10-12 in [draft PR #124](https://github.com/joeynguyen1412/werewolf-ui/pull/124), pending Chief of Staff review. Joey authorized inline implementation and self-review in a new chat. Fresh tests and npm tarball acceptance in Next.js app-router and Vite React TypeScript are recorded in [B4 evidence](../evidence/cli-theme-b4/README.md). Stop before C1; agents do not merge or publish.

**Files:** create `packages/cli/src/commands/theme.mjs`, `packages/cli/test/theme.test.mjs`; modify run/parser, CLI README, `apps/docs/lib/docs/installation.ts`, `AGENTS.md`, `docs/DECISIONS.md` and the active plan status only after implementation evidence exists.

**Consumes:** current DTCG seed, supplied changes, strict validation, pure generation and write planner.

**Produces:** `theme` command. Support `--accent`, `--gray-tint`, `--radius-base`, global cwd/yes/json and explicit overwrite policy for generated output. Omitted seed choices preserve their current values; at least one theme choice is required.

Read current seed, replace only `$value` fields for requested choices and retain other metadata. Generate and check both themes before planning any write. Commit seed and stylesheet together with rollback on failure. If generated CSS has user edits, show the exact conflicting path and require explicit overwrite; `--yes` alone cannot discard it. Never modify repository `tokens/seed.json` as part of a consumer command.

**Starting test:**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';

test('invalid theme input leaves both seed and generated CSS unchanged', async t => {
  const app = await consumer(t, { framework: 'next' });
  const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
  const io = { cwd: app.root, core, isTTY: false };
  await runCli(['init', '--yes'], io);
  const seed = await app.read('tokens/seed.json');
  const css = await app.read('styles/werewolf.css');
  const result = await runCli(['theme', '--gray-tint', '2', '--yes', '--json'], io);
  assert.equal(result.exitCode, 2);
  assert.equal(result.result.diagnostics[0].code, 'WW_SEED');
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal(await app.read('styles/werewolf.css'), css);
});
```

- [x] Add the failing test and success cases for preserving tint/radius, DTCG descriptions and repeat theme generation.
- [x] Implement atomic seed/CSS writes and JSON output. Add B3's complete public-command regression alongside its fixture-level preservation test.
- [x] Run `npm test -w werewolf-ui`, `npm test -w @werewolf-ui/core`, `npm test`, docs typecheck/build, and `git diff --check`. Record actual pass/skip counts.
- [x] Pack the alpha and run `init -> add button input dialog -> theme` in both supported real consumer layouts, including an edited component and second initialization. Require app build and visible styled controls.
- [x] Update docs with implemented commands and alpha compatibility limits; keep lint/MCP/native export marked planned until their own tasks land.
- [x] Commit B4 (`feat(cli): persist custom themes and document alpha`); open [draft PR #124](https://github.com/joeynguyen1412/werewolf-ui/pull/124) requiring Chief of Staff review.

## Alpha acceptance boundary

The alpha contains usable init/add/theme, catalog and portable theme resolution. It does not claim lint, MCP or complete native export until C-E. Validate real installs from a tarball; successful tests inside the monorepo are necessary but not sufficient.
