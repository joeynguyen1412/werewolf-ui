# Pro repository split

Status: proposed, pending Joey. Nothing here exists yet. Checked against `origin/main` at `f0e724c` (2026-10-18).

Question: if Pro ships as page blocks and app templates under a paid license key ([docs/landing/presale.md](../landing/presale.md)), how should the code be split between repositories?

## What is true on `main` today

- This repository is public and MIT. AGENTS.md: "Everything in this repository is MIT, so never put Pro code here."
- `npx werewolf-ui add` is fully offline. It installs from the catalog bundled into the npm package (`packages/core`); no file in `packages/cli/src` or `packages/core/src` makes a network request. There is no remote registry client and no license key check.
- Registry items depend on each other by name through `registryDependencies` (every `registry:ui` item lists `@werewolf/tokens`).
- The MCP server has exactly five tools (`list_components`, `search`, `get_component`, `generate_theme`, `lint`).
- npm publication runs from this repository through `.github/workflows/publish.yml` with a trusted publisher and Joey's two-factor approval.
- Quality gates that Pro must also pass live here: `npx werewolf-ui lint`, the registry class test (`apps/docs/test/registry-classes.test.ts`), contrast checks in the token build.
- The backlog (Build waves, 2026-10-15) says patterns such as StatCard, AddressForm, OrderSummary and Listing card "ship as documented examples (docs page plus a registry example)", and that the Marketer builds one demo screen per wave. These sit close to what Pro would sell.

## Recommendation: two repositories

| Repository | Visibility, license | Owns |
| --- | --- | --- |
| `werewolf-ui` (this one) | Public, MIT | Tokens, theme generator, components, CLI, MCP server, lint, docs site, the `/pro` landing page, the block format, one or two free sample blocks |
| `werewolf-pro` (new) | Private, Pro license | Page blocks, app templates, block recipes, the Pro registry build, a preview app for screenshots, the license check endpoint |

The direction is one way: Pro depends on the public packages, never the reverse. The public repository defines every format and tool; Pro only supplies content.

Not proposed: a third repository for the license service. It is one small endpoint and lives in `werewolf-pro` until there is a reason to move it.

### Inside `werewolf-pro` (planned layout)

```
werewolf-pro/
  LICENSE                  Pro license (terms pending)
  package.json             devDependency: werewolf-ui pinned to an exact version
  registry.json            Pro items, namespace @werewolf-pro
  registry/pro/blocks/     sign-in, settings, billing, dashboard, pricing, ...
  registry/pro/templates/  saas-dashboard, admin, mobile-first, ...
  blocks/<name>.block.json recipe: when to use, what to fill in, starter prompt
  apps/preview/            renders every block in light and dark for screenshots and tests
  api/                     license check, serves gated /r/<name>.json
```

## The contract between the two repositories

These are the pieces the public repository has to ship before Pro can exist. Each is MIT, useful on its own, and goes through the normal PR flow here.

1. **Block format.** A schema for blocks and recipes next to `components/spec.schema.json`, so the CLI, MCP and docs read Pro content without knowing it is Pro. A block is a `registry:block` item whose `registryDependencies` name free components (`@werewolf/button`, `@werewolf/card`).
2. **Remote registries in `add`.** `npx werewolf-ui add @werewolf-pro/settings-page` fetches the item from a configured URL, sends the key from an environment variable (name not final, e.g. `WEREWOLF_PRO_KEY`) as a bearer header, resolves free dependencies from the bundled catalog, then runs the same write plan, import remapping and rollback as today. This is the first network code in the CLI: it needs new `WW_*` codes (no key, bad key, offline, item not found) in [docs/cli.md](../cli.md), and a manual Consumers run before release.
3. **MCP reads remote indexes.** The five tools stay. `list_components` and `search` may include Pro items with `pro: true` and their recipe summary; `get_component` returns source only when a key is set. Whether free users see Pro names (an upsell) is a decision for Joey.
4. **Free sample blocks.** One or two blocks in this repository under MIT. They prove the format end to end in this repository's tests, and let buyers judge quality before paying (already listed under "Before publishing" in the presale draft).
5. **Gates Pro can run.** Pro CI runs `npx werewolf-ui lint registry/` from the pinned version and a typecheck against the free components it installs. If the registry class rules are only in a docs test today, move the checks Pro needs into `lint` so they ship with the package.

## Where free ends and Pro begins

Without a line, the backlog's documented patterns and wave demo screens drift into the same space as Pro blocks. Proposed rule:

| Free (this repository) | Pro |
| --- | --- |
| Components | Whole sections and pages |
| Small patterns inside one surface: StatCard, CouponInput, a Card with Metadata, an address Field group | Page blocks that combine several surfaces: settings page, billing page, checkout page, dashboard page |
| Docs examples that show one component's props | Multi-page app templates with routing and layout |
| Wave demo screens shown as live previews or screenshots on the docs site | The source code of those demo screens, if Joey wants them sold |

The last row is the one to decide: the wave demo screens are the most natural first Pro blocks, but only if their code is not committed here.

## Hosting and the license check

- The Pro registry JSON is not static public files. A small endpoint in `werewolf-pro` checks the key against the checkout provider's license API (cached), then returns `/r/<name>.json`.
- Limits per key (activations, seats for the team license) follow the license terms, which are open.
- Buyers get source code in their project, like the free components. The key gates the download only; no runtime checks or obfuscation in delivered code.

## Alternatives considered

- **Private folder in this repository.** Rejected. It breaks the "everything here is MIT" rule, git history keeps anything committed once, and every agent working here could read or leak it.
- **One private monorepo with a public mirror.** Rejected for now. Mirroring needs a sync job that must never copy Pro paths, and the npm trusted publisher, issues and PR history are tied to this public repository.
- **Pro as a separate npm package.** Rejected. Blocks are copied into the user's project like components, so a package adds a second install path, and buyers would need private npm access instead of one license key.

## Order of work

1. **Pre-sale (no code split needed).** Landing page and checkout only. The `/pro` page can live in the docs site here because it is marketing copy, not Pro code.
2. **Only if the 30-day target is met.** Public PRs here, each small: block schema; free sample block; remote registry and key support in `add`; MCP remote index; any lint changes Pro needs. Release a new `werewolf-ui` alpha.
3. Create `werewolf-pro`, pin that alpha, build the license endpoint, then blocks and templates.
4. Update AGENTS.md (repo map, the Pro rule) and the presale page's "Coming" list as each piece lands on `main`.

## Open items for Joey

- Approve or change the two-repository split.
- Pro namespace and key variable name: decided 2026-10-19, `@werewolf-pro` and `WEREWOLF_PRO_KEY` ([DECISIONS](../DECISIONS.md)).
- Where the free/Pro line falls, and whether wave demo screen code is free or Pro.
- Whether MCP lists Pro items to users without a key.
- Which free sample blocks to ship.
- Activation and seat limits per key (follows the license terms).
