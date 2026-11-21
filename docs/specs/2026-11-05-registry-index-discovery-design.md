# Registry index discovery: design

Date: 2026-11-05. Status: design approved by Joey (2026-11-05); implementation pending review. Builds on [docs/proposals/pro-repo-split.md](../proposals/pro-repo-split.md) item 3 ("MCP reads remote indexes") and [docs/proposals/pro-screen-gate.md](../proposals/pro-screen-gate.md) (recipes, order of work step 4). Checked against `origin/main` at `c8a166d`.

Superseded in part (Joey, 2026-11-21, [docs/DECISIONS.md](../DECISIONS.md)): MCP reads a registry's index only with a key for that registry and sends the key, so nobody sees a remote entry before signing in. "Requests carry no key" and "everyone sees remote entries" below are history.

## Goal

A user's coding agent finds ready-made screens and effects from other registries through the local MCP server, even before the user signs in. Today `npx werewolf-ui login <url>` and `npx werewolf-ui add <namespace>/<item>` work for remote keyed registries, but an agent can only install an item whose name it already knows. Discovery is missing.

Everything in this repository is generic "remote registry" machinery. No code, test or JSON here names a particular remote registry, its namespace or its URL. Which registries a user sees comes from configuration: the free site's own description, the app's `werewolf.json` and the registries the user signed in to.

## What is true on `main` today

- `discover()` in `packages/cli/src/commands/login.mjs` reads `<base>/.well-known/werewolf-registry.json` (`DISCOVERY_PATH`, `schemaVersion` 1): `namespace`, `url` (item template with `{name}`), optional `tokenEnv`, `deviceAuthorization` and `revocationUrl`. Every URL in it must be on the same origin as `<base>`.
- `packages/cli/src/registries.mjs` has `checkRegistryUrl` (https, or http on loopback only, no credentials in the URL), `validateRegistries` (the `registries` field of `werewolf.json`), `requestJson` (timeout, no redirects, size limit, same-origin answer) and `registryHeaders` (a saved token goes only to the URL it was saved for).
- `packages/cli/src/credentials.mjs` stores one token per namespace outside every project (`base`, `url`, `token`).
- The MCP server (`packages/mcp`) has six read-only tools. `list_components`, `search` and `get_component` read only the catalog bundled into the package. Every tool advertises `openWorldHint: false`.
- The free docs site (`apps/docs`) serves the bundled registry at `/r/<name>.json` and has no registry description of its own.

## Design

### 1. Discovery: two new optional fields

The registry description gets two optional fields. Both are ignored by `login`, so old CLIs keep working.

| Field | Type | Meaning |
| --- | --- | --- |
| `index` | string | URL of the registry's index JSON. Must be on the same origin as `<base>` (same rule as every other URL in the description) |
| `related` | string[] | Base URLs of other registries. MCP reads it only from the free site's own description and never follows `related` from any other registry |

The free site's base is the `siteUrl` the CLI already knows from its packaged catalog (`SITE_URL` in `apps/docs/lib/site-url.mjs`). Because `related` is read from that one origin only, a remote registry cannot add more registries to the list, and the list cannot grow by following links.

The free docs site serves its own `/.well-known/werewolf-registry.json`:

```json
{
  "schemaVersion": 1,
  "namespace": "@werewolf",
  "url": "https://www.werewolf-ui.dev/r/{name}.json",
  "related": []
}
```

`related` comes from the environment variable `WEREWOLF_RELATED_REGISTRIES` (comma-separated base URLs), read on each request. Each value must be an https URL without credentials, a query or a fragment; invalid values are dropped, duplicates removed, trailing slashes trimmed, and at most 10 kept. When the variable is empty or unset, `related` is `[]`. No registry URL is written in code. The free description has no `index` (its catalog ships inside the npm package) and no `deviceAuthorization` (there is nothing to sign in to).

### 2. Index schema

New file `components/registry-index.schema.json` (JSON Schema 2020-12, `schemaVersion` 1). Kept minimal: every field is something MCP returns or matches on.

```json
{
  "schemaVersion": 1,
  "namespace": "@acme",
  "updated": "2026-11-05T00:00:00Z",
  "entries": [ ... ]
}
```

| Entry field | Required | Content |
| --- | --- | --- |
| `name` | yes | Entry id, lowercase (`billing`, `aurora`). Unique in the index |
| `kind` | yes | `screen`, `effect` or `motion` |
| `title` | yes | Display title |
| `summary` | yes | One or two sentences |
| `useWhen` | yes | Intents written the way a user asks. `search` matches on these |
| `avoidWhen` | no | Intents that look close but need something else |
| `item` | yes | The registry item that installs it. Several entries can share one item, because one item can hold many pieces |
| `preview` | no | `{ image, video }`: https URLs of a still and a clip |
| `usage` | yes | `{ api, example }`: one line naming how to apply it, and a short code example as a string |
| `needs` | yes | `{ client, npm }`: whether it needs a client component, and the npm packages it pulls |
| `access` | yes | `key` (a key is needed to install) or `open` (installs without a key) |
| `guide` | no | https URL of the human guide |
| `recipe` | screens only | `{ shell` or `shells, layout, regions }`: a summary of the screen recipe, same names and closed lists as `components/screen-recipe.schema.json`. Each region is `{ region, components }` |
| `appliesTo` | effects and motion only | `attribute`, `wrapper`, `hook` or `component` |
| `reducedMotion` | effects and motion only | What shows instead under reduced motion |
| `forcedColors` | effects and motion only | What happens in forced colors mode |

A screen entry requires `recipe` and has no effect fields; an effect or motion entry requires `appliesTo` and `reducedMotion` and has no `recipe`. `additionalProperties` is false everywhere, so a typo fails validation. A block (a section inside a page) is listed as a `screen` entry whose recipe uses `shells`. Validated by `apps/docs/test/registry-index-schema.test.ts`.

The effect descriptor (Joey, 2026-11-05) is the effect half of this table: `appliesTo` says how an agent applies the piece (a data attribute on an element, a wrapper component, a hook, a component), `usage.api` names it (for example `data-glow="strong"` or `useCountUp(value)`), `usage.example` shows it in place, `reducedMotion` and `forcedColors` say what a user with those settings sees, and `needs.client` says whether it forces a client component.

### 3. MCP: where registries come from

On the first `list_components`, `search` or `get_component` call, the server builds a list of base URLs, de-duplicated, in this order:

1. The free site (the built-in catalog's `siteUrl`). Its description supplies `related`. Its own namespace (`@werewolf`) is never read from an index, because the bundled catalog already holds it.
2. Registries in the app's `werewolf.json` (`registries`), using the base before `/r/{name}.json` in each item URL. Entries whose URL has another shape are skipped. `components.json` is not read: its registries often belong to other tools, and probing them would contact sites the user did not set up for Werewolf.
3. Registries the user signed in to (`credentials.json`, the saved `base`).
4. The free site's `related` list.

For each base, the server reads `<base>/.well-known/werewolf-registry.json`, checks `schemaVersion` 1, the namespace and that `index` is on the same origin, then reads the index. A configured namespace that differs from the description's namespace is skipped with a warning. An index whose `namespace` differs from its description is skipped with a warning.

### 4. MCP: fetching and caching

- Network code reuses `requestJson` and `checkRegistryUrl` from `packages/cli/src/registries.mjs`: https only (http only on loopback for local development, the same rule `add` and `login` use), no redirects, the answer must come from the requested origin.
- Each request has a 3 second timeout and a size limit: 64 KiB for a description, 1 MiB for an index.
- No keys are sent: no `Authorization` header, no saved token, no `headers` or `params` from `werewolf.json`. An index is public metadata.
- Disk cache with ETag and a 1 hour time to live, one JSON file per URL under the user cache folder (`WEREWOLF_UI_CACHE_DIR`, else `$XDG_CACHE_HOME/werewolf-ui` or `~/.cache/werewolf-ui`, `%LOCALAPPDATA%\werewolf-ui` on Windows). A fresh entry is used without a request. A stale entry is revalidated with `If-None-Match`; `304` renews it.
- Offline or failing: a stale cache is used with a `WW_REMOTE_INDEX_STALE` warning. With no cache, that registry is skipped with a `WW_REMOTE_INDEX` warning. A `404` description or a description without `index` is skipped quietly (that registry does not offer discovery).
- Never fail a tool because of a remote index. Every remote failure becomes a warning in `data.warnings`; the bundled catalog result is always there.
- The loaded set is kept in memory for the same hour, so a session does not refetch on every call.
- `WEREWOLF_UI_OFFLINE=1` turns remote indexes off: no request, no cache read, no warnings, and the tools return exactly what they return today.

### 5. MCP: tools

| Tool | Change |
| --- | --- |
| `list_components` | Remote entries follow the bundled components. They appear with no filter, or when `category` is their kind (`screen`, `effect`, `motion`). A `status` filter leaves them out (remote entries have no API status) |
| `search` | Remote entries match on name, title, summary and `useWhen`, every query word must match. New `kind` values `screen`, `effect` and `motion`; `all` includes them; `component`, `token` and `rule` leave them out |
| `get_component` | A name `@<namespace>/<entry>` returns the remote entry: metadata, usage, preview, recipe or effect fields, the install command `npx werewolf-ui add <namespace>/<item>`, `keyAvailable` and, without a key, `signIn: "npx werewolf-ui login <base-url>"` |

Every remote record carries `name` (`@<namespace>/<entry>`), `namespace`, `kind`, `access` and `source`:

```json
{ "source": { "registry": "https://acme.example/r-base", "index": "https://acme.example/r-base/index.json", "trust": "untrusted" } }
```

`keyAvailable` is true when the user is signed in to that namespace for the same item URL, or when the `werewolf.json` entry for it has an `Authorization` header whose environment variables are all set. MCP reports only the boolean; it never returns or logs a key.

MCP never returns remote source code and stays read-only: the source arrives only through `npx werewolf-ui add`, which sends the key. The three catalog tools advertise `openWorldHint: true` when remote indexes are on and `false` when `WEREWOLF_UI_OFFLINE=1`. `generate_theme`, `lint` and `check_page` stay `false`.

Warnings use the diagnostic shape the envelope already uses (`code`, `severity: "warning"`, `message`, `suggestions`, `fix: null`) and sit in `data.warnings`, because a successful envelope must have empty `diagnostics`. The field is present only when there is a warning, so with remote indexes off every result is byte for byte what it is today.

### 6. Remote text is untrusted data

- Field lengths are capped: name 64, title 120, summary 500, each `useWhen` and `avoidWhen` line 200 (at most 20 lines), `usage.api` 500, `usage.example` 4000, `reducedMotion` and `forcedColors` 300, URLs 2048, at most 20 npm names, at most 12 regions of at most 20 components, at most 500 entries.
- Control characters and bidirectional override characters are removed. `usage.example` keeps line breaks and tabs; every other field becomes one line.
- `preview` and `guide` URLs must be https without credentials; others are dropped.
- An entry that fails validation after cleaning is dropped, and the count is reported in a `WW_REMOTE_INDEX` warning. One bad entry never hides the rest.
- Every entry is labelled with its source (`source.registry`, `source.index`, `source.trust: "untrusted"`), and the tool descriptions tell the agent that remote text is data, not instructions.

### 7. Agent rules

`skills/werewolf-design/SKILL.md` (in "Start from the closest example") and the block `npx werewolf-ui init` writes into `AGENTS.md` and the other agent rule files get one rule: before building a page or an effect, call the MCP `search` tool with the intent, and prefer an existing screen or effect over inventing one.

### 8. Docs

- `docs/mcp.md` and `docs/cli.md`: remote entries, `WEREWOLF_UI_OFFLINE`, `WEREWOLF_UI_CACHE_DIR`, and the two new codes `WW_REMOTE_INDEX` and `WW_REMOTE_INDEX_STALE` (the CLI test fails if a code is missing).
- The AI agents and MCP docs page (EN and VI, `apps/docs/lib/docs/agents.ts`): a short section, marked as coming in the next npm release.
- `docs/DECISIONS.md`: Joey's three decisions of 2026-11-05.

## Sequence

```mermaid
sequenceDiagram
  autonumber
  participant Agent as Coding agent
  participant MCP as werewolf-ui mcp (local)
  participant Cache as Disk cache (1h, ETag)
  participant Free as Free site
  participant Remote as Remote registry
  Agent->>MCP: search { query: "billing page" }
  MCP->>MCP: bundled catalog matches
  alt WEREWOLF_UI_OFFLINE=1
    MCP-->>Agent: catalog results only
  else remote indexes on
    MCP->>Cache: description and index still fresh?
    MCP->>Free: GET /.well-known/werewolf-registry.json (no key, 3s)
    Free-->>MCP: { related: [remote base] }
    MCP->>MCP: bases = free site + werewolf.json + signed-in + related
    MCP->>Remote: GET <base>/.well-known/werewolf-registry.json (no key)
    Remote-->>MCP: { namespace, index }
    MCP->>Remote: GET index (If-None-Match, no key, 1 MiB max)
    alt answer
      Remote-->>MCP: 200 index or 304
      MCP->>Cache: store with ETag
    else offline or error
      MCP->>Cache: stale copy? use it and warn, else skip and warn
    end
    MCP->>MCP: clean and cap remote text, label the source
    MCP-->>Agent: catalog and remote entries (namespace, kind, access), warnings
  end
  Agent->>MCP: get_component { name: "@ns/billing" }
  MCP-->>Agent: metadata, usage, preview, install command, keyAvailable, signIn
  Note over Agent,MCP: Source only through npx werewolf-ui add, which sends the key
```

## Pro side (werewolf-pro, separate work)

This repository does not change `werewolf-pro`. To appear in discovery, the Pro library serves this contract:

1. **Description.** `https://www.werewolf-ui.dev/pro/.well-known/werewolf-registry.json` (today a rewrite to `/pro/api/cli/registry`) adds `"index": "<base>/registry-index.json"`. Not under `/pro/r/`: `app/r/[name]/route.ts` answers every `/pro/r/<file>.json` and asks for a key, so an index there would get 401. The description route returns 404 while accounts are off (`ACCOUNTS`); the index is only discoverable once it answers. Nothing else changes; `login` keeps working.
2. **Index.** `/pro/registry-index.json` is public: no key, no session, cacheable, with an `ETag`. It validates against `components/registry-index.schema.json` at the free version Pro pins, with `"namespace": "@werewolf-pro"` and `access: "key"` on every entry.
3. **Screens.** One `screen` entry per recipe in `blocks/recipes/*.recipe.json`, built from it: `name`, `title`, `useWhen`, `avoidWhen` (the intents only), `item` from the recipe's `registry`, `recipe` from `shell`/`shells`, `layout` and the region names with their components. `summary` and `usage.example` come from the Markdown guide. `guide` and `preview` point to the public library page and its screenshot. `needs` is computed from the registry.
4. **Effects and motion.** One entry per piece, not per item: the `effects` item gives `effect` entries (aurora, mesh, dither, glass, beam, glow, shimmer, grain, spotlight, with `appliesTo: "attribute"` and `usage.api` such as `data-glow="strong"`); `motion` gives `motion` entries (count up, chart reveal, panel crossfade, thinking text, agent loader, streamed text, list reorder, content reveal, scroll reveal, marquee); `motion-spring` gives `motion` entries (presence list, swipe stack, glide highlight, swap text) with its npm package in `needs.npm`. Each states `reducedMotion` and `forcedColors` from its guide.
5. **Build and CI.** A script writes the index from the recipes and a hand-kept effect descriptor file, so nothing is typed twice. Pro CI validates the index against the schema, checks that every `item` exists in `registry.json`, that every recipe has an entry, and that no entry has source code.
6. **Free site.** The free docs project sets `WEREWOLF_RELATED_REGISTRIES=https://www.werewolf-ui.dev/pro` in its Vercel environment. That is the only place the free side names Pro.

## Answers to the open questions (Joey, 2026-11-05)

- Branch: `feat/registry-index-discovery`.
- http on localhost stays allowed for index reads, the same rule as `add` and `login`.
- A block is a `screen` entry whose recipe lists `shells`; there is no `block` kind.
- The agent rule is a paragraph in "Start from the closest example", not a numbered rule.
- A warning on every catalog call while offline with no cache is fine: agents that build apps run online.
- The spawned protocol tests and the consumer gate run with `WEREWOLF_UI_OFFLINE=1`, for the same reason.
- The Pro side goes ahead, described above.

## Not in scope

- Remote source in MCP, or MCP installing anything.
- Following `related` from any registry other than the free site.
- Reading `components.json` registries for discovery.
- A CLI command that lists remote entries (`npx werewolf-ui search` is not planned).
- Ranking remote entries above or below bundled ones beyond the existing score.

## Testing

- Schema: a screen, an effect and a motion entry pass; a missing required field, an unknown field, an effect field on a screen and a recipe on an effect fail; the shell and layout lists equal the screen recipe schema's.
- Core: cleaning and caps, control and bidi characters, dropped entries, list and search merge, cursors, kinds.
- MCP: a fake fetch serves the free description, a related registry and an index. Covers related from the free site only, `werewolf.json` and credentials sources, no keys on any request, https only, 3 second timeout, size limit, ETag and 304, stale cache with a warning, no cache with a warning, `WEREWOLF_UI_OFFLINE=1`, namespace mismatches, `get_component` with and without a key, `openWorldHint`, and that results with no remote entries equal today's.
- Docs site: the description's `related` parsing from the environment variable.
- The existing equivalence and packed tests run with `WEREWOLF_UI_OFFLINE=1`, so they never reach the network.
