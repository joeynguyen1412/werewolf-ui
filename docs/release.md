# Local release candidate and publication handoff

E3 is implemented in this PR, pending review. E1 ships in #134 and E2 in #135.
The candidate version is `0.1.0-alpha.0`. The package remains `private: true`.
No publication or production deployment runs from the consumer gate or CI.

## Reproduce the candidate

From the repository root, with Node 20 or 24 and installed npm:

```bash
npm ci
npm exec --no -- playwright install chromium
npm run test:consumers
```

On Linux CI, the browser installation also uses `--with-deps`. The gate builds
the catalog and executable, packs locally and installs that exact tarball in
temporary apps outside the repository. Product commands run through Node with
the absolute installed binary path; no public package with the same name is
resolved. Installation and builds require network access for app dependencies.
Catalog discovery and the five MCP tools use the packaged offline data.

The default runs both app layouts with npm. Select a comma-separated subset
using these environment variables (POSIX shell example):

```bash
WW_CONSUMER_MANAGERS=npm,pnpm,yarn,bun WW_CONSUMER_FRAMEWORKS=vite npm run test:consumers
```

Both variables reject unknown entries. Each selected manager must already be
installed. The gate records its actual version and runs its real installer,
including the CLI's dependency installs. Yarn fixtures explicitly use
`nodeLinker: node-modules`; PnP is unverified. The pnpm fixture permits only
`esbuild@0.25.12`'s install script, which belongs to the pinned app build graph.
It retains pnpm's strict handling of unreviewed dependency scripts. This policy
is confined to the created fixture and follows the
[pnpm build settings](https://pnpm.io/settings/build#allowbuilds), checked
2026-10-13. Consumer projects manage their own dependency permissions.

The fixtures pin React 19.3.0, the styling framework 4.3.3, Next.js 16.3.8 and
Vite 6.4.4. Other app/framework releases need their own validation. Installed
direct dependency versions and the final lockfile are retained with each case.

## What the gate checks

- Exact installed bytes match the captured release artifact hashes. Metadata
  has no unpublished workspace runtime dependencies or absolute checkout path.
  The pack has an explicit executable/data/README/license allowlist, including
  complete bundled third-party notices; a regression injects a stale build file
  and confirms it stays out of the tarball.
- Init, add button/input, custom theme, then a genuinely new dialog install,
  token export, repeated init/add, edited-component
  refusal and a later add all preserve the consumer seed and stylesheet.
- Lint catches bad styling. Fix changes one proven token typo, preserves an
  ambiguous literal and unrelated BOM/CRLF/Unicode bytes, and writes nothing on
  a second fix. A repaired source passes lint.
- The installed stdio server initializes, advertises exactly five tools and
  answers all five calls with the package data version. It preserves seed,
  stylesheet and supplied source bytes.
- Each app builds and renders in Chromium. Dark/light generated accent fill,
  text, radius, page background and primary text match independently exported
  JSON token values. The page colors differ between modes. Height applies. Keyboard focus has its generated outline;
  the dialog traps focus and returns it to the trigger after Escape. A separate
  coarse-pointer context checks 36px inputs, 16px input text and 44px button
  hit areas. Browser exceptions in either context fail the case. Negative experiments
  must reject an invisible focus ring and a light page using the dark fill.

Commands have deadlines and bounded output. On exit or failure, the gate stops
its server processes with bounded termination and removes only its own
temporary root. Termination failures remain errors with retained diagnostics;
a failed command records arguments and bounded output. An exited Windows
launcher with inherited pipes can prevent tree lookup, so that case reports
cleanup failure and returns within the deadline instead of waiting forever.
Abrupt external termination remains unverified. Evidence stays
under `dist/release/<os>-node<version>-<managers>/`: JSON process results,
dependency versions, lockfiles, screenshots and the exact tested tarball.
This output is ignored by Git. Rerunning the same selection replaces its report
and candidate; archive a reviewed candidate before starting another run.

## Verification matrix

| Host/runtime | Real consumer selection | Verification |
| --- | --- | --- |
| macOS, Node 24.21.0 | npm in both layouts; pnpm 12.11.2, yarn 4.18.1 and bun 1.4.3 in Vite | Local E3 builds, CLI/MCP and browser checks pass |
| Linux, Node 20 and 24 | npm in both layouts | E3 CI jobs; final-head results recorded in the PR |
| Windows, Node 20 and 24 | npm in Vite | E3 CI jobs plus real host path/process tests; final-head results recorded in the PR |
| Linux, Node 24 | pnpm 12.11.2, yarn 4.18.1 and bun 1.4.3 in Vite | E3 CI jobs; final-head results recorded in the PR |

CI preserves the full workspace tests, docs typecheck/build and token build on
Node 20 and 24. It builds the CLI before tests. Consumer jobs upload reports,
screenshots, locks and the candidate even when a case fails. Configured jobs
alone are not passing evidence; read the checks for the reviewed commit.
Node 21-23 and 25+, other manager releases, non-npm Next.js installs, browser
engines other than Chromium and persistent editor/desktop MCP registration are
unverified. The declared Node `>=20` floor is a runtime contract, not evidence
that every intervening or future major was tested.

## Publication checkpoint

Read-only registry checks on 2026-10-13 report:

- `werewolf-ui` exists at `0.0.0`, with public maintainer `silvershadelynx`.
  This does not establish that the current operator may publish it.
- `0.1.0-alpha.0` is absent (`E404`). This is availability at check time, not
  a reservation or approval of the version.
- `npm whoami --json` and the organization lookup return `E401`. Publish
  access and the `@werewolf-ui` organization remain unverified.

The owner reviews these items before a separate publication change:

- Confirm the authenticated npm identity and write access to `werewolf-ui`.
  Recheck version availability and account publishing requirements.
- Approve the version, alpha tag and public access. The proposed tag is
  `alpha`; it does not replace `latest`. Keep the proprietary license and
  complete bundled notices. The current private flag deliberately blocks
  publication and changes only in that separately approved commit.
- Approve this changelog: complete init/add/theme/lint/docs/native token export
  commands, five offline MCP tools, versioned component/rule/token catalog and
  conflict-safe writes. Component APIs/specs and non-color values retain their
  existing draft or pending status.
- Review provenance from an owner-approved hosted publication workflow, bound
  to the approved repository commit. The current workflow neither publishes
  nor creates a provenance attestation. Configure and verify it separately;
  do not describe a locally packed tarball as attested.
- After any publication metadata/version change, rerun the full gate, compare
  the exact tarball integrity with its report, and approve that artifact.
  Release only the reviewed artifact. Never rebuild silently between approval
  and publication.
- After publication, verify a clean public install of the exact version, both
  binary aliases, both app builds and the five MCP tools. Record the actual
  version and dist tag, and replace illustrative version labels in the MCP
  docs. Do not mark this step complete before observing it.

## Dependency licenses

E3 adds only test/build dependencies: `playwright` and `playwright-core`
1.64.0 are Apache-2.0 (installed license files checked 2026-10-13). Vite 6.4.4
in the real fixture is MIT. They do not enter the CLI runtime bundles or
tarball. App fixtures otherwise use the repository's existing dependency
versions. No existing repository dependency is upgraded. The public package's
bundled license notice collector and license assertions remain in force.
