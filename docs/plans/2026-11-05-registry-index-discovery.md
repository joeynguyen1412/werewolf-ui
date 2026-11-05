# Registry index discovery: implementation plan

Date: 2026-11-05. Spec: [docs/specs/2026-11-05-registry-index-discovery-design.md](../specs/2026-11-05-registry-index-discovery-design.md). Branch `feat/registry-index-discovery` from `origin/main` at `c8a166d`. Commits stay local until Joey approves a push.

Each task is test first: write the failing test, run it and see it fail, write the code, run it and see it pass, commit. Run the workspace's tests after each task (`npm test -w <workspace>`).

## Task 1: index schema

- Test: `apps/docs/test/registry-index-schema.test.ts` (Ajv 2020, strict). A screen, an effect and a motion entry pass. Fail cases: missing `item`, unknown field, `appliesTo` on a screen, `recipe` on an effect, an effect without `reducedMotion`, `kind: "page"`, `access: "free"`, a `schemaVersion` other than 1. The shell enum and layout enum equal those in `components/screen-recipe.schema.json`.
- Code: `components/registry-index.schema.json`.
- Commit: `feat(schema): registry index schema`.

## Task 2: request options for index reads

- Test: `packages/cli/test/remote-registry.test.mjs`. `requestJson` with `maxBytes` rejects a larger body; it returns the response `headers`; with `notModified: true` a `304` returns `{ status: 304 }` instead of a redirect error.
- Code: `packages/cli/src/registries.mjs`, options `maxBytes`, `notModified`; result gets `headers`. Existing callers are unchanged.
- Commit: `feat(cli): request size limit, headers and 304 for index reads`.

## Task 3: clean and validate remote entries (core)

- Test: `packages/core/test/registry-index.test.mjs`. `normalizeIndex` rejects a wrong `schemaVersion`, namespace or missing `entries`; caps every field; strips control and bidi characters (keeps newlines in `usage.example`); drops invalid entries and counts them; drops non-https preview and guide URLs; labels the source; keeps at most 500 entries; rejects duplicate names (keeps the first).
- Code: `packages/core/src/registry-index.mjs` (pure, no network).
- Commit: `feat(core): clean and validate remote registry index entries`.

## Task 4: merge remote entries into list and search (core)

- Test: `packages/core/test/catalog.test.mjs` additions. With no `remote` argument, results and cursors are unchanged. `listComponents({ remote })` appends remote records; `category: "effect"` returns only effect entries; `status` leaves them out. `search({ query, remote })` matches title, summary and `useWhen`, all words; `kind: "screen"` returns only screens; `kind: "component"` none. Cursors page across the merged list and go stale when the remote set changes.
- Code: `packages/core/src/catalog.mjs`, `packages/core/src/registry-index.mjs` (`remoteListRecord`, `remoteSearchRecords`).
- Commit: `feat(core): list and search merge remote index entries`.

## Task 5: load remote indexes (MCP)

- Test: `packages/mcp/test/remote-index.test.mjs` with a fake fetch and a temp cache folder. Cases: related read from the free site only (a related list in a remote description is ignored); `werewolf.json` and credentials add bases; no request carries `Authorization` or configured headers; non-https bases are skipped; a 3 second timeout is passed; an index over 1 MiB is skipped with a warning; ETag stored and sent, `304` reuses the cache; fresh cache means no request; stale cache when offline gives `WW_REMOTE_INDEX_STALE`; no cache gives `WW_REMOTE_INDEX`; `404` and no `index` are quiet; namespace mismatch warns; the free site's own namespace is never read from an index; `WEREWOLF_UI_OFFLINE=1` returns nothing without requests; `keyStatus` for signed-in, environment key and none.
- Code: `packages/mcp/src/remote-index.mjs` (`createRemoteIndex`, `cacheDirectory`).
- Commit: `feat(mcp): load remote registry indexes with a disk cache`.

## Task 6: tools return remote entries (MCP)

- Test: `packages/mcp/test/remote-tools.test.mjs` and `schemas.test.mjs`. With a stub remote: `list_components` and `search` include remote records with `namespace`, `kind`, `access`, `source`, and `data.warnings` when the loader warns; `search` kinds `screen`, `effect`, `motion`; `get_component("@ns/entry")` returns usage, preview, install command, `keyAvailable`, `signIn`, and never `files`; an unknown remote name fails with `WW_COMPONENT` and suggestions; a loader that throws never fails a tool. Without a remote, data equals core data. Annotations: `openWorldHint` true for the three catalog tools only when remote is on.
- Code: `packages/mcp/src/server.mjs`, `schemas.mjs`, `tools/list-components.mjs`, `tools/search.mjs`, `tools/get-component.mjs`, `start-stdio.mjs` (builds the loader unless `WEREWOLF_UI_OFFLINE=1`), `packages/cli/src/commands/mcp.mjs` (passes `io.env`).
- Existing spawned tests (`equivalence`, `packed-cli`, `stdio`) pass `WEREWOLF_UI_OFFLINE=1` in the child environment.
- Commit: `feat(mcp): remote entries in list_components, search and get_component`.

## Task 7: free site description

- Test: `apps/docs/test/registry-description.test.ts`. `relatedRegistries` parses the variable: empty gives `[]`, trims, drops http, credentials, query, fragment and non-URLs, removes duplicates and trailing slashes, keeps at most 10. `registryDescription` has `schemaVersion` 1, namespace `@werewolf`, the item template and no `index`. The rewrite exists in `next.config.mjs`.
- Code: `apps/docs/lib/registry-description.mjs`, `apps/docs/app/api/registry-description/route.ts` (dynamic, reads the variable per request), rewrite `/.well-known/werewolf-registry.json` in `apps/docs/next.config.mjs`.
- Commit: `feat(docs): serve the site's registry description with related registries`.

## Task 8: agent rules

- Test: `packages/cli/test/rules.test.mjs`: the managed block tells the agent to call MCP `search` with the intent before building a page or an effect. Core rule documents still parse (the rule sits in "Start from the closest example", not as a numbered rule).
- Code: `packages/cli/src/rules.mjs`, `skills/werewolf-design/SKILL.md`.
- Commit: `feat(rules): search MCP for an existing screen or effect first`.

## Task 9: docs and decisions

- `docs/mcp.md`, `docs/cli.md` (codes `WW_REMOTE_INDEX`, `WW_REMOTE_INDEX_STALE`, variables `WEREWOLF_UI_OFFLINE`, `WEREWOLF_UI_CACHE_DIR`), `apps/docs/lib/docs/agents.ts` (EN and VI, marked for the next npm release), `docs/DECISIONS.md` (dated entry with Joey's three decisions), `AGENTS.md` repo map row for the schema.
- Check: `rg -n "\x{2014}"` on every changed doc prints nothing.
- Commit: `docs: registry index discovery in MCP, CLI and agent docs`.

## Task 10: verification

Run and record in the report: `npm ci`, `npm run build:cli`, `npm test` (pass count), `npm run typecheck -w @werewolf-ui/docs`, `node packages/cli/scripts/pro-guard.mjs`, `rg -n "\x{2014}"` on changed docs. Do not push.
