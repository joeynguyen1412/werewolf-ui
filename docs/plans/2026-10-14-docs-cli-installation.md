# CLI installation across the docs site

**Goal:** Make the published Werewolf CLI the primary setup path on every existing site page and its agent-readable Markdown, in English and Vietnamese.

**Approved scope:** Joey approves the proposed CLI-first update on 2026-10-14. Keep registry installation as a secondary path and retain its endpoints. Execute inline in an isolated worktree from `origin/main`.

## Constraints

- Use `npx werewolf-ui` in every copyable CLI command.
- Document Node 20+, React 19, Tailwind CSS v4, supported Next.js app-router and Vite React TypeScript apps, and compiler aliases.
- Explain that `init` creates the CSS import and agent rules; `add` requires initialization.
- Keep manual import and downloaded CSS instructions within the alternative registry flow.
- Preserve existing section anchors where possible. No dependencies, tokens, component APIs or CLI runtime changes.

## Tasks

- [x] Update existing installation, component and Markdown tests to expect CLI setup before registry setup. Check every component in both languages and retain coverage of registry URLs.
- [x] Update `apps/docs/lib/docs/installation.ts`, `home.ts`, `skill.ts`, `reference.ts`, dictionaries, homepage and shared component renderer. Translate the installation CLI instructions and include a usable MCP process entry, lint, token export and help examples.
- [x] Run focused docs tests, full workspace tests, docs typecheck and production build. Review the diff, check rendered routes and agent Markdown, record the decision.
- [x] Commit and open a draft PR with pass counts and Chief of Staff review notice: [PR #146](https://github.com/joeynguyen1412/werewolf-ui/pull/146).

## Validation

Run `npm test -w @werewolf-ui/docs -- test/sidebar.test.tsx test/docs-pages.test.tsx test/agent-docs.test.ts` before and after the content update. Then run `npm run build:cli`, `npm test`, `npm run typecheck -w @werewolf-ui/docs`, and `npm run build -w @werewolf-ui/docs`. Check both language versions of the home, installation, design skill and component pages plus Markdown, and confirm `/r/button.json` still responds.
