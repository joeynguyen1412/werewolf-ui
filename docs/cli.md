# Werewolf CLI reference

The CLI is published on npm as `werewolf-ui@0.2.5` (dist tag `latest`; `0.1.0-alpha.0` was the first prerelease and `0.1.0-beta.9` the last). The docs site's [CLI page](https://www.werewolf-ui.dev/docs/cli) renders the diagnostic code table below. Every command below runs from the consumer app as `npx werewolf-ui ...`. To try unreleased changes, install a locally packed tarball as described in [packages/cli/README.md](../packages/cli/README.md).

| Command | Purpose | Reads a consumer project | Writes files |
| --- | --- | --- | --- |
| `init` | Seed, generated token CSS, theme import and agent rules. `--platform ios` or `android` writes native tokens and the runtime | Yes | Yes, staged with rollback |
| `add <name...>` | Component source and its dependencies, from the bundled catalog or a remote registry | Yes, initialized | Yes, staged with rollback; runs the package manager |
| `update` | Compare installed web components and the token CSS with this CLI version, and write the new ones with `--apply` | Yes, initialized | Only with `--apply`, staged with rollback; runs the package manager |
| `login [registry]` | Sign in to a remote registry in the browser and save its key | Reads `werewolf.json` if present | The key file in the user config folder; adds the registry to `werewolf.json` |
| `logout [namespace]` | Remove a saved key and revoke it at the registry | No | The key file only |
| `theme` | Change seed choices and regenerate token CSS | Yes, initialized | Seed and generated CSS together |
| `lint [paths...]` | Static styling checks, optional safe fixes | Yes (init optional) | Only with `--fix` |
| `hook` | Post-edit agent hook: reads a harness event from stdin, lints the edited file and prints a reminder JSON document on findings | Yes, initialized | Never |
| `mcp` | Local stdio server with eight tools, seven of them read-only | Any existing directory | Never |
| `check <url...>` | Screenshots of running pages at desktop and phone width, both themes, with named render findings | No | Screenshots in a new temporary folder only |
| `tokens build` | Export token artifacts for one platform | Yes, initialized | Artifacts under `--out`, staged with rollback |
| `docs [component]` | Docs page URL, opened in an interactive terminal | No | Never |

## Global behavior

```bash
npx werewolf-ui --help
npx werewolf-ui add --help
npx werewolf-ui --version --json
```

- `--help` (or `-h`) alone prints every command. `<command> --help` prints only that command's usage and options; it loads no project or catalog. Unknown commands, such as `publish`, return `WW_COMMAND` with exit 2.
- `--yes` is accepted by every command. No command prompts. `--yes` never authorizes an overwrite; only an exact `--overwrite <path>` does.
- `--json` prints exactly one result document on stdout and nothing else. Without it, results go to stdout and diagnostics to stderr.
- Options take one value each (`--cwd <path>`, not `--cwd=<path>`). Repeating a single-value option is an error. Only `--overwrite` repeats.
- `mcp` is the streaming exception: stdout carries protocol messages even with `--json`, and startup failures use stderr and the exit code.

### Result document

```json
{
  "schemaVersion": 1,
  "command": "docs",
  "ok": true,
  "data": { "url": "https://www.werewolf-ui.dev/components/button", "opened": false },
  "diagnostics": []
}
```

A failure keeps the same five keys, with `ok: false`, `data: null` and at least one diagnostic `{ code, message, details? }`. Lint is the exception: when it finds errors it returns `ok: false` and exit 1 but keeps the full report in `data`, with the findings in `diagnostics`. Lint and docs also report warnings in `diagnostics` on success.

### Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Success. Lint found no errors (warnings may remain). Docs could not open a browser but printed the URL. |
| 1 | Operational failure: conflict, write or install failure, missing assets. Lint found errors or truncated its report. |
| 2 | Invalid arguments, unknown component or registry item, invalid seed, or unsupported or ambiguous project configuration. |
| 130 | Cancelled (lint and file transactions). |

## Commands

### init

```bash
npx werewolf-ui init --yes --json
npx werewolf-ui init --cwd ./apps/web --package-manager pnpm --yes --json
npx werewolf-ui init --agent claude,copilot --yes --json
npx werewolf-ui init --hook --yes --json
npx werewolf-ui init --platform ios --yes --json
npx werewolf-ui init --platform android --yes --json
npx werewolf-ui init --platform ios --project App.xcodeproj --yes --json
npx werewolf-ui init --platform android --module app --yes --json
```

| Option | Value |
| --- | --- |
| `--cwd` | Consumer app directory. Default: current directory. Workspace roots are rejected; select the app. |
| `--css` | App stylesheet that imports the styling framework. |
| `--seed` | Seed path. Default `tokens/seed.json`. |
| `--output` | Generated token stylesheet. Default `styles/werewolf.css`. |
| `--package-manager` | `npm`, `pnpm`, `yarn` or `bun`. Required when there is no lockfile and no `packageManager` field, or when they disagree. |
| `--color-mode` | `light`, `dark` or `system`: which mode sits on `:root`. Both modes are always installed. Default: the mode the app shows today (a class or `data-theme` on `<html>`, a theme provider's `forcedTheme` or `defaultTheme`, `<meta name="color-scheme">`, `color-scheme` on `:root` or `html`, or a `prefers-color-scheme` media query), else `light`. A `werewolf.json` from before color modes keeps `dark`. Other values return `WW_ARGUMENT`, exit 2. From `0.1.0-beta.1`; `0.1.0-beta.0` always puts dark on `:root`. |
| `--agent` | Coding agents to write rules for: `claude`, `copilot`, `windsurf`, `gemini`, `cline`, `cursor`, `codex`, `jules`, `amp`, `other` (AGENTS.md only) or `all`. Comma list or repeated. Default: `cursor` plus every agent detected from the environment or project files. Unknown ids return `WW_PROJECT_CONFIG`, exit 2. |
| `--hook` | Install post-edit lint hooks for supported selected agents: Claude Code (`.claude/settings.json`, `PostToolUse` matcher `Edit\|Write`) and Cursor (`.cursor/hooks.json`, `postToolUse` matcher `^Write$`). Opt in; without it, init prints a hint when a selected agent supports hooks. |
| `--platform` | `ios` or `android`. Without it, init stays the web init above. `--platform web` is that same web init. Any other value returns `WW_PLATFORM`, exit 2, before the project is read. |
| `--project` | One Xcode project path when the selected directory contains several. iOS only. |
| `--module` | Gradle app module path. Android only. A library module and a multi-module root both accept it. `--cwd` on the app module's own directory works too. |
| `--overwrite` | Exact generated path to replace after review. Repeatable. |

Creates `werewolf.json` (with `"platforms": ["web"]` on a fresh web init) and the default seed only if absent; an existing valid seed is never rewritten. Writes the generated stylesheet, one theme import after the styling import, `.agents/skills/werewolf-design/SKILL.md`, a managed block in `AGENTS.md`, the selected agents' rule files (default `.cursor/rules/werewolf.mdc`; see [packages/cli/README.md](../packages/cli/README.md) for the per-agent list) and the ownership record `.werewolf/managed.json`. `--json` adds `data.agents` with the selection source (`flag`, `env`, `marker` or `default`). A repeat run with no changes writes nothing.

`platforms` in `werewolf.json` lists the project's targets (`web`, `ios`, `android`) and serves as the agent's platform switch: the design skill tells coding agents to read `platforms` before writing UI and load `references/native.md` when `ios` or `android` is present. When `platforms` lists more than one platform, agents follow the platform named in the request or ask which target the task is for. Existing configs without `platforms` remain valid and are treated as web unless native project files exist.

With `--hook`, init adds a `npx werewolf-ui hook` entry to each supported selected agent's hook manifest (`.claude/settings.json` for Claude Code, `.cursor/hooks.json` for Cursor), keeps every other key and hook, and refuses to rewrite invalid JSON (`WW_CONFLICT`). The exact entry is recorded under `hooks` in `.werewolf/managed.json`, so a repeat `init --hook` refreshes only its own entry. If you remove the entry by hand, a later `init` without `--hook` respects the removal and does not put it back unless `--hook` is passed again.

`--platform ios` or `--platform android` uses the native project markers instead of `package.json`. It writes `werewolf.json` (or adds `platforms` and `native` to an existing web config), the seed when it is absent, the token files and the runtime. An existing web config keeps its fields, including `registries`, and gains the native section. A repeat run writes nothing. The same write plan, ownership record, `--overwrite` and `--yes` rules apply: edited token or runtime files conflict until their exact path is passed to `--overwrite`, and `--yes` does not authorize that. `--json` lists every planned file in `data.files` with `path`, `action` and `platform`.

The configured folder is `native.ios.directory` or `native.android.directory`. The first run uses `Sources/Generated` on iOS. On Android it uses `native.android.package` when that is already set, otherwise the `namespace` in the app module's build script, otherwise `package` in `src/main/AndroidManifest.xml`, otherwise `dev.werewolfui`, and the folder `src/main/kotlin/<package>`. A later run keeps the directory and package stored in `werewolf.json`. Token files go in `Tokens` or `tokens`, and the runtime in `Runtime` or `runtime`, under that folder. Kotlin packages are `<package>.tokens` and `<package>.runtime`. A later init rewrites only the files in those two folders. Component files in the configured folder, including one placed beside `Tokens` or `tokens`, stay byte for byte. `--overwrite` cannot select them. No package-manager process runs.

`--project <path>` is for iOS when the selected directory contains more than one Xcode project. `--module <name>` is for Android when the selected directory is a library module or a Gradle multi-module root. Both need `--platform`.

Init checks Geist and JetBrains Mono separately, by font file name (`.ttf`, `.otf`, `.woff`, `.woff2`, `.ttc`). The notice names only the families that are missing, then how to add them (Xcode target or Swift package resources, and `res/font` on Android) and the SIL Open Font License, Version 1.1. A project that already has Geist still gets the JetBrains Mono notice, because technical text would otherwise fall back to the system font. It never adds font files. A mention of the names in other files is not a font file.

`--json` adds `data.colorMode`: `value`, `source` (`flag`, `config`, `legacy`, `detected` or `default`) and, when detected, `decidedBy` and every `evidence` signal with its file and line. A hint repeats it in words. `system` puts light on `:root` and dark under `@media (prefers-color-scheme: dark)` unless the root sets `data-theme="light"`; `data-theme` switches any subtree in every mode. To change the mode later, run `theme --color-mode`: init reports a conflict when `--color-mode` differs from a stored `colorMode`. From `0.1.0-beta.1`; `0.1.0-beta.0` returns no `data.colorMode`.

Before writing, web init checks every project requirement in one run when a React, Next.js, Vite, Vue, Nuxt, Svelte, SvelteKit, Angular or Tailwind app (or `--css` / `--platform web`) is present: Node.js 20 or newer, an app `package.json` that is not a workspace root, at most one of Next.js and Vite, a lockfile or `packageManager` field, React 19 (Vue 3 in a Vue or Nuxt app, Svelte 5 in a Svelte or SvelteKit app, Angular 21 or 22 in an Angular app) and Tailwind CSS 4 declared and installed, one app stylesheet with exactly one unconditional `@import "tailwindcss";`, and a compiler `paths` alias in `tsconfig.json` or `jsconfig.json`. One unmet requirement returns its own code. Several return one `WW_PROJECT_REQUIREMENTS` diagnostic that lists them all, with each code and message in `details.failures`. A check that needs a failed input is skipped until that input is fixed: an invalid `werewolf.json` or `components.json` skips the lockfile, stylesheet and alias checks, and the stylesheet import is read only once one stylesheet is found. When no web app is present yet (including an empty directory), `init` writes `werewolf.json`, the seed, generated token CSS, and agent rules without requiring `package.json` or a CSS framework; running `init` again after scaffolding a web app wires the stylesheet import and component aliases.

### add

```bash
npx werewolf-ui add button input dialog --yes --json
npx werewolf-ui add button --overwrite src/components/ui/button.tsx --yes --json
npx werewolf-ui add button --platform ios --yes --json
npx werewolf-ui add button --platform android --yes --json
```

Options: `--cwd`, `--package-manager`, `--platform ios|android`, `--overwrite <component-path>` (repeatable). Requires `init`. Resolves registry dependencies in order, maps imports to the app's compiler aliases, installs missing npm dependencies first, then commits files. npm installs pass `--no-audit` and `--no-fund` so a stalled registry advisory request cannot hold the command. Identical files skip. Any differing component file conflicts until its exact path is passed to `--overwrite`. Existing seed and stylesheet bytes are preserved; only a missing generated stylesheet is rebuilt from the current seed.

`--platform ios` writes `Werewolf<button>.swift` into `native.ios.directory`. `--platform android` writes the Kotlin file into `native.android.directory` and rewrites its package to `native.android.package`. Those files sit beside `Tokens` or `tokens`, not inside them. A repeat run writes nothing. A differing file conflicts until `--overwrite` names that exact path. `--yes` does not authorize the overwrite. The ownership record stores `{ hash, platform }` for each native component. Web files stay plain hashes. No package-manager process runs.

A component with no native status for that platform returns `WW_NATIVE_UNSUPPORTED`, exit 2. The message gives `Status:` and `Deferred:`.

`add @<namespace>/<item> --platform ios` (or `android`) installs a remote native item, for example a licensed Pro screen: `npx werewolf-ui add @werewolf-pro/<item> --platform ios`. The item is fetched with the key saved by `login` (or the project's registry headers) before any file is planned. It installs only the files of that platform, typed `registry:native-ios` or `registry:native-android`, with `target` relative to `native.<platform>.directory` (Swift files end in `.swift`, Kotlin files in `.kt`; targets under `Tokens` or `tokens`, hidden folders or outside the folder are refused with `WW_REGISTRY_RESPONSE`). Web files in the item are ignored. The free components in its `registryDependencies` install through the bundled path above. On Android, every `package` and `import` line that starts with `dev.werewolfui` is rewritten to `native.android.package`; nothing else in the file changes. Without a valid key the command stops with `WW_REGISTRY_AUTH` (or `WW_REGISTRY_ACCESS`) and names `npx werewolf-ui login <namespace>`. An item, or a bundled dependency, with no output for the platform returns `WW_NATIVE_UNSUPPORTED` and names it. Nothing is written in any of these cases. `data.registryItems` lists the remote items installed.

#### Remote registries

```bash
npx werewolf-ui add @acme/settings-page --yes --json
```

A name `@<namespace>/<item>` installs from a remote registry; `@werewolf/<item>` and a bare name use the bundled catalog. The namespace comes from `registries` in `werewolf.json` (or `components.json`, same shape, `werewolf.json` wins), or from a registry saved by `login` when the app has no entry:

```json
{
  "registries": {
    "@acme": {
      "url": "https://acme.example/r/{name}.json",
      "headers": { "Authorization": "Bearer ${ACME_KEY}" }
    }
  }
}
```

- `url` must contain `{name}` and use https (http only on localhost). A plain string is the same as `{ "url": ... }`. `params` adds query parameters. `@werewolf` cannot be remapped.
- `${NAME}` in a header or parameter reads the environment. A header whose variables are unset is left out; then the key saved by `login` is sent, but only to the exact `url` it was saved for. Review `registries` in an app you did not write: header values go to that registry.
- The CLI fetches the item, then its `registryDependencies`: other names in the same or another configured namespace are fetched too; `@werewolf/<name>` and bare names install from the bundled catalog. URL dependencies of a namespaced item are refused.
- Files land by `target`, moved to the app's directories: `components/ui/` to the ui directory, `components/` to its parent, `lib/` and `hooks/` to those directories, `~/` and anything else from the app root. Hidden paths, `node_modules`, `package.json`, lockfiles and compiler or registry config are refused. Imports of `@/components/ui/`, `@/components/`, `@/lib/` and `@/hooks/` are mapped to the app's aliases.
- Remote files are recorded in `.werewolf/managed.json` and follow the same conflict and `--overwrite` rules as components. An npm dependency listed without a version takes the version another item requests.
- Items using `devDependencies`, `css`, `cssVars`, `envVars` or `tailwind` are refused for now. The response is capped at 8 MiB and 64 items; each request times out after 30 seconds.
- `--json` adds `data.registryItems`, the remote items installed (a URL item is listed by its URL).

#### Item URLs (from 0.1.0-beta.1)

```bash
npx werewolf-ui add https://www.werewolf-ui.dev/r/button.json
npx werewolf-ui add https://acme.example/r/hero.json --yes --json
```

A full URL to a registry item JSON installs that item, with no `registries` entry. The URL must use https (http only on localhost) and carry no credentials; the item name is the file name without `.json` and must match the item's `name`.

- The request sends no headers and no saved `login` key, and a redirect is refused (`WW_REGISTRY_RESPONSE`).
- `registryDependencies` may be names (as above) or URLs, under the same https rule. A URL on the Werewolf site (`https://www.werewolf-ui.dev/r/<name>.json`) of an item the CLI bundles installs the bundled item, so `tokens` never replaces the theme init wrote. A site URL of an item the CLI does not bundle yet is fetched like any other URL.
- Files, imports, conflicts, limits and npm dependencies follow the remote registry rules above: the same allowed directories, the same refused paths, and installs without package scripts.

### update

Since 0.2.5.

```bash
npx werewolf-ui@latest update
npx werewolf-ui@latest update --apply
npx werewolf-ui@latest update --json
```

Options: `--apply`, `--cwd`, `--package-manager`. Requires `init`. Without `--apply` it previews, writes nothing and needs no lockfile. It takes no component names: it finds the installed components from the files recorded in `.werewolf/managed.json` that still exist. Use `@latest`, because the record holds no version and an older CLI would offer its older files.

- **Updated**: a file that still matches its recorded hash. CRLF line endings are not an edit and are kept.
- **Added**: a file, or a missing npm package, that an updated component now needs. A component you deleted is not installed again.
- **Kept**: a file you edited, or created at a path a component needs, when this version has different content for it. It is never written. To take the new version, pass its path to `add <name> --overwrite <path>`. A file a formatter rewrote counts as edited. An edited file with no newer version is not listed.
- The token CSS follows the same rules and is generated from the app's own seed and color mode.
- A component that left the catalog, and recorded files from a remote registry, are listed and left alone. A remote item installed at the path of a bundled component is treated as that component.
- Native files are not updated: run `add <name> --platform ios` or `android` again. Agent rules and the design skill are refreshed by `init`.

`data` holds `version`, `applied`, `updated`, `added`, `kept` (`{ path, usedBy }`), `removed` (`{ path, name, replacement }`), `notInCatalog`, `dependencies` and `changedFiles`; with `--apply` also `skippedFiles`, `installedDependencies`, `dependencyChanges` and `dependencyInspectionFailures`. The exit code is 0 when files are kept.

### login

```bash
npx werewolf-ui login https://acme.example/acme
npx werewolf-ui login @acme
npx werewolf-ui login
```

Signs in with the OAuth device flow (RFC 8628). The argument is a registry URL, a namespace configured in the app or saved before, or nothing when exactly one registry is known. Option: `--cwd`.

1. Reads `<base>/.well-known/werewolf-registry.json`, where `<base>` is the URL given, or the part of the item URL before `/r/{name}.json`.
2. Asks the registry for a code, prints the address and the code on stderr (also with `--json`), and opens the address when stdin and stderr are a terminal and `--json` is absent.
3. Polls until the code is confirmed in the browser, declined or expired, at the interval the registry asks for.
4. Saves the key in `credentials.json` in the user config folder (`$XDG_CONFIG_HOME/werewolf-ui`, `~/.config/werewolf-ui`, or `%APPDATA%\werewolf-ui` on Windows; `WEREWOLF_UI_CONFIG_DIR` overrides), readable by the current user only. It is never written into the app.
5. When the directory has a `werewolf.json` without that namespace, adds the registry with `Authorization: Bearer ${<tokenEnv>}`, so CI installs with a key in that variable and everyone else with their own login. An existing entry is left as it is.

The registry description:

```json
{
  "schemaVersion": 1,
  "namespace": "@acme",
  "url": "https://acme.example/acme/r/{name}.json",
  "tokenEnv": "ACME_KEY",
  "deviceAuthorization": {
    "deviceCodeUrl": "https://acme.example/acme/api/cli/device/code",
    "tokenUrl": "https://acme.example/acme/api/cli/device/token"
  },
  "revocationUrl": "https://acme.example/acme/api/cli/revoke"
}
```

Every URL in it must be on the registry's own origin. The device code request sends `client_id=werewolf-ui`; the token response carries `access_token` and may carry `email`. Item requests send the key as `Authorization: Bearer <key>`; the registry answers 401 for a missing or unknown key, 403 when the key has no access, and 404 for an unknown item. A JSON body `{ "error", "message" }` on an error is shown to the user.

### logout

```bash
npx werewolf-ui logout @acme
```

Removes the saved key for the namespace (the only one when none is named) and posts it to `revocationUrl` as a bearer token. The local key is removed even if the registry cannot be reached; the result then says to revoke it on the registry's account page.

### theme

```bash
npx werewolf-ui theme --accent "#7c5cff" --gray-tint 0.25 --radius-base 6px --yes --json
```

| Option | Accepted values |
| --- | --- |
| `--accent` | 3 or 6 digit hex color |
| `--gray-tint` | Number from 0 to 1 |
| `--radius-base` | `sharp`, `default`, `round`, `pill` (square to round), or a non-negative px value |
| `--color-mode` | `light`, `dark` or `system`. Saved as `colorMode` in `werewolf.json`; the seed is unchanged. From `0.1.0-beta.1`. |
| `--cwd` | Consumer app directory |
| `--overwrite` | The generated stylesheet path, after review |

At least one choice is required. Seed restrictions: only `theme` changes an existing consumer seed; `init` creates it only if absent and `add` never changes it. Only the requested `$value` fields change; omitted choices, descriptions, extensions, BOM and newline style survive. Both modes and all contrast checks must pass before any write, so a failed theme leaves the current one usable. A seed that still sets `density` is invalid.

### lint

```bash
npx werewolf-ui lint --json
npx werewolf-ui lint src --cwd ./my-app --json
npx werewolf-ui lint src/App.tsx --fix --yes --json
npx werewolf-ui lint src --format sarif
npx werewolf-ui lint src --format github --report-unused-ignores
```

| Option | Value |
| --- | --- |
| `--cwd` | Consumer app directory. Default: current directory. |
| `--fix` | Apply exact, unambiguous edits, reanalyze before writing, and make no edits on a second pass. Never edits ignore comments. |
| `--format` | `text` (default), `json`, `sarif` (SARIF 2.1.0 log on stdout, `results: []` on a clean run) or `github` (GitHub Actions workflow commands on stdout). `--json` means `--format json`; combining `--json` with another `--format` returns `WW_ARGUMENT` (exit 2). Exit codes do not change with the format. |
| `--report-unused-ignores` | Report a `WW_IGNORE_UNUSED` warning on any inline ignore comment code that waived no finding in this run (only for codes whose rule ran on that file). |

Lint installs nothing and does not detect a package manager, so a missing or ambiguous lockfile or an unsupported `packageManager` field in package.json does not block it, before or after init. Paths are literal project-relative files or directories, no globs, traversal or absolute paths. Supported sources: `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.css`. Limits: 500 files, 1 MiB per file, 1,000 diagnostics. Read `data.coverage`: exit 0 does not prove that dynamic styles were checked. Details: [packages/cli/README.md](../packages/cli/README.md).

#### Inline ignore comments

Use inline comments in `//`, `/* */`, `{/* */}` or CSS `/* */` to waive an intentional finding with a required reason after the first `:`:

```tsx
// werewolf-lint-disable-next-line WW_SPACING: third-party chart sets its own gap
<div className="p-4" />

<div style={{ color: '#ff0000' }} /> // werewolf-lint-disable-line WW_COLOR_LITERAL: brand logo asset

/* werewolf-lint-disable-file WW_PLACEHOLDER: demo fixture */
```

Multiple rule codes may be listed before the first `:` (separated by spaces or commas). An empty or missing reason does not waive the finding and emits `WW_IGNORE_NO_REASON` (warning). An unknown rule code emits `WW_IGNORE_UNKNOWN_CODE` (warning). `--fix` never edits ignore comments.

### hook

```bash
npx werewolf-ui hook
npx werewolf-ui hook --cwd ./my-app
```

Option: `--cwd`. Invoked by an agent's post-edit hook (installed with `npx werewolf-ui init --hook`). Reads one harness event JSON document from stdin, extracts the edited file path, and runs the same static analysis as `lint` on that single file without ever writing to source.

- When findings exist, prints one JSON document on stdout with the reminder in the harness's field: `hookSpecificOutput.additionalContext` (with `hookEventName: "PostToolUse"`) for Claude Code, and `additional_context` for Cursor. Each finding is listed as `file:line:column code: message`, followed by `Fix these before you hand the work back, or say why one is intentional.`
- Prints nothing on stdout when the file is clean, is not a lint source (`.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.css`), is ignored, does not exist, stdin is malformed, lint crashes, or the project is not initialized with Werewolf (no `.werewolf/managed.json`).
- Always exits 0 so a hook never blocks an agent's tool call.

### mcp

```bash
npx werewolf-ui mcp --cwd ./my-app
```

Option: `--cwd` (any existing directory; init is optional). Starts a local stdio server with eight tools: `list_components`, `search`, `get_component`, `get_skill_file`, `generate_theme`, `lint`, `check_page` and `operate_page` (the last two open only pages on this computer). `operate_page` (from `0.1.0-beta.6`) is the one tool that is not read-only: it runs actions on a page whose app mounts `AgentBridge`, through the components' own handlers, and only the actions the app allows. Client configuration, tool contracts and limits: [docs/mcp.md](mcp.md).

From 0.1.0-beta.2: `list_components`, `search` and `get_component` also show screens, effects and motion pieces from the remote registry indexes this computer holds a key for, never their source. The server finds the registries you signed in to with `login` and the related registries the Werewolf site lists, and reads a registry's index only with the key `add` would send to it (a registry without a key adds nothing; from 0.1.0-beta.4). From 0.1.0-beta.5 it uses an app's `werewolf.json` entry, and the environment variables its headers name, only for a registry on the Werewolf site's related list; any other `werewolf.json` registry is ignored, so an app you cloned cannot make the server send a variable to its own host. Requests time out after 3 seconds and are cached in the user cache folder (`$XDG_CACHE_HOME/werewolf-ui`, `~/.cache/werewolf-ui`, or `%LOCALAPPDATA%\werewolf-ui` on Windows; `WEREWOLF_UI_CACHE_DIR` overrides). Set `WEREWOLF_UI_OFFLINE=1` to turn remote indexes off. Problems are warnings (`WW_REMOTE_INDEX`, `WW_REMOTE_INDEX_STALE`), never a failed tool. An index entry may list `platforms` (`web`, `ios`, `android`); an entry without the field is web only. With `platform` `ios` or `android`, `list_components` and `search` return the remote entries that list that platform, and with `web` (the default) only the web ones. The bundled catalog follows the native component list as before.

For remote screens, `get_component` uses the same platform filter. Each region returns its base `components` plus the requested platform’s additions from `platformComponents.ios` or `platformComponents.android`, with duplicate names removed. The install command uses `platformItems` when a registry ships a separate native item. Omit both optional maps for a shared recipe and item.

### check

```bash
npx werewolf-ui check http://localhost:3000/
npx werewolf-ui check http://localhost:3000/ http://localhost:3000/settings --json
```

Takes one to five `http` or `https` URLs of your running app, and `--cwd` to choose where the browser library is found. Each page opens at 1440px with a mouse and at 390px with touch, in dark and light (`data-theme`), waits for the page to settle, scrolls through it once and back, and saves a full-page screenshot to a new folder under the system temp directory. Nothing in the app is read or written.

Findings, each a `WW_RENDER` warning with `details.name`:

| Finding | What it means |
| --- | --- |
| `overflow` | The page scrolls sideways. |
| `small-target` | A button, link or tab has a hit area (its box, or a `::before` or `::after` that extends it) under `size-target-min`: 24px with a mouse, 44px on touch. Inputs and links inside text are skipped. A link that is only words, outside the site's navigation, may be one line tall on both when no other target is within 24px of it (WCAG 2.2, 2.5.8 Spacing). |
| `heading-in-picture` | A heading inside a region that is both inert and hidden from screen readers, a picture of a screen. |
| `hidden-text` | A heading or paragraph that is laid out but fully transparent after the page settled, such as a reveal that never ran. |
| `near-tangent` | Two framed or sculpted boxes in one column whose left or right edges are 1 to 3px apart. |
| `reduced-motion` | With reduced motion on, something still moves or resizes in the first 1.5 seconds. The page loads once more per width for this. |
| `page-error` | An uncaught error while the page loaded. |

Exit 1 when any finding fires, 0 when none does. A clean result means none of these checks fired, not that the page is right: look at the screenshots.

The browser is not bundled. The command uses `playwright-core` (or `playwright`) from the app, or from wherever the CLI is installed, and its downloaded Chromium, then an installed Chrome. `CHROME_PATH` names a Chrome or Chromium executable instead. Without one it returns `WW_BROWSER`:

```bash
npm i -D playwright-core
npm exec -- playwright-core install chromium
```

### tokens build

```bash
npx werewolf-ui tokens build --out exported-tokens --yes --json
npx werewolf-ui tokens build --platform ios --out exported-tokens --cwd ./my-app --yes --json
```

| Option | Value |
| --- | --- |
| `--platform` | `web` (default), `ios` or `android`. One value; anything else returns `WW_PLATFORM` with exit 2 before any project read. |
| `--out` | Required project-relative directory. Absolute, parent-traversing or symlink-escaping paths fail. |
| `--cwd` | Consumer app directory |
| `--overwrite` | Exact artifact path in this request, after review. Repeatable. |

Requires `init`. Exports the configured seed without changing it: the five Design Tokens 2025.10 JSON files (`json/base.tokens.json`, `json/light.tokens.json`, `json/dark.tokens.json`, `json/touch.tokens.json`, and `json/werewolf.resolver.json`), plus only the selected platform's files (`web/` CSS and the styling-framework theme, `ios/` Swift, `android/` Kotlin; each native folder also holds `WerewolfTokens`, one type with the light and dark values, shadow layers and easing points). Public token names are the token path joined with hyphens, dropping `$root` (`color.border.$root` is `--color-border`). Native files use the decided touch sizes (sm 28, md 36, lg 44, xl 48, target 44, input text 16); `json/base.tokens.json`, `json/light.tokens.json`, and `json/dark.tokens.json` keep the mouse base values while `json/touch.tokens.json` holds the touch overrides for the resolver's `input` modifier. No native components exist. No package-manager process runs during export. Details: [packages/cli/README.md](../packages/cli/README.md).

### docs

```bash
npx werewolf-ui docs
npx werewolf-ui docs date-picker
npx werewolf-ui docs button --json
```

Takes at most one component name and no other options. A known component maps to `/components/<name>`; no name maps to `/docs/installation`. The origin comes from the packaged catalog. The site documents its latest version, which can differ from the installed alpha. Unknown names, including non-component registry items such as `utils`, return `WW_COMPONENT` with exit 2. No consumer project is read.

The command always prints or returns the URL. It opens a browser only when stdin and stderr are both a terminal and `--json` is absent. The opener runs from an absolute path, without a shell and with an argument list: `/usr/bin/open` on macOS, `rundll32.exe url.dll,FileProtocolHandler` from the Windows system folder, and `xdg-open` on Linux and other Unix systems, found on an absolute PATH entry outside any `node_modules` folder. Only `http` and `https` URLs are opened. If the opener is missing, exits non-zero or does not exit within 5 seconds, the result has `opened: false` and a `WW_OPEN` warning, with exit 0. After the 5-second deadline the browser may still open, because some openers wait for a browser they started.

## Compatibility

| Area | Supported in this alpha | Verified by |
| --- | --- | --- |
| Node | 20 or newer | CI gates on Node 20 and 24; see release evidence for actual results |
| App layouts | Next.js app router (`app` or `src/app`), Vite React TypeScript. Any other React TypeScript setup (no `next` or `vite` dependency) runs as framework `react`: the CSS file is found from `src/index.css`, `src/styles.css`, `src/app.css`, `app/globals.css`, `src/app/globals.css` or `app/app.css`, or chosen with `--css` | B4 packed acceptance builds the Next.js and Vite apps; framework `react` is covered by project detection tests only |
| Vue apps | An app with a `nuxt` dependency runs as framework `nuxt` (CSS from `app/assets/css/main.css` or `assets/css/main.css`); an app with `vue` and no `react` runs as framework `vue` (CSS from `src/style.css` or `src/assets/main.css`). Both need Vue 3 instead of React 19, and `add` installs the Vue components: one folder per component under the `ui` alias (`components/ui/button/Button.vue` and `index.ts`), with the same names as the React ones. A component with no Vue version yet stops with `WW_COMPONENT` | Project detection and add tests; no packed Vue app build yet |
| Svelte apps | An app with an `@sveltejs/kit` dependency runs as framework `sveltekit`; an app with `svelte` and no `react` or `vue` runs as framework `svelte`. Both take their CSS from `src/app.css` (or `src/routes/layout.css`, where `sv create` puts it with the Tailwind add-on, in SvelteKit) and need Svelte 5 (the components use runes) instead of React 19, and `add` installs the Svelte components: one folder per component under the `ui` alias (`components/ui/button/Button.svelte` and `index.ts`), with the same names as the React ones. In a SvelteKit 2 app the aliases default to `$lib/components/ui`, `$lib` and `$lib/hooks`, read from the config `svelte-kit sync` writes, so run it first. In a SvelteKit 3 app they default to `#lib/components/ui`, `#lib` and `#lib/hooks`, from `#lib/*` in the `imports` of `package.json`. Those name whole files, so `add` writes `#lib/components/ui/button/index.js` and `#lib/utils.js`, and your own imports need the same. A component with no Svelte version yet stops with `WW_COMPONENT` | Project detection and add tests; no packed Svelte app build yet |
| Angular apps | An app with `@angular/core` and no `react` or `vue` runs as framework `angular`. It takes its CSS from `src/styles.css` and needs Angular 21 or 22 instead of React 19, and `add` installs the Angular components: one file per component under the `ui` alias (`components/ui/button.ts`), with the same names as the React ones. A new Angular app has no import alias, so add `"paths": { "@/*": ["./src/*"] }` to `compilerOptions` in `tsconfig.json` before `init`, and set up Tailwind with `ng add tailwindcss`. A component with no Angular version yet stops with `WW_COMPONENT` | Project detection and add tests; new Angular 21 and 22 apps (`ng new`, one with server rendering) take all 85 components, type check and build, run by hand 2026-12-25 |
| Libraries | React 19, Vue 3, Svelte 5 or Angular 21 and 22, Tailwind CSS v4, existing compiler path aliases | Project detection tests |
| Package managers | npm, pnpm, yarn, bun, detected from exactly one lockfile | E3 real installer/browser gate: npm in both layouts, pnpm/yarn/bun in Vite with node_modules. Exact versions and limits in [release checks](release.md) |
| Operating systems | macOS and Linux tested; Windows with npm and Vite | E3 Windows path/process and npm Vite CI gates pass on Node 20 and 24 (see [release checks](release.md)); browser-opener behavior remains mocked |

## Conflicts and overwrites

- Identical files skip. Unmodified files recorded in `.werewolf/managed.json` can update.
- An edited or unrecorded differing file returns `WW_CONFLICT` with its exact path and no writes. Review it, then pass that path to `--overwrite`.
- `--overwrite` only selects generated output (init, theme), component files in the current request (add) or exported artifacts in the current request (tokens build). It can never select the seed, `werewolf.json`, the app stylesheet, `AGENTS.md` or the ownership record; such a path returns `WW_WRITE_PLAN` with exit 2.
- Writes stage beside each destination and roll back on failure. Rollback is in-process, not crash recovery. Package-manager changes are not rolled back.

## Diagnostic codes

Messages are English and may change; codes are stable. Exit codes apply to CLI failures. Lint codes appear inside a successful or failed lint report, and MCP returns codes inside tool results.

| Code | Exit | Meaning |
| --- | --- | --- |
| `WW_BROWSER` | 1 | `check` found no browser library or could not start a browser. Install `playwright-core` and its Chromium in the app, or set `CHROME_PATH`. |
| `WW_ARGUMENT` | 2 | Unknown, missing, repeated or malformed option or value. |
| `WW_ASSETS` | 1 | The packaged catalog is missing, unreadable or invalid. Reinstall the package. |
| `WW_CANCELLED` | 130 | Lint or a file transaction was cancelled. No clean result is available. |
| `WW_CLASS_REMOVED` | lint error | A palette utility that the system does not generate. |
| `WW_COLOR_LITERAL` | lint error | A hardcoded color where a semantic color token is required. |
| `WW_COMMAND` | 2 | Unknown command or unsupported top-level arguments. |
| `WW_COMPONENT` | 2 | Unknown component name. |
| `WW_CONFLICT` | 1 | A file differs from what the CLI expects, or changed during the command. |
| `WW_CREDENTIALS` | 1 | The saved key file cannot be read, parsed or written. Move it aside and run `npx werewolf-ui login` again. |
| `WW_CSS_IMPORT` | 2 | The app stylesheet is missing or malformed, or its styling and theme imports are missing, duplicated or misplaced. |
| `WW_CURSOR` | 2 | A pagination cursor is invalid, stale or from different filters (MCP). |
| `WW_DARK_VARIANT` | lint error | A `dark:` variant; tokens switch with `data-theme`. |
| `WW_DEPENDENCY` | 2 | Invalid dependency spec or unsupported package manager. |
| `WW_DEPENDENCY_CONFLICT` | 2 | Requested and declared dependency versions disagree. |
| `WW_DYNAMIC` | lint warning | A style expression that cannot be resolved statically. |
| `WW_ENCODING` | lint error, or 1 | A source file is not valid UTF-8; fixes are not applied in that run. An ignore file that is not valid UTF-8 stops lint with exit 1. |
| `WW_FIX_INVALID` | 1 | Proposed fixes are invalid or cannot be fully reanalyzed. Nothing was written. |
| `WW_FIX_OVERLAP` | 1 | Proposed fixes overlap. Nothing was written. |
| `WW_FIX_PARSE` | 1 | A fix would introduce a parse failure. Nothing was written. |
| `WW_GLASS` | lint warning | Hand-rolled glass (`backdrop-blur-*` without `material-*`), glass on a list row or page root (`<li>`, `<main>`, `<body>`), or a `bg-*` fill added on top of `material-*`. Use `material-thin`, `material-thick` or `material-chrome` on floating layers and bars. |
| `WW_IGNORE_NO_REASON` | lint warning | An inline ignore comment is missing a reason after `:`. The finding was not waived. |
| `WW_IGNORE_UNKNOWN_CODE` | lint warning | An inline ignore comment names an unknown lint rule code or no code. |
| `WW_IGNORE_UNUSED` | lint warning | An inline ignore comment waived no finding in this run (reported with `--report-unused-ignores`). |
| `WW_IMPORT` | 2 | Component source imports cannot be parsed or mapped to the app's aliases. |
| `WW_INSTALL` | 1 | The package manager failed or its launcher cannot be resolved. No component files were committed. |
| `WW_INTERNAL` | none | An MCP tool could not complete or produced an invalid result. |
| `WW_IO` | 1 | An unexpected filesystem or runtime error. |
| `WW_LIMIT` | lint error, or 1 | A file, file count or traversal limit was exceeded. An ignore file over 1 MiB stops lint with exit 1. MCP returns it for oversized input. |
| `WW_LOGIN` | 1 | Sign-in failed: the registry offers no CLI sign-in, its description is invalid or points at another site, or the code was declined or expired. |
| `WW_NATIVE_PROJECT` | 2 | No SwiftPM package, Xcode project or Gradle application module at the selected directory. Select the app directory with `--cwd`. Parent directories and nested projects are not searched. Symlinked markers are ignored. An `includeBuild` composite build is not an app module. A module that applies only the Android library plugin is not an app: pass `--module <name>`. |
| `WW_NATIVE_SPEC` | 1 | A native-ready component spec failed a completeness check before native generation: a value, part, state or expression the spec names does not exist, or a prop is neither generated nor listed in `native.deferred`. The message names the component and the place. |
| `WW_NATIVE_UNSUPPORTED` | 2 | That platform's emitter is not implemented yet, or the component is not generated for that platform. `add --platform` includes `Status:` and `Deferred:` for the component. |
| `WW_NOT_INITIALIZED` | 1 | The app has no `werewolf.json`, seed or ownership record. Run `npx werewolf-ui init --yes`. |
| `WW_PAGE` | 1 | `check` could not load a page: the app is not running at that address, or it did not finish loading in 30 seconds. |
| `WW_MOTION` | lint warning | Motion outside the system: a raw duration (`duration-300`, `transition: opacity .2s`), `animate-bounce` or `animate-ping`, a hover that scales, a loop or movement without `motion-safe:`, a duration that outlives a `motion-safe:` transition, or `ease-tactile`, `ease-seat` or `ease-spring` without its own duration. Never fixed by `--fix`. |
| `WW_OPACITY` | lint error | A color with alpha, or an opacity outside the role tokens. |
| `WW_OPEN` | 0 (warning) | The docs URL could not be opened in a browser. Open it yourself. |
| `WW_PARSE` | lint error | A source file cannot be parsed. Its styles were not checked. |
| `WW_PLACEHOLDER` | lint error | Copy that was never written: lorem ipsum or "your text here" in any string, TODO or FIXME in text the page shows, and `href="#"`, `href=""` or `src=""`. Comments are not read. |
| `WW_PATH` | 2 | A path is absolute, escapes the project, crosses a symlink or changed its target. |
| `WW_PLATFORM` | 2 | `--platform` is not `web`, `ios` or `android`. |
| `WW_PROJECT_ALIAS` | 2 | Compiler aliases are missing, ambiguous or disagree with `werewolf.json`. |
| `WW_PROJECT_AMBIGUOUS` | 2 | A workspace root, a Gradle multi-module root, several Xcode projects, several frameworks, stylesheets or lockfiles, or a lockfile that disagrees with `packageManager`. Select explicitly. Two Xcode projects need `--project <path>`. A Gradle multi-module root needs `--module <name>` or `--cwd` on the app module. |
| `WW_PROJECT_CONFIG` | 2 | `werewolf.json` or a compatible registry config is invalid, a configured `framework` does not match `package.json`, no app stylesheet is found, or no lockfile is found. |
| `WW_PROJECT_REQUIREMENTS` | 2 | More than one project requirement is unmet. The message lists each one; `details.failures` holds each `{ code, message }` with its own code from this table. |
| `WW_PROJECT_ROOT` | 2 | No app `package.json` at the selected directory. |
| `WW_PROJECT_VERSION` | 2 | Node, React (Vue in a Vue or Nuxt app, Svelte in a Svelte or SvelteKit app, Angular in an Angular app) or the styling framework version is unsupported or undeclared. |
| `WW_PROTOCOL` | 1 | MCP input or output failed; the connection is closed. |
| `WW_REGISTRY_ACCESS` | 1 | The registry accepted the key but refused the item (403), for example an ended license. |
| `WW_REGISTRY_AUTH` | 1 | The registry needs a key, or rejected it (401). Run `npx werewolf-ui login` or set the key variable. |
| `WW_REGISTRY_NOT_FOUND` | 2 | The registry has no item with that name (404). |
| `WW_REGISTRY_OFFLINE` | 1 | The registry could not be reached or timed out. Nothing was written. |
| `WW_REGISTRY_RESPONSE` | 1 | The registry answered with an error status, invalid JSON, an invalid or unsupported item, or a file target outside what an item may write. |
| `WW_REGISTRY_UNKNOWN` | 2 | No registry is configured or saved for the namespace. |
| `WW_REMOTE_INDEX` | MCP warning | MCP only, in `data.warnings` (from 0.1.0-beta.2): a remote registry description or index could not be read, had no usable copy in the cache, was on another site, named another namespace, or refused the key (401 or 403), so its entries were skipped; or some of its entries were invalid and were dropped. The tool still succeeds with the bundled catalog. |
| `WW_REMOTE_INDEX_STALE` | MCP warning | MCP only, in `data.warnings` (from 0.1.0-beta.2): a registry could not be reached, so its entries come from a cached copy older than an hour. |
| `WW_RENDER` | 1 (check) | A render finding from `check`, or from the MCP `check_page` tool: `details.name` says which. A warning; `check` exits 1 when any fires. |
| `WW_SEED` | 2 | The seed is malformed or a choice is out of range. |
| `WW_SHADOW_BORDER` | lint warning | A visible all-sides `border` paired with an elevation shadow (`shadow-low`, `shadow-med`, `shadow-high`) on the same layer. Use `ring-1 ring-border` with the shadow instead. |
| `WW_SIZE` | lint error | A control height outside the element size tokens, or a per-breakpoint size. A breakpoint may set `w-element-*` to the step the control already has. |
| `WW_SOLID_PAIR` | lint error | An on-solid text or icon token paired with a different fill. |
| `WW_SPACING` | lint error | Numeric or arbitrary spacing where a spacing token is required. The one arbitrary padding allowed adds the safe area of its own edge: `pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]`. |
| `WW_SURFACE` | lint warning | A v1 surface pattern where v2 uses tactile utilities: `border` + `bg-background-surface` instead of `surface-panel`, extra border/ring/shadow on `<Card>` or `surface-panel`, paused `bevel-raised`, `shadow-inset` on cards/fields/floating layers, or `ring-accent`/`glow-accent` on a `<Card>` or field focus. |
| `WW_SYMLINK` | lint warning | A symbolic link was skipped during traversal. |
| `WW_TOKEN_PROPERTY` | lint error | A real token used for a property it does not supply. |
| `WW_TOKEN_UNKNOWN` | lint error | A token name that does not exist. |
| `WW_TRANSITION` | lint error | `transition-colors`, `transition-all`, or a transition property list of `all`, `colors` or `outline-color`. The focus ring fades in. Use `transition-control`, or list only the properties that should move. |
| `WW_TRUNCATED` | 1 (lint) | The diagnostic limit was reached; rerun on fewer files. |
| `WW_URL` | 2 | Not an `http` or `https` URL, or (MCP `check_page` and `operate_page`) not a page on this computer. |
| `WW_VIEWPORT_HEIGHT` | lint error | A page height in `vh` (`h-screen`, `min-h-screen`, `100vh`). Use `dvh` (`h-dvh`, `min-h-dvh`) so mobile browser bars do not cut off the bottom of the page; `h-screen` has an exact fix. |
| `WW_WRITE` | 1 | A file transaction failed. Retained backup paths are listed if rollback was incomplete. |
| `WW_WRITE_PLAN` | 2 | `--overwrite` names a path this command does not manage, or an internal write plan is invalid. |
| `WW_Z_INDEX` | lint error | A numeric or arbitrary z-index (`z-50`, `z-[60]`, `z-index: 40`, `calc(var(--z-index-sticky) + 1)`). Stack with `z-base`, `z-sticky`, `z-overlay`, `z-popover`, `z-toast` or `z-tooltip`. `z-(--z-index-toast)` and `var(--z-index-*)` stay valid. `after:-z-1` under a label stays allowed. |

## Limitations

- Before 1.0: component APIs can still change between releases.
- `0.1.0-alpha.0` has no provenance attestation because the repository was private when it was published; see the [publication record](release.md#publication-record). The repository is public since 2026-12-10, and `0.1.0-beta.8` and later have a provenance attestation.
- Component APIs are draft and follow each spec's status.
- Native components are generated for Accordion, Alert, AlertDialog, AttachmentPreview, Avatar, AvatarStack, Badge, BottomNav, Breadcrumb, Button, ButtonGroup, Calendar, Card, Carousel, Chart, Checkbox, Checklist, CodeBlock, ColorPicker, Combobox, Composer, ContextMenu, ConversationList, Counter, DataTrend, DatePicker, Dialog, DropdownMenu, EmojiPicker, EmptyState, Field, GroupAvatar, Image, Input, Kbd, Label, Link, List (with ListItem), MessageActions, MessageBubble, MessageList, Metadata, NumberInput, OtpInput, Pagination, Popover, Progress, RadioGroup, Rating, Select, Separator, Sheet, Skeleton, Slider, SortableList, Spinner, Stepper, Switch, Table, Tabs, Textarea, Timeline, TimePicker, Toast, Toggle, ToggleGroup, Token, Tokenizer and Tooltip. Other components return `WW_NATIVE_UNSUPPORTED` with `--platform ios` or `android`, and a remote item installs for a platform only if it ships files for it.
- MCP lint uses the packaged default seed; CLI lint reads the consumer seed for color suggestions, so suggestions can differ.
- Registry installation through the docs site keeps working alongside the CLI.
