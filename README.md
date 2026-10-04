# Werewolf

AI-agent-first design system for vibe coders. Tokens, components, CLI, MCP, docs and playground, built so an agent can generate UI that stays on-system.

Status: v1 in planning. Not published yet.

## v1 scope
- React on top of shadcn, published as a shadcn registry (`@werewolf` namespace).
- Neutral JSON spec per component (`components/<name>.spec.json`), the source of truth for docs, playground and future native codegen.
- Tokens in DTCG format, two layers: `tokens/seed.json` (user choices) and `tokens/alias.json` (role names). Built with Style Dictionary to CSS variables, JSON, SwiftUI and Compose. A Tailwind export is planned, not built yet.
- CLI: `npx werewolf-ui ...` (binary alias `wolf` after global install). Every command supports `--yes` and `--json`.
- MCP server with 5 tools: `list_components`, `search`, `get_component`, `generate_theme`, `lint`.
- Docs site (Next.js) generated from specs, with `llms.txt` and a `.md` version of every page.

See [docs/DECISIONS.md](docs/DECISIONS.md).

## Layout
- `tokens/` seed + alias tokens
- `components/` component specs (JSON)
- `packages/cli` CLI (`werewolf-ui`)
- `packages/mcp` MCP server
- `apps/docs` docs + playground

## License
Proprietary. All rights reserved. Commercial terms TBD.
