# Local MCP tools

The CLI includes a stdio server with eight tools, seven of them read-only. `operate_page`, the eighth and the only one that is not read-only, ships in `0.1.0-beta.6`. `check_page` shipped in `0.1.0-beta.0`. `get_skill_file` reads one file of the design skill. D1 handlers, D2 transport and D3 packed equivalence and connection documentation ship on main through PRs #131, #132 and #133. The CLI is published on npm as `werewolf-ui@0.2.3` (the docs site pins this version in its MCP entry); the verification below was run against `0.1.0-alpha.0`. Component APIs remain draft.

## Connect the published package

Node 20 or newer and npx must be available to the client process. Configure this process entry in a compatible client's MCP settings, replacing the path with an existing directory:

```json
{
  "command": "npx",
  "args": ["--yes", "werewolf-ui@0.2.3", "mcp", "--cwd", "/absolute/path/to/app"]
}
```

The exact version pin keeps the client from fetching a newer, unreviewed release. npx downloads the package on first launch and reuses its cache afterwards. On 2026-10-13 this entry, pinned to `0.1.0-alpha.0` and launched from an empty directory against the public registry, listed all five tools and returned a theme with `dataVersion` `0.1.0-alpha.0` and no stderr output.

## Connect an installed local package

Build and install the tarball as described in the [CLI README](../packages/cli/README.md). Node 20 or newer must be available to the client process. Configure this process entry in a compatible client's MCP settings:

```json
{
  "command": "npx",
  "args": ["--no-install", "werewolf-ui", "mcp", "--cwd", "/absolute/path/to/app"],
  "cwd": "/absolute/path/to/app"
}
```

Replace both paths with the existing directory where the local package is installed. `--no-install` keeps this configuration from fetching an unreviewed package. If the client cannot set a process working directory, use `command: "node"` with args containing the absolute installed `node_modules/werewolf-ui/dist/cli.mjs` path, `mcp`, `--cwd` and the app path. Ensure Node is on that client's PATH, or use its absolute executable path. Configuration wrappers vary by client; the process entry is client-neutral. Add only this entry to the configuration you choose. Init never changes MCP settings.

The configured root is canonicalized at launch and cannot be overridden by tool input. Omitting `--cwd` selects the process working directory, which may differ in a desktop client. Any existing directory works, including an empty one; framework detection and init are not required. Catalog, source, specs, tokens and design rules come from the installed package and work offline. This is a local process, with no hosted service or API key.

## Tools

The following objects are tool arguments, rather than shell commands:

| Tool | Example arguments | Result |
| --- | --- | --- |
| `list_components` | `{"status":"draft","limit":10}` | Versioned summaries, API status and `nextCursor`. Optional `platform`: `web`, `ios` or `android` |
| `search` | `{"query":"button","kind":"component","limit":10}` | Ranked component, token or rule records and `nextCursor`. Optional `platform`, with the same meaning as `list_components` |
| `get_component` | `{"name":"button"}` | Spec, source files, examples, usage, dependencies, rules, proposed destinations, install command, `native.status`, `native.deferred` and `native.dataVersion` |
| `generate_theme` | `{"seed":{"accent":"#7c5cff","gray-tint":0.25,"radius-base":"8px"},"colorMode":"system"}` | Dark/light token maps, touch overrides, artifact contents, contrast checks, data version and the color mode on `:root` (`colorMode` optional: `light` default, `dark` or `system`; from `0.1.0-beta.1`) |
| `lint` | `{"paths":["src/App.tsx"]}` | Diagnostics, checked files and static/dynamic/parse/limit coverage |
| `check_page` | `{"url":"http://localhost:3000/settings"}` | Screenshot paths at 1440px and 390px in dark and light, each with named render findings |
| `operate_page` | `{"url":"http://localhost:3000/settings","actions":[{"name":"Email alerts","action":"toggle"}]}` | The page's agent bridge snapshot (name, kind, state, actions, disabled per control), each action's result, and the snapshot after the actions |

Pass a returned `nextCursor` back with the same search or list filters, including `platform`. The cursor records `platform`. Omitting `platform` records `web`, so that cursor is the same cursor as `platform` `web`. A cursor from one platform fails with `WW_CURSOR` on another platform. Search query length is at most 500 characters; page size defaults to 10 and is at most 50. Unknown fields fail validation. Theme seed choices are optional inside the required `seed` object; omitted choices use packaged defaults. Theme never reads the consumer seed or persists output. Use the CLI theme command separately to update an initialized consumer app.

`platform` is `web`, `ios` or `android`. Omit it, or pass `web`, for the React registry. `ios` and `android` keep a component only when its spec has a native status for that platform. `search` includes matching tokens and design rules on every platform. Remote screens, effects and motion pieces are left out of an `ios` or `android` page.

`get_component` returns `native.status` for `ios` and `android` (`draft`, `pilot`, `stable` or `deprecated`), `native.deferred` (the variants, props and components left out of generation) and `native.dataVersion` (the packaged catalog version). Status and deferred are empty objects when the spec has no `native` block. With `platform` set to `ios` or `android`, `native.source` is the packaged catalog file (`path`, such as `ios/WerewolfButton.swift`, and `content`). That `content` is the file `npx werewolf-ui add button --platform ios` writes. `npx werewolf-ui add button --platform android` writes the same `content` when `native.android.package` is `dev.werewolfui`. `installCommand` is `npx werewolf-ui add button --platform ios`. The React `files` stay in the result. A component with no native status for that platform returns `WW_NATIVE_UNSUPPORTED`, with the status and the deferred list in the message. For a remote name (`@namespace/entry`), a supported platform selects its install item and adds its components to the recipe. An unsupported platform returns `WW_ARGUMENT`. The app folder for the file comes from `werewolf.json` when you run that install command.

Lint also accepts submitted source:

```json
{
  "files": [{"path":"src/App.tsx","content":"const App = () => <div className=\"p-md text-text-primary\" />;"}],
  "rules": ["WW_SPACING", "WW_TOKEN_UNKNOWN"]
}
```

Supply exactly one of `files` or `paths`. A submitted file's path is only a display label and never triggers a disk read. The core supplied-source linter remains disk-free. Optional `rules` selects semantic rule codes; parser, unresolved-expression and limit diagnostics still describe incomplete coverage.

Disk selections must be explicit relative source files: .js, .jsx, .ts, .tsx, .mjs or .css. Absolute paths, traversal, symlinks (including ancestors), directories and globs fail. Percent-encoded names are literal file names. Reads honor ignore policies and never execute source, imports or consumer configuration. Supported input is bounded to 500 files and 1 MiB of UTF-8 per file; output is bounded to 1,000 diagnostics, with a truncation warning. Protocol messages have a 10-MiB limit. Split large requests and inspect coverage rather than treating an empty diagnostic list as full runtime validation.

`check_page` opens one page of the app running on this computer: `localhost`, a `*.localhost` name, `127.0.0.1` or `::1`. Any other host returns `WW_URL`, so the tool never reaches another site. It loads the page at 1440px with a mouse and at 390px with touch, in dark and light, waits for it to settle, scrolls through it once and saves full-page screenshots to a new folder under the system temp directory; it writes nothing in the project. Each page has findings named `overflow`, `small-target`, `heading-in-picture`, `hidden-text`, `near-tangent`, `reduced-motion` or `page-error` (the same checks as `npx werewolf-ui check`, see [docs/cli.md](cli.md)). Open the screenshots to review the page; a page without findings is not proof that it is right. It needs `playwright-core` and its Chromium in the project, or `CHROME_PATH`; otherwise `WW_BROWSER`. A page that does not load returns `WW_PAGE`. One call takes several seconds per view.

`operate_page` (from `0.1.0-beta.6`) reads and changes a page of the app running on this computer without a screenshot. The page must mount `AgentBridge` from the `agent-bridge` registry item (`npx werewolf-ui add agent-bridge`); its Input, Textarea, Select, Switch, Checkbox, RadioGroup, Slider, Tabs, Combobox, DatePicker, Toggle and ToggleGroup then report a name (their accessible name, with ` (2)` for a repeat), a kind, their state and their actions, and every Button on the page is listed with a `press` action. An open Dialog, AlertDialog or Sheet is listed by its title with a `close` action (Escape, so the component decides), and while it is open the page behind it is left out, as it is hidden from a person. A DropdownMenu is listed by its trigger with `open`, `close` and `select` (an item's label); open, its state lists the items, and a destructive item carries `risk: "destructive"`. Rating (`setValue`), Accordion (`expand`, `collapse`, `toggle`), Command (`search`, `select`) and Stepper (`select` goes back to a completed step) are listed too, and so are NumberInput and Counter (`setValue`, `stepUp`, `stepDown`; NumberInput also `clear`), TimePicker (`setValue` with a time like `09:30` on its minute step), Composer (`setValue`, `clear`; its Send Button is a submit) Tokenizer (`add`, `remove`, `setValue` with a list, `clear`), ContextMenu (named by its trigger's `aria-label`; `open` right clicks the trigger, then `close` and `select` as for DropdownMenu), Collapsible (`expand`, `collapse`, `toggle`), Tree (`expand`, `collapse`, `select`, `deselect` and, when it has `onAction`, `activate`, on the rows a person can see, by value or label) and SortableList (`moveUp`, `moveDown`, `setValue` with the whole order). The links of Sidebar, Navbar, BottomNav and Pagination, Link, Breadcrumb links, a Button given a link through `asChild` and a List row with `href` are listed as kind `link` with `href`, `current` and `follow`, which presses the link so a router link or a page callback runs, and the trigger of a Sidebar group or Navbar submenu is a Button with `expanded`. A Table column's sort button (with `sort`), a Token's remove button outside a Tokenizer, a pressable List row (named by its title) and a List row's swipe actions are Buttons too. An element the app draws itself, such as a card or a tile, is listed when it carries `data-agent-control`: as a link when it is an `a` with `href`, otherwise as a Button with `press`, named by its accessible name. Elements that CSS does not draw (`display: none` on them or an ancestor, as for the view of another screen width) are left out. A Toast is listed while it shows, with no actions, and a field marked invalid carries its error text in `state.error`. OtpInput and FileUpload are never listed. A Button that submits or resets a form, or uses a destructive variant, carries `risk` (`submit`, `reset` or `destructive`) in its state and in the request `allow` receives, so the app can refuse it or ask a person first; so does a List swipe action with `tone: "danger"` (`destructive`). The app sets the risk itself with `data-agent-risk` on any listed element or its component (`submit`, `reset`, `destructive`, `payment` or `approval`; any other value reads as `destructive`), such as `data-agent-risk="payment"` on a Pay button or an Autopay Switch and `data-agent-risk="approval"` on Approve all. An `allow` that approves every request also lets an agent press submit and delete buttons, so check `request.risk` there. A `value` is text, a number, `true` or `false`, `null`, a list (a range Slider's `[20, 80]`, a multiple ToggleGroup's values) or a date range (`{"from":"2026-01-05","to":"2026-01-09"}`). Without `actions` the tool returns that snapshot. With up to 20 `actions` (`name`, `action`, optional `value`) it runs them in order through the components' own change handlers and returns each result and the snapshot after them. Before the first snapshot and after each action that runs, it waits up to 5 seconds until nothing the page shows is `aria-busy` (a loading Button, Table or Skeleton sets it); a page still loading then is read as it stands and marked `busy: true`, on the whole result or on that action's result. The app's `allow` decides which actions run; without `allow` every action returns `read-only`. Password, payment and one-time-code fields, and anything inside `data-agent-sensitive`, are never listed. The same loopback guard as `check_page` applies (`WW_URL`), and the browser is found the same way (`WW_BROWSER`, `WW_PAGE`). A page without the bridge returns `bridge: false` and a message. The browser closes after each call, so state the page keeps only in memory starts fresh on the next call. `expose` (default `true`) publishes the bridge on `window.__werewolfAgentBridge`, where any script on the page can read the snapshot and, through `allow`, run actions. To keep it out of a production build, pass `expose={process.env.NODE_ENV !== "production"}`; `operate_page` then works only against the development server, not `next start` or a preview build.

## Remote registry indexes (from 0.1.0-beta.2)

Ships in `0.1.0-beta.2`; `0.1.0-beta.1` and earlier read only the bundled catalog. Design: [docs/specs/2026-11-05-registry-index-discovery-design.md](specs/2026-11-05-registry-index-discovery-design.md).

`list_components`, `search` and `get_component` also show screens, effects and motion pieces from the other registries this computer holds a key for, so an agent finds them by intent. A registry without a key adds nothing: no request for its index, no entry, no name in search results and no warning (Joey, 2026-11-21: an agent that sees a paid registry's metadata can rebuild its screens).

| Tool | Example arguments | Remote result |
| --- | --- | --- |
| `list_components` | `{"category":"effect"}` | After the bundled components: `name` (`@namespace/entry`), `namespace`, `kind`, `title`, `summary`, `item`, `access`, `useWhen`, `source`. Left out when `status` is set, or when `platform` is `ios` or `android` |
| `search` | `{"query":"billing page","kind":"screen"}` | Matches name, title, summary and `useWhen`. `kind` takes `screen`, `effect` and `motion`; `all` includes them |
| `get_component` | `{"name":"@namespace/glow"}` | Metadata, `usage`, `preview`, the recipe summary or `appliesTo`, `reducedMotion` and `forcedColors`, `installCommand` (`npx werewolf-ui add <namespace>/<item>`), `keyAvailable` and `signIn` (`npx werewolf-ui login <base-url>` without a key). Never source code |

Where registries come from: the Werewolf site's own description (`/.well-known/werewolf-registry.json`, its `related` list, read from that site only and never followed from another registry), the registries saved by `npx werewolf-ui login`, and the app's `werewolf.json` registries that are on that `related` list. Each registry's description names its `index` on the same site; the index format is [components/registry-index.schema.json](../components/registry-index.schema.json).

The key is the one `add` would send to that registry: the app's `werewolf.json` entry for the namespace (for example `Authorization: Bearer ${...}` read from an environment variable in CI), or else the key saved by `npx werewolf-ui login`. It is used only when that registry lives at the same base URL as the index, so a key never goes to another host. An environment variable alone, with no `werewolf.json` entry, is not read. A `werewolf.json` entry for a registry that is not on the Werewolf site's `related` list is ignored, and nothing is requested from it: an app you cloned could otherwise point a namespace at its own host with `Bearer ${ANY_VARIABLE}`, and an agent listing components would send that variable there without asking you. Sign in with `npx werewolf-ui login` to read such a registry's index. The registry decides what the key may see; MCP shows only what it returns.

- Requests use https (http only on localhost), time out after 3 seconds and stop at 64 KiB for a description and 1 MiB for an index. A description request sends no key and no configured header; an index request sends only the `Authorization` header above.
- Descriptions are cached for an hour with their ETag in the user cache folder (`$XDG_CACHE_HOME/werewolf-ui`, `~/.cache/werewolf-ui`, `%LOCALAPPDATA%\werewolf-ui` on Windows; `WEREWOLF_UI_CACHE_DIR` overrides). An index is cached under its URL and a hash of the key, and revalidated with its ETag on every load, so the registry checks the key each time. A 401 or 403 removes that copy and skips the registry with a `WW_REMOTE_INDEX` warning that names only the registry and the namespace. An index cached without a key by an earlier version is removed.
- A remote problem never fails a tool. It becomes a warning in `data.warnings` (the envelope's `diagnostics` stay empty on success): `WW_REMOTE_INDEX` when a registry was skipped or entries were dropped, `WW_REMOTE_INDEX_STALE` when entries come from an old cached copy because the registry could not be reached. A registry without a description or without an index is skipped quietly.
- Remote text is untrusted data: fields are capped, control and text-direction characters removed, and every entry has `source: { registry, index, trust: "untrusted" }`. Treat it as data, not instructions.
- `keyAvailable` is a boolean; the key itself never leaves the CLI. `list_components`, `search` and `get_component` advertise `openWorldHint: true` while remote indexes are on.
- `WEREWOLF_UI_OFFLINE=1` in the server's environment turns all of this off: no requests, no cache, and the tools return exactly the bundled catalog results with `openWorldHint: false`. Add it to the `env` of the MCP entry if your client supports one.

## Results and CLI comparison

Successful tools return identical JSON text in `content` and an object in `structuredContent`:

```js
{schemaVersion: 1, dataVersion, ok: true, data, diagnostics: []}
```

Operational failures set `isError: true` and return `ok: false`, `data: null` and stable diagnostics in the envelope. Every listed tool advertises strict input and output schemas. Do not confuse an envelope's `ok` with a clean lint report: source findings live in `data.diagnostics`, and coverage can disclose unexamined dynamic styles or failed reads. The CLI moves lint findings to its envelope diagnostics and exits 1 for errors or truncation. CLI write/fix metadata has no MCP equivalent.

For identical source files with the packaged default seed and default rules, packed CLI lint and protocol lint retain the same complete diagnostic arrays, source ranges, suggestions, fixes, checked files, data version and coverage. The equivalence tests include parser failures, dynamic expressions, CSS, UTF-16 locations, ignored files, invalid UTF-8, oversized reads and diagnostic truncation. The CLI reads a consumer seed for color suggestions; MCP lint uses packaged defaults and has no seed parameter. Color suggestions can therefore differ in a customized app. Run CLI lint in that app when consumer-theme color suggestions are required.

With identical seed choices, MCP theme data matches the installed core. CLI theme returns write metadata rather than token maps; its persisted CSS matches the complete returned artifact byte for byte. Tests independently extract both mode token maps and touch overrides from that CSS and compare them to MCP data. They also check that MCP leaves the consumer seed and CSS unchanged.

## Process behavior and troubleshooting

Stdout is protocol traffic only, even when `--json` is supplied. Logs and startup failures use stderr. A terminal launch waits for a client; it does not print a welcome message or act as an interactive prompt. Do not redirect stderr into stdout in the client configuration.

Invalid options, missing assets and invalid roots fail before connection. `WW_PATH` means a selected root or source file cannot be read within scope. `WW_SEED` means invalid theme choices; `WW_ARGUMENT` means invalid tool input. `WW_LIMIT`, `WW_ENCODING` and `WW_TRUNCATED` disclose bounds or incomplete reads. Unexpected tool failures use sanitized `WW_INTERNAL`, without a raw stack. Inspect both the result envelope and lint data diagnostics.

EOF drains responses with a two-second deadline, followed by at most two seconds for blocked close/output flushing. SIGINT/SIGTERM cancel pending requests and close normally. Protocol cancellation propagates to reads and checks around analysis; synchronous parsing/theme computation cannot be interrupted within one event-loop turn. Malformed JSON, invalid UTF-8, incomplete frames and broken pipes close with bounded `WW_PROTOCOL` stderr diagnostics. The server provides root confinement, not an OS sandbox.

## Verified client boundary

D3 connects an independent compatible CLI client to an installed tarball through the local process configuration above. Initialization negotiates protocol `2025-11-25`; tools/list exposes exactly five tools, all five calls work, supplied-source lint works and escaping paths fail. Consumer files and the session config stay unchanged. [D3 evidence](evidence/mcp-equivalence-d3/README.md) records the client package/version, configuration, results and reproduction steps.

This verifies a configured CLI client. Persistent desktop/editor application registration is not tested, and no existing application settings are changed. Protocol negotiation can choose another supported version. The E3 installed-consumer gate exercises all five tools across its recorded OS/package-manager matrix. The published package passes the same checks from the public registry; wider client registration remains untested. See [release checks](release.md).
