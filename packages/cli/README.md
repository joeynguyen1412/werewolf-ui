# Werewolf CLI scaffold

Local alpha under review. This package is not published.

The help/version scaffold and offline catalog shipped on the repository's main
branch in PR #117. Pure core theme generation shipped in PR #118.
The portable token writer is implemented in A3, pending review.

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
filesystem or network calls.

In A3 (pending review), `core.buildTokens({seed,out,platforms})` writes selected
web, iOS or Android artifacts plus both JSON mode files. It inherits missing seed
choices from the manifest and requires a non-empty list of unique platforms.
It validates and formats every requested artifact before creating directories.
Data and contrast failures leave existing files untouched; filesystem write
failures can leave partial output. Consumer overwrite and transaction policy
remain planned for B2, and CLI token commands remain planned for B4.

The writer's serialization dependencies are bundled, with their license texts
and notices in `dist/THIRD-PARTY-NOTICES.txt`. No runtime dependency installation
is required. Pack/install/export checks cover Node 20 and preserve the repository
build's output bytes, including the current native mouse sizes. Native touch
sizes remain open for E1. The build tools remain development dependencies.

Proprietary. All rights reserved.
