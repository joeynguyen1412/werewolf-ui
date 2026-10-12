# Werewolf CLI (local alpha)

Local alpha under review. This package is not published.

The help/version scaffold and offline catalog shipped on the repository's main
branch in PR #117. Pure core theme generation shipped in PR #118.
The portable token writer shipped in PR #119. B1 project detection, config,
path policy and package-manager adapters shipped in PR #120. B2 idempotent init
and reversible consumer writes shipped in PR #121. B3 component installation is
implemented in the current PR, pending review.

The CLI supports help, version, init and add with optional `--yes` and `--json`.
Theme, lint, docs and MCP commands remain planned. An unavailable
command returns `WW_COMMAND` and exit code 2.

After building and installing the local tarball:

```bash
npx werewolf-ui --help
npx werewolf-ui --version --json
npx werewolf-ui init --yes --json
npx werewolf-ui add button input dialog --yes --json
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
failures can leave partial output. B2 consumer init uses the reversible write
planner described below. CLI theme commands remain planned for B4.

The writer's serialization dependencies are bundled, with their license texts
and notices in `dist/THIRD-PARTY-NOTICES.txt`. No runtime dependency installation
is required. Pack/install/export checks cover Node 20 and preserve the repository
build's output bytes, including the current native mouse sizes. Native touch
sizes remain open for E1. The build tools remain development dependencies.

B1 exposes internal project modules in the local tarball: `dist/project.mjs`,
`dist/paths.mjs` and `dist/package-manager.mjs`. B2 consumes these modules for init.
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
ancestors. Detection is read-only. B2 revalidates paths and current bytes
immediately before each file commit.

`installDependencies({project,specs,spawn})` sorts and deduplicates specs,
rejects version conflicts before spawning, preserves exact pins and returns
`{installed}`. It supports all four adapters through argument arrays with no
shell. On Windows it locates native executables or resolves standard `.cmd`
launchers to their underlying scripts, then invokes Node directly. Unsupported
custom launchers fail with remediation. Subprocess errors include the exit code
or signal and up to 8 KiB of trailing stderr, without writing to CLI stdout.
Windows launcher resolution is tested with fixtures; real consumer installs
across package managers remain part of E3.

The configuration and source parser dependencies are pinned in the build manifest,
with ISC, MIT and Apache-2.0 license texts included in the tarball's notices. They are bundled for offline
use, so the tarball does not install them as separate runtime dependencies.

B2 init creates werewolf.json and a default DTCG seed only if absent. A valid
existing seed supplies the generated stylesheet and retains all bytes and
metadata. Invalid seeds, missing styling imports, incompatible config and file
conflicts fail before mutation. Init adds one relative theme import after the
styling import, preserving the CSS BOM, newline style, comments and rules.
Use --css, --seed, --output and --package-manager to select explicit defaults;
edit an existing werewolf.json explicitly when changing its stored choices.

Init installs .agents/skills/werewolf-design/SKILL.md, a managed block delimited
by <!-- werewolf:start --> and <!-- werewolf:end --> in AGENTS.md, and a
Werewolf-only .cursor/rules/werewolf.mdc. Surrounding agent instructions stay
intact. It does not install dependencies or write MCP client configuration.
The core's internal getInitAssets() returns isolated copies of the selected
package's default DTCG seed and design rules.

The ownership record .werewolf/managed.json stores version 1 SHA-256 hashes of
managed generated files. Keep it with the generated files. Identical files skip;
unmodified recorded files can update when the seed or packaged rules change.
Different unrecorded files and edited generated files produce WW_CONFLICT,
including in a non-TTY session. --yes never authorizes an overwrite. To replace
one reviewed generated file explicitly:

```bash
npx werewolf-ui init --overwrite styles/werewolf.css --yes --json
```

--overwrite accepts repeated, exact generated paths. It cannot select the seed,
config, app CSS, AGENTS.md or ownership record. Preserve or move edits aside if
you do not want to overwrite them. Malformed blocks, duplicate imports and
invalid ownership records include remediation in their diagnostics.

The internal planInit({project,core}) returns ordered files and conflicts.
Each entry has path, before (exact bytes or null), after (exact bytes) and
ownership (generated, component or user-managed-block). applyWritePlan accepts
an explicit overwrite path list, preflights all entries, stages alongside each
destination and renames. It checks current bytes and physical targets before
each commit, including unchanged seed/config read guards. A failed write restores
committed originals and removes new files and empty directories. Existing modes
are retained. If restoration itself fails or concurrent edits prevent it, the
error lists unresolved paths and retained backup files for recovery. This is an
in-process rollback contract, not recovery from process termination or power loss.

runCli(argv, io) returns {exitCode,result} without writing to process streams.
Injected stdout/stderr receive one result; the production bin serializes once.
JSON is one document on stdout. Success is exit 0, operational conflicts exit 1,
and invalid options, seeds or project configuration exit 2.

B3 add requires an initialized app. Missing config, seed or ownership record returns
WW_NOT_INITIALIZED with the npx werewolf-ui init action. It resolves one or more
component names and their registry dependencies in topological order, once per
item. Utility and token registry items are local files, never external packages.
Component APIs remain draft. Theme, lint and MCP commands remain planned.

Add maps UI, lib and hooks source into the configured compiler aliases and
directories. It parses source and edits only module specifiers under the known
registry prefix. Directives, package imports (including server icon imports),
comments, other strings, quote style and surrounding bytes remain intact.
Unparseable or unmappable source fails before installation.

Add keeps existing seed and stylesheet bytes, including custom CSS. It skips the
registry token item's default content. Only a missing generated stylesheet is
rebuilt from the existing seed, with both themes checked first. A missing app
CSS import needs an explicit init repair; add never performs a hidden init.

Identical component files skip. Any differing component or utility file conflicts,
even if its bytes match the ownership record from an earlier package version.
Use an exact path to select each file you have reviewed for replacement:

```bash
npx werewolf-ui add button --overwrite src/components/ui/button.tsx --yes --json
```

The selection applies only to component files in this request and a missing
generated output being restored. It cannot overwrite seed, config, app CSS, agent
instructions or ownership records. Existing theme edits stay intact.

The internal planAdd({project,core,names}) returns {writes,dependencySpecs,componentNames}.
Writes use B2's WritePlan and ownership ledger. Conflict, byte, physical-target and
root-confinement preflight runs before the package manager. Compatible declared
dependencies skip installation; incompatible declarations and differing exact pins
return WW_DEPENDENCY_CONFLICT before any subprocess. Ranged and pinned installs
run separately so the package manager retains exact pins. Equivalent repeated
adds invoke no installer and write no files.

Dependencies install first, then staged component files commit with byte and
physical-target guards. Manager failure commits no component files. Diagnostics
include actual package.json and lockfile changes, inspection failures and bounded
installer stderr. Failed file commits reuse B2 rollback and report the dependencies
already installed. File rollback does not undo external installation: manifests,
lockfiles and node_modules may retain changes. Review the diagnostics before
retrying; the CLI does not delete node_modules or regenerate unrelated lockfiles.

B3 adds a pinned source parser build dependency, typescript 5.9.3 (Apache-2.0),
already present in the docs workspace. Its license and third-party notice text
ship in dist/THIRD-PARTY-NOTICES.txt. The parser is bundled into the executable,
so consumers do not resolve an unpublished workspace or parser package at runtime.
The local tarball regression runs actual npm installation, repeated add and edited
component refusal outside the repository. Real installs across all four managers
and complete rendered app acceptance remain later delivery tasks.

Proprietary. All rights reserved.
