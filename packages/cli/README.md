# Werewolf CLI scaffold

Local alpha under review. This package is not published.

The help/version scaffold and offline catalog shipped on the repository's main
branch in PR #117. Pure core theme generation is implemented in A2, pending review.

The scaffold supports help and version with optional `--yes` and `--json`.
Installation, theme, lint, docs and MCP commands remain planned. An unavailable
command returns `WW_COMMAND` and exit code 2.

After building and installing the local tarball:

```bash
npx werewolf-ui --help
npx werewolf-ui --version --json
```

The package contains an offline, versioned catalog: handwritten component
source, draft specs, English usage, dependency metadata, default token data
and design rules. Component APIs retain their spec status.

For repository development:

```bash
npm run build:cli
npm test -w @werewolf-ui/core
npm test -w werewolf-ui
```

CLI JSON stdout contains one result document. Human errors go to stderr.
The internal core bundle includes the existing color engine and its MIT notices
in LICENSE. It loads its versioned token data from the packaged manifest, then
generates both modes, touch overrides, web CSS and actual engine checks without
filesystem or network calls. Consumer token writes remain planned for A3 and B4.
The build tools are development dependencies and are not included in the package.

Proprietary. All rights reserved.
