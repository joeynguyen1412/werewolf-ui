# Werewolf CLI scaffold

Local alpha under review. This package is not published.

The help/version scaffold and offline catalog shipped on the repository's main
branch in PR #117. Pure core theme generation shipped in PR #118.
The portable token writer shipped in PR #119. B1 project detection, config,
path policy and package-manager adapters are implemented in the current PR,
pending review.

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

Since A3, `core.buildTokens({seed,out,platforms})` writes selected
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

B1 exposes internal project modules in the local tarball: `dist/project.mjs`,
`dist/paths.mjs` and `dist/package-manager.mjs`. Consumer commands remain planned.
`detectProject({cwd,overrides})` reads only the selected app's configuration and
returns root, framework, packageManager, config, reactVersion, tailwindVersion
and absolute `paths` (css, seed, output and directories). It requires Node 20+,
React 19 and styling version 4. Installed metadata takes precedence; otherwise,
the entire declared range must establish a supported major version.

Version 1 `werewolf.json` accepts framework, packageManager, css, seed, output,
aliases (ui, lib, hooks) and directories (ui, lib, hooks). `schemaVersion: 1` is
required in a stored config; other fields may be omitted. Overrides take
precedence over stored values, then compatible `components.json` mappings,
then detected defaults. Unknown fields and incompatible registry settings fail.
All targets are relative to the selected root. Defaults are tokens/seed.json,
styles/werewolf.css and the compiler's mapped component, lib and hooks folders.
The app CSS input, seed and generated output must be separate files.

Detection recognizes the two app-router CSS locations and the Vite src CSS
location in the plan. Competing CSS files and lockfiles require explicit choices.
Workspace roots require selecting the app directory. Existing compiler aliases
are read from JSON with comments, local relative extends and direct project
references; they are never rewritten. External compiler extends, multiple
extends and ambiguous mappings require a local unambiguous alias config.

The shared `resolveProjectPath({root,relativePath,mustExist})` export in
`dist/core.mjs` validates reads and future write targets, including symlink
ancestors. Detection is read-only. Later writers must revalidate paths and
current bytes immediately before committing a write, as specified by B2.

`installDependencies({project,specs,spawn})` sorts and deduplicates specs,
rejects version conflicts before spawning, preserves exact pins and returns
`{installed}`. It supports all four adapters through argument arrays with no
shell. On Windows it locates native executables or resolves standard `.cmd`
launchers to their underlying scripts, then invokes Node directly. Unsupported
custom launchers fail with remediation. Subprocess errors include the exit code
or signal and up to 8 KiB of trailing stderr, without writing to CLI stdout.
Windows launcher resolution is tested with fixtures; real consumer installs
across package managers remain part of E3.

The two parser dependencies are pinned in the build manifest, with ISC and MIT
license texts included in the tarball's notices. They are bundled for offline
use, so the tarball does not install them as separate runtime dependencies.

Proprietary. All rights reserved.
