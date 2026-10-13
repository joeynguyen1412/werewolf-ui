# Werewolf

AI-agent-first design system for vibe coders. Tokens, components, CLI, MCP, docs and playground, built so an agent can generate UI that stays on-system.

Status: local CLI/MCP alpha implemented on main. Component APIs remain draft. Not published yet.

## v1 scope
- Handwritten React components, published as a registry (`@werewolf` namespace).
- Neutral JSON spec per component (`components/<name>.spec.json`), the source of truth for docs and future native codegen.
- Tokens in DTCG format, two layers: `tokens/seed.json` (user choices) and `tokens/alias.json` (role names). Built with Style Dictionary to CSS variables, a Tailwind v4 theme, JSON, SwiftUI and Compose.
- CLI: `npx werewolf-ui ...` (binary alias `wolf` after global install). Local alpha commands: `init`, `add`, `theme`, `lint`, `mcp` and `docs` (pending review); `tokens build` is planned. Every command supports `--yes`, `--json` and `--help`. Reference: [docs/cli.md](docs/cli.md).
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
