# Werewolf CLI scaffold

Local alpha under review. This package is not published.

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
The executable and internal core bundle depend only on Node.js built-ins.
The build tools are development dependencies and are not included in the package.

Proprietary. All rights reserved.
