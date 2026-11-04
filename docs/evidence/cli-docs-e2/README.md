# E2 evidence: docs command, per-command help and CLI reference

Branch `feat/cli-docs-e2`, from `origin/main` at `cd1eea0` (D3 merged as #133). Checked 2026-10-13 on macOS with Node 24.21.0.

## Red, then green

| Step | Command | Result before implementation | After |
| --- | --- | --- | --- |
| Core URL mapping | `node --test packages/core/test/catalog.test.mjs` | 1 failed: `core.docsUrl` is not a function | 5 passed |
| CLI docs and opener | `node --test test/docs.test.mjs` (in `packages/cli`) | File failed to load: `src/open-url.mjs` missing | 22 passed |
| Help, copyable commands, code catalog | `node --test test/help.test.mjs` (in `packages/cli`) | 15 failed, 1 passed (`tokens --help` was already an error) | 16 passed |
| Review fixes: absolute opener, parsed URL, non-Error rejection, binary IO | `node --test test/docs.test.mjs` | File failed to load: `src/process-io.mjs` missing | 26 passed |
| Review fixes: root README and installation page scanned, help options accepted by the parser | `node --test test/help.test.mjs` | 1 failed (see below) | 17 passed |

The copyable-command check first failed on README prose ("npx on its PATH"). It now reads only fenced blocks and inline code. After the root README was added, it failed again: inline spans joined by newlines made `wolf` and `init` look like one command. Both patterns now match within one line. A manual check confirmed that the check still reports the global-alias form, other `npx` tools and bare alias commands.

## Review

One reviewer subagent read the full diff. Verdict: WARNING, no P1. Each finding was checked against the code before it was fixed:

- The opener was looked up by bare name. Windows searches the current directory first, and npx puts package bin folders first on PATH. It now runs `/usr/bin/open`, the system `rundll32.exe`, or `xdg-open` from an absolute PATH entry outside `node_modules`. The unix opener is detached, and a timeout says the browser may still open.
- Several `docs/cli.md` statements were corrected:
  - `WW_WRITE_PLAN` is returned for an unmanaged `--overwrite` path.
  - A failed lint keeps its report in `data`.
  - `WW_ENCODING` and `WW_LIMIT` also stop lint with exit 1 when an ignore file is the cause.
  - `--package-manager` is required without a lockfile.
  - Add rebuilds a missing stylesheet.
  - The site documents its latest version.
- Lint before init in an app without a lockfile fails and does not accept `--package-manager`. This was confirmed with `runCli`, and `init --package-manager npm --yes` works around it. The bug predates E2, so it is listed under limitations and proposed as a separate fix.
- A non-Error rejection from the opener no longer turns into exit 1.

## Checks

- `npm test`: 3,568 passed, 45 skipped, 0 failed (CLI 247, core 167, MCP 81, tokens 93, vibe-test 42, docs 2,938). Before: CLI 204, core 166.
- `npm run build:cli`, docs typecheck and docs build pass. `git diff --check` is clean. No em dash in changed files.
- Packed tarball (`test/portable.test.mjs`):
  - `docs button --json` returns the packaged origin URL with `opened: false`.
  - `docs` prints the installation URL.
  - `add --help` prints only add usage.
  - An unknown command (`publish`, after E1 made `tokens` real) stays `WW_COMMAND` with exit 2.
- Built binary, non-TTY:
  - `docs` prints the installation URL on the site origin of that build (then the Vercel address, now `https://www.werewolf-ui.dev/docs/installation`) with exit 0.
  - `docs nope` exits 2 (`WW_COMPONENT`).
  - `docs a b` exits 2 (`WW_ARGUMENT`).
- Deployed site: `/docs/installation`, `/components/button` and `/components/date-picker` return HTTP 200.

## Limits

- No browser was opened during verification. Every opener branch is tested only with an injected spawn and an injected executable check: macOS, Linux and other Unix systems, and Windows.
- Node 20 was not run locally. CI runs the suite on Node 20.
- No dependency was added or upgraded.
