# Werewolf

AI-agent-first design system for vibe coders. Tokens, components, CLI, MCP, docs and playground, built so an agent can generate UI that stays on-system.

Status: the CLI/MCP alpha is published on npm as `werewolf-ui@0.1.0-alpha.0` (dist tags `latest` and `alpha`). Component APIs remain draft.

## v1 scope
- Handwritten React components, published as a registry (`@werewolf` namespace).
- Neutral JSON spec per component (`components/<name>.spec.json`), the source of truth for docs and future native codegen.
- Tokens in DTCG format, two layers: `tokens/seed.json` (user choices) and `tokens/alias.json` (role names). Built with Style Dictionary to CSS variables, a Tailwind v4 theme, JSON, SwiftUI and Compose.
- CLI: `npx werewolf-ui ...` (binary alias `wolf` after global install). Alpha commands: `init`, `add`, `theme`, `lint`, `mcp`, `tokens build` and `docs`. Every command supports `--yes`, `--json` and `--help`. Reference: [docs/cli.md](docs/cli.md).
- MCP server with 5 tools: `list_components`, `search`, `get_component`, `generate_theme`, `lint`.
- Docs site (Next.js) generated from specs, with `llms.txt` and a `.md` version of every page.

See [docs/DECISIONS.md](docs/DECISIONS.md), the [CLI reference](docs/cli.md), the [CLI README](packages/cli/README.md) and [local MCP documentation](docs/mcp.md).

## Layout
- `tokens/` seed + alias tokens
- `components/` component specs (JSON)
- `packages/cli` CLI (`werewolf-ui`)
- `packages/mcp` MCP server
- `registry.json`, `registry/werewolf` registry source (`@werewolf/button`, `@werewolf/utils`)
- `apps/docs` docs (`npm run dev`, http://localhost:3100)

## License
Proprietary. All rights reserved. Commercial terms TBD.
