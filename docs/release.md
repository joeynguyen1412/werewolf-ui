# Local release candidate and publication handoff

E3 ships in #136, after E1 in #134 and E2 in #135. `werewolf-ui@0.1.0-alpha.0`
is published on npm (see the [publication record](#publication-record)). Only
the manual publish workflow stages a release, and only Joey's two-factor
approval publishes it. The consumer gate and CI never publish or deploy.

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
Catalog discovery and the MCP tools use the packaged offline data; `check_page` (from `0.1.0-beta.0`) opens only pages on this computer.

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

The fixtures pin React 19.3.0, the styling framework 4.3.3, Next.js 16.5.0 and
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
- The installed stdio server initializes, advertises its tools (six from
  `0.1.0-beta.0`) and answers the five catalog, theme and lint
  calls with the package data version; `check_page` refuses a remote URL with
  `WW_URL`. It preserves seed,
  stylesheet and supplied source bytes.
- Each app builds and renders in Chromium. Dark/light generated accent fill,
  text, radius, page background and primary text match independently exported
  JSON token values. The page colors differ between modes. Height applies. Keyboard focus has its generated outline;
  the dialog traps focus and returns it to the trigger after Escape. A separate
  coarse-pointer context checks 36px inputs, 16px input text and 44px button
  hit areas. Browser exceptions in either context fail the case. Negative experiments
  must reject an invisible focus ring and a light page using the dark fill.

## Native layouts

The same `npm run test:consumers` run installs that packed tarball into copies of the iOS and Android fixtures (`packages/cli/consumers/native`). It runs `init --platform` and `add` for every component with native status through the installed binary, then runs `scripts/native-gate.mjs` on those copies without regenerating the repository fixtures. A missing iOS or Android toolchain skips that platform and the script still exits 0. Joey runs this on his machine before the release that ships native.

### Manual checklist

These four checks are not part of the automated gate. Walk the pilot gallery on a device or simulator before that release:

- VoiceOver reads each pilot control's name and state.
- TalkBack reads each pilot control's name and state.
- The largest text size does not clip the controls.
- Check both modes: light and dark show the same controls with readable text.

#### List and ListItem

`List` draws its own swipe actions, row press and focus ring, so none of this is covered by the compile gate. The repository fixtures hold a List section in both galleries. Walk it by hand on a device before the release that ships `List`:

- Both variants in both modes: `grouped` shows one Card box with a divider between rows and no double line under the top border; `cards` shows one box per row with the gap.
- The largest Dynamic Type size and Android font scale 2.0 with a two-line row, a wide trailing Badge and a long title: the row grows, the name is not cut, and the Badge squeezes the title (the known limit, deferred).
- Right to left: rows, chevron, swipe direction (`leadingActions` are revealed by swiping toward the end of the layout) and tile order mirror.
- Swipe on a physical device inside a `ScrollView` or `verticalScroll` and inside a Sheet body: vertical scroll still works, only one row is open, and the back swipe from the leading screen edge still works on iOS.
- VoiceOver and TalkBack on a plain row, a pressable row, a current row (`selected`), a selection-mode row and a row with actions: custom actions are listed and work, a long press opens the tiles, the reading order is title, supporting line, trailing content, and the leading mark is not read.
- Reduce motion on and off: the row follows the finger either way, and only the settle, the long-press open and the close skip their animation.
- The keyboard focus ring inside the row edge in `grouped` and outside in `cards`.
- A bottom Sheet whose body is a `grouped` List of the same actions as a row's swipe actions (the screen path that makes swipe never the only way).

#### Table

`Table` scrolls its own rows, dims them while `pending`, pins its selection bar above the bottom inset and announces both, so the compile gate does not cover how it behaves. The fixtures hold a Table section in both galleries. Walk it by hand on a device before the release that ships `Table`:

- A record list in both modes with `pending` toggling (Reload): the rows stay, dim to the pending opacity and keep their scroll position. VoiceOver and TalkBack say the loading label once, and Reduce Motion (iOS) or Remove animations (Android) makes the dim instant.
- Search until nothing matches: the empty state replaces the rows without moving the toolbar, and its action clears the filters.
- Filters Sheet and the row More menu: a choice closes the layer and focus returns to the button that opened it. Long press on a row opens the same menu.
- Select mode: the bar rises above the bottom inset (try it with a BottomNav on screen and a gesture bar), the last row can be scrolled clear of it, and Select all and Clear change the count.
- The largest Dynamic Type size and Android font scale 2.0: rows wrap, nothing is cut, and the bar's buttons stay reachable.
- Right to left: rows, the bar and the menu mirror.
- Never a horizontal grid: no screen in the gallery scrolls sideways.

#### Timeline and TimelineItem

The compile gate cannot see how the connector stretches, so walk the Timeline section of both galleries by hand before the release that ships `Timeline`:

- All three sizes in both modes: the line runs from under one marker to the next with a small gap, stops at the event that says `last: true`, and a dot, an icon and an avatar sit centered in the same marker box.
- The largest Dynamic Type size and Android font scale 2.0 with a long title and a long description: the event grows, the line still reaches the next marker, and the title row never shrinks below the marker.
- Right to left: the rail moves to the right edge and the text keeps reading order.
- VoiceOver and TalkBack: each event is one stop, read as title, time, description, then the status word (done, needs attention, failed, in progress), and the rail is not read. `statusLabel` replaces the word.
- A Timeline inside a `ScrollView` or `verticalScroll`: it does not scroll by itself.

The Slider draws its own track, thumb, gesture, haptic and value bubble, so the compile gate does not cover how it feels. Walk the Slider section of both galleries on a device before the release that ships `Slider` (iOS 16 or newer, Android API 24 or newer, both modes):

- A Slider inside a `ScrollView` or `verticalScroll` and inside a Sheet body: a vertical drag still scrolls, a horizontal drag moves the thumb, and a tap on the track jumps there.
- The stepped Slider gives one light tick per step while dragging and none when `haptics` is false; the continuous Slider never ticks. A tap does not tick.
- The value bubble sits above the thumb while dragging, is not covered by the finger, and fades without motion under Reduce Motion (iOS) or Remove animations (Android).
- VoiceOver (swipe up and down) and TalkBack (volume keys and swipe) step the value by `step`, read the label then the value, and `onValueCommit` fires after each step.
- Right to left: the range grows from the right edge and a drag to the left raises the value.
- The thumb is at least 44 points wide to touch on a phone, and the largest Dynamic Type size and Android font scale 2.0 leave the bubble readable.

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
| Linux, Node 20 and 24 | npm in both layouts | E3 CI jobs pass at final head `72f0384` |
| Windows, Node 20 and 24 | npm in Vite | E3 CI jobs plus real host path/process tests pass at final head `72f0384` |
| Linux, Node 24 | pnpm 12.11.2, yarn 4.18.1 and bun 1.4.3 in Vite | E3 CI jobs pass at final head `72f0384` |

Since 2026-10-14, pull requests and pushes to `main` run only CI's `test` job:
the full workspace tests on Node 20 and 24 after building the CLI, and the
docs typecheck/build and token build once, on Node 24. The seven layouts above
run in `.github/workflows/consumers.yml`, by hand (Run workflow) or from
Publish, which requires all of them to pass before staging. A Windows or
manager-specific regression can therefore surface only at release or in a
manual run. Consumer jobs upload reports, screenshots, locks and the candidate
even when a case fails. Configured jobs alone are not passing evidence; read
the checks for the reviewed commit.
Node 21-23 and 25+, other manager releases, non-npm Next.js installs, browser
engines other than Chromium and persistent editor/desktop MCP registration are
unverified. The declared Node `>=20` floor is a runtime contract, not evidence
that every intervening or future major was tested.

## Publication checkpoint

Registry and account checks on 2026-10-13 report:

- `werewolf-ui` exists at `0.0.0`, an empty placeholder with no executable,
  and `latest` points to it. Its maintainer `silvershadelynx` (Joey) is
  signed in with `read-write` access and two-factor authentication for
  sign-in and writes.
- `0.1.0-alpha.0` is absent (`E404`). The publish workflow checks again
  before staging.
- The repository is private. npm generates provenance only for public
  repositories, so this release has no provenance attestation. Do not
  describe it as attested.
- Update 2026-12-10: the repository is public now (Joey made it public on
  2026-12-10; `gh repo view` reports `PUBLIC`). npm provenance comes with
  trusted publishing from a public repository, and the `stage` job of
  `publish.yml` has `id-token: write` for that. `werewolf-ui@0.1.0-beta.8`,
  published from `main` at `9805d44`, has a provenance attestation on npm
  (SLSA provenance v1, naming this repository and `publish.yml`), and the
  stage log of Publish run #32 says the provenance statement was signed and
  published to the transparency log. `npm view werewolf-ui@<version> dist`
  lists no attestation for `0.1.0-alpha.0` through `0.1.0-beta.7`. The bullet
  above stays as the 2026-10-13 check for `0.1.0-alpha.0`.

Joey decides on 2026-10-13:

- Version `0.1.0-alpha.0`, staged with dist tag `alpha`. After the clean
  install check, `latest` moves to it and `0.0.0` is deprecated, so the
  documented `npx werewolf-ui` runs the alpha. This replaces the earlier
  proposal to leave `latest` unchanged.
- Unscoped npm packages are always public, so the bundled code is readable.
  The license is MIT (since 0.1.0-alpha.1; earlier versions were `UNLICENSED`) with complete bundled notices.
- Changelog: complete init/add/theme/lint/docs/native token export commands,
  five offline MCP tools, versioned component/rule/token catalog and
  conflict-safe writes. Component APIs/specs and non-color values retain their
  existing draft or pending status.
- Publish through trusted publishing (no stored token) with staged
  publishing: the workflow stages the exact gate-tested tarball, and nothing
  becomes public until Joey approves it with two-factor authentication.

## Publication procedure

The publish workflow ships in #139 and #140. It runs only by manual dispatch,
fails on any branch other than `main`, and has four jobs:

- `pack` has read-only repository access and no npm credential. It builds and
  packs the CLI without fixtures or a browser and reports the integrity.
- `gate` has the same access. It refuses a version that differs from
  `package.json` or that the registry already has, reruns the full tests and
  the Next/Vite npm consumer gate on Node 24 without a dependency cache,
  verifies the gate report against the exact tarball by sha256 and integrity,
  and hands over only that tarball.
- `platforms` calls `consumers.yml` with read-only access: all seven layouts
  (Linux and Windows, Node 20 and 24, npm, pnpm, yarn and bun) must pass.
  Every layout installs the native files; Ubuntu, Node 24, npm also compiles
  the Kotlin. `native` compiles and tests both platforms from the source.
- `stage` is the only job that can request the npm OIDC token. It checks out
  no code and installs no dependencies (npm 11.19.0 itself installs without
  scripts). It downloads the tested tarball, requires `platforms` to pass and
  its re-hash, the gate's integrity and the independent pack's integrity to be
  identical, then runs `npm stage publish`. The tag follows the version: a
  release such as `0.1.0` goes to `latest`, and a prerelease such as
  `0.2.0-beta.1` goes to its label (`beta`, `alpha`, `rc`), so it never moves
  `latest`. Any other version string fails before staging. Up to
  `0.1.0-beta.9` the step always staged with `beta` (`alpha` up to
  `0.1.0-alpha.4`). The build is
  reproducible, so a tarball altered while unlocked fixture dependencies
  install fails here.

Actions are pinned to commit SHAs of their upstream release tags, and
`packages/cli/test/publish-workflow.test.mjs` fails if the token reaches
another job, the stage job runs repository or dependency code, an action is
not pinned, the dry-run default and branch refusal change, stage stops
requiring every layout, the tag stops following the version, or CI starts
running the consumer matrix.

The first release followed these steps. A later release bumps the version
in a reviewed change and skips step 2 while the trusted publisher exists:

1. Run **Publish** on `main` with version `0.1.0-alpha.0` and `dry_run`
   checked (the default; any value other than unchecked stays a dry run).
   Nothing reaches npm. A green run proves the gate, the reproducible pack,
   the handover and the stage command line. It cannot test the OIDC exchange,
   the trusted publisher match or whether stage-only permission accepts
   `--tag alpha`; those run first in step 3.
2. On npmjs.com, open the `werewolf-ui` package settings and add a GitHub
   Actions trusted publisher: user `joeynguyen1412`, repository
   `werewolf-ui`, workflow `publish.yml`, no environment. Keep the default
   stage-only permission; leave direct publish and dist-tag access off. In
   the same settings, set publishing access to require two-factor
   authentication and disallow tokens. A new trusted publisher expires unless
   a publish succeeds within 2 days, so run step 3 right after.
3. Run **Publish** again with `dry_run` unchecked. The summary shows the
   commit, ref and integrity; the run keeps the report and tarball. If only
   the stage step fails with an authentication or permission error, compare
   the trusted publisher fields with this file; a saved configuration cannot
   be edited, so delete it, add it again and rerun within the new 2 days.
4. Before approving, open the run itself and confirm its header shows branch
   `main` at the reviewed merge commit. The summary is written by the run and
   is not proof of its own origin. Then review with
   `npm stage list werewolf-ui` and `npm stage view <stage-id>`. Approve with
   `npm stage approve <stage-id>` only if the staged integrity equals the
   summary; otherwise `npm stage reject <stage-id>`. Never rebuild between
   staging and approval, and reject any stage you did not start. For a check
   that does not rely on the runner, pack the merge commit locally with
   `npm ci`, `npm run build:cli` and
   `npm pack -w werewolf-ui --ignore-scripts --json`, and compare its
   integrity too.
5. Verify a clean public install of the exact version: both binary aliases,
   both app builds and the five MCP tools. Only then move `latest` to it and
   deprecate `0.0.0`. Record the actual version and dist tags and replace
   illustrative version labels in the MCP docs. Do not mark this step
   complete before observing it.

Anyone who can push a branch could dispatch a modified `publish.yml` from
it, and npm matches only the workflow file name without an environment. The
branch refusal inside the file does not stop a modified copy. Such a run can
only stage, never publish, which is why step 4 checks the run's branch and
commit rather than its summary. A protected GitHub environment
limited to `main` would close this at the token level; on a private
repository it needs a paid GitHub plan. The first real stage confirmed that
a stage-only trusted publisher accepts `--tag alpha`, and the real stage of
`0.1.0-beta.0` confirmed it accepts `--tag beta` as well. `--tag latest` is
first used by `0.1.0`; a dry run cannot test it.

## Changelog with every CLI release

Every CLI release updates the docs-site changelog, English and Vietnamese
(`apps/docs/lib/docs/changelog.ts`), in the same batch as the version move
in `apps/docs/lib/docs/release.ts`. The entry covers every change since the
previous CLI release, read from `git log <previous publish commit>..<this
publish commit>`, not only CLI code: component updates move from "Since"
into "Site updates", and the release note names what the CLI itself
gained. Work merged after the publish commit stays under "Since" the new
version. Plain user-facing wording, no em dashes. A release is not done
until that change is merged.

## Publication record

`werewolf-ui@0.1.0-alpha.0` is published on 2026-10-13 at 17:07:30 UTC.

| Item | Value |
| --- | --- |
| Source | `main` at `7cf7966`, merge of #140 |
| Dry runs | Run 38428406047 fails at the stage step (tarball path read as a GitHub shorthand, fixed in #140); run 38431793210 passes |
| Staging run | 38433810200: `pack`, `gate` and `stage` pass with `dry_run` off |
| Stage | stage id recorded privately, staged by GitHub Actions trusted publishing, tag `alpha`, validated, then approved by Joey with two-factor authentication |
| Integrity | `sha512-ok02vDAMFCvS7kQEneX3PDPSAVPL9Y7RjVkyAJdvrxdcb4kutQZD+gmx9uO5xo6G5wnhD7VR5LmKdPltjxVz2w==` (shasum `367bc9d63defb282ed2b5705b77d7777fc0d32be`), equal to the gate, the independent pack, the re-hash and a local macOS build |
| Dist tags | `latest` and `alpha` point to `0.1.0-alpha.0` |
| `0.0.0` | Deprecated: "Empty placeholder with no CLI. Use werewolf-ui@0.1.0-alpha.0 or later." |
| Provenance | None (private repository) |

Clean public install, on macOS with Node 24.21.0 and npm, from the public
registry into fresh Next and Vite apps: the lockfile resolves the registry
tarball with that integrity, both `werewolf-ui` and `wolf` report the
version, installed files are byte-identical to the build with no checkout
path, and init/add/theme/tokens build/conflict handling, lint and fix, all
five MCP tools, both app builds and the browser checks pass. From an empty
directory, `npx werewolf-ui --version` resolves `latest` to `0.1.0-alpha.0`,
and the documented MCP client entry lists all five tools. Other hosts, Node
versions and package managers rely on CI run 38431737995 at `7cf7966`, whose
nine jobs pass with the locally packed tarball of the same reproducible
build; they were not repeated against the registry.

The published README still describes a local alpha that is not published,
because it was packed before this record. The next release ships the
current README.

## Dependency licenses

E3 adds only test/build dependencies: `playwright` and `playwright-core`
1.64.0 are Apache-2.0 (installed license files checked 2026-10-13). Vite 6.4.4
in the real fixture is MIT. They do not enter the CLI runtime bundles or
tarball. App fixtures otherwise use the repository's existing dependency
versions. No existing repository dependency is upgraded. The public package's
bundled license notice collector and license assertions remain in force.

## Release 0.2.5

`werewolf-ui@0.2.5` is published on 2026-12-31 at 03:00:29 UTC from `main` at
`654a182` (PR 797), through Publish runs 48 (52884320676, dry run) and 49
(52886702543) and an approved stage with `--tag latest` (stage id recorded
privately). Integrity
`sha512-54yP9Fj5WldafuFMEmQixJx3h/qth6um/YC8BGWKAGlg1Pu0WRJmcNMEhHhXQsztb4Dh2sUnr2/3jOq8MWDAZw==`
(shasum `8b83d56e5864a24165aeb6a5dff9a0c121feb748`), the same in run 48's dry
run stage, run 49's stage and on npm, with an SLSA v1 provenance attestation.
`latest` moved to `0.2.5` automatically with no manual `dist-tag` step; old
dist tags `beta` (`0.1.0-beta.9`) and `alpha` (`0.1.0-alpha.4`) remain.

The version is bumped from `0.2.4` to `0.2.5` in the same places as 0.2.4,
with the version header of the 69 iOS and 69 Android fixtures regenerated by
`scripts/native-gate.mjs`. It stays a `0.2.x` release because the last releases
that added a framework did too, and no command, option, exit code, token or prop
is removed. `CLI_CATALOG` and `CLI_FRAMEWORKS` do not change, and the "next
release" notes about `update` leave `README.md`, `docs/cli.md` and the CLI and
Troubleshooting pages. The packed catalog (`data/manifest.json`) has 90 React
items (equal to `CLI_CATALOG`), 95 Vue items (`direction` is new), 97 Svelte
items, 103 Angular items and 69 native components per platform. The tarball
holds 219 files.

Changelog against `0.2.4` (`git log a9dbeee..ea10698` on `main`, PR 745 and
PR 760 to PR 796):

- `npx werewolf-ui update` (PR 796) previews the web components and the token
  stylesheet that are behind, and `--apply` writes the files nobody edited.
- Look: Counter buttons are soft icon buttons inside the field (PR 792) and the
  BottomNav pill is wider (PR 793), on the web, iOS and Android.
- Phones: Toast and swipe action fixes (PR 763), Android List gestures (PR 769),
  Sheet swipes (PR 781), and Select, Popover and menu touches (PR 788).
- Right to left: the sliding marks (PR 764), ButtonGroup, ColorPicker, List,
  BottomNav and Switch on iOS (PR 765 to PR 767), and an inherited direction for
  Tabs, ToggleGroup, RadioGroup, Slider, Calendar and Carousel (PR 768, PR 771,
  PR 780, PR 784, PR 786).
- Interaction fixes from the shared scenario lists in every web framework: TimePicker
  and EmojiPicker (PR 774), ScrollArea (PR 776), ResizablePanels (PR 777), Command
  (PR 778), ColorPicker (PR 779), Slider (PR 780), FileUpload (PR 782), Tree
  (PR 783), Calendar and DatePicker (PR 784), RichTextEditor (PR 785), Carousel
  (PR 786), OtpInput and Tokenizer (PR 787), MessageActions and Toolbar (PR 790),
  and Angular menus and layers (PR 791).
- Breaking: no command, option, exit code or prop is removed. Tabs, ToggleGroup and
  RadioGroup with no `dir` now follow a right-to-left page. The tokens do not
  change. A React app with every component has 31 changed files and one new one
  (`lib/direction.ts`), Vue 45 and one new one, Svelte 49 and Angular 32. A native
  app reruns `init --platform`, then `add bottom-nav counter switch` on iOS or
  `add bottom-nav counter list` on Android with `--overwrite`.
- Not in the tarball: the 0.2.4 publish record (PR 760), Templates and the legal
  pages (PR 761, PR 762), the blog (PR 745, PR 772, PR 773, PR 775), CI (PR 770),
  the manual QA checklist (PR 789), the token test (PR 794) and the GitHub links of
  the docs site (PR 795).

Checked by hand with the packed candidate, outside the automated gate, which has
no packed Angular, Vue or Svelte app yet:

- New Vite React and Vue apps, a Next.js app, a SvelteKit 3 app, Angular 21 and 22
  apps and a server-rendered Angular 22 app: `init`, all 85 components and
  `agent-bridge` in one `add`, a second `add` that changes nothing, `update` that
  finds nothing to do, and a production build that imports every component.
- The React, Vue, Next.js, SvelteKit and Angular 22 apps made with 0.2.4, with two
  edited files: the `update` preview writes nothing, `--apply` updates the rest and
  keeps the edits, an edited file that has a new version takes it with `--overwrite`,
  and the apps build.
- iOS and Android projects made with 0.2.4 and updated with the steps above end with
  the same component code as the new version. They are not compiled here; **Native**
  compiles the same sources in CI.
- `add` in a SvelteKit app removes the generated `node_modules/$app` types when it
  installs packages, so run `npx svelte-kit sync` (or `npm run dev`) before the next
  command, as before.
- Not checked: any of these apps in a browser, Safari, Firefox, screen readers and
  real phones. The open items are in `docs/evidence/sphinx-manual-qa-checklist.md`.

Steps:

1. Push `chore/release-0-2-5` and open a draft PR. Wait for every check to go green. Merge on Joey's word. Done on 2026-12-31 (PR 797, `654a182`).
2. Actions, **Publish**, Run workflow on `main` with version `0.2.5` and `dry_run` checked. Wait for green. Done on 2026-12-31 (run 48, `52884320676`).
3. Run it again with `dry_run` unchecked, once. Done on 2026-12-31 (run 49, `52886702543`).
4. Confirm the run header shows `main` at the merge commit. Joey approves the stage with two-factor authentication. Done on 2026-12-31.
5. Verify `werewolf-ui@0.2.5` on npm with `latest` pointing to it, and `npx werewolf-ui@latest update` in an app made with 0.2.4. Done on 2026-12-31 (a new Vite React app with Counter, Tabs and Toast from 0.2.4: the preview lists four files to update and one to add, `--apply` writes them, and the production build passes).
6. Record the publish here, date the 0.2.5 entry in `RELEASES`, make `date` required again and update `docs/STATUS.md`. Done on 2026-12-31.

## Release 0.2.4

`werewolf-ui@0.2.4` is published on 2026-12-27 at 08:53:40 UTC from `main` at
`a9dbeee` (PR 759), through Publish runs 46 (52071353906, dry run) and 47
(52073931792) and an approved stage with `--tag latest` (stage id recorded
privately). Integrity
`sha512-y9uhQC1pt7Yux9bILSFthDKYh2pSjSfpPPyzAwo3Vrku6Md3JUtS4jmWVrCIi0LgTrkywYkaNJlhlwPqiOEJ/A==`
(shasum `a1cd58172e4cc68ef8efba8c40b2937a4579f784`), the same in run 46's dry
run stage, run 47's stage and on npm, with an SLSA v1 provenance attestation.
`latest` moved to `0.2.4` automatically with no manual `dist-tag` step; old
dist tags `beta` (`0.1.0-beta.9`) and `alpha` (`0.1.0-alpha.4`) remain. The
tarball holds 219 files.

The version is bumped from `0.2.3` to `0.2.4` in the same places as 0.2.3,
with the version header of the 69 iOS and 69 Android fixtures regenerated by
`scripts/native-gate.mjs`. It stays a `0.2.x` release because Svelte support
also shipped in one (0.2.1), and no command, option, exit code, token or prop is
removed. `CLI_FRAMEWORKS` gains `angular`, so component pages show
`npx werewolf-ui add <name>` for Angular, and the "next CLI release" notes leave
the Installation page and `README.md`. The packed catalog
(`data/manifest.json`) has 90 React items (equal to `CLI_CATALOG`), 94 Vue
items, 97 Svelte items, 103 Angular items and 69 native components per
platform.

Changelog against `0.2.3` (`git log cc24ea6..01294e1` on `main`, PR 715 to
PR 758):

- Angular 21 and 22 (PR 718 to PR 723, PR 725 to PR 727, PR 729 to PR 734): all
  85 web components (`registry/werewolf/angular/ui/`), tested for parity against
  React (`packages/angular`). `init` and `add` detect Angular apps and install
  one file per component, including registry URL installs. Angular `AgentBridge`
  and agent registration for 30 Angular components share `lib/agent-core.ts`.
- NumberInput (PR 715, PR 720, PR 724), SortableList (PR 728, PR 738, PR 740)
  and Combobox (PR 736, PR 739, PR 742): one set of behaviors in every web
  framework, from shared scenario lists, and a search that ignores Latin accents
  (Command, PhoneInput and EmojiPicker too).
- DropdownMenu, ContextMenu and PhoneInput inside a Dialog, Sheet or AlertDialog
  (PR 741, PR 746, PR 747, PR 750 to PR 754), and Sheet swipes that a tap on a
  control left stuck (PR 753).
- Phones (PR 756, PR 757): the bottom Sheet with the keyboard open, Tabs and
  ToggleGroup lists that scroll sideways, and long Command lists in React.
- RichTextEditor in React and Vue shows the tools that are on (PR 735). Logo
  adds the Angular mark.
- Breaking: no command, option or exit code changes. The tokens and the native
  sources do not change. An existing web app runs `add <name>` again with
  `--overwrite <path>` for each changed file, the shared files under `lib`
  included: 15 files in a React app with every component, 23 in Vue and 28 in
  Svelte. A native app has nothing to update.
- Not in the tarball: the 0.2.3 publish record (PR 716), the scenario runners and
  Chromium checks (PR 717, PR 748, PR 749, PR 758), the homepage (PR 737,
  PR 744), the Interaction testing page (PR 743), the AXIS article (PR 706,
  PR 755) and the web font of the docs site (PR 756).

Checked by hand with the packed candidate, outside the automated gate, which has
no packed Angular, Vue or Svelte app yet:

- New Angular 21 and 22 apps: `init`, all 85 components and `agent-bridge` in one
  `add`, then a production build with strict templates of the 580 Angular
  examples the docs print. A server-rendered Angular 22 app prerenders Button,
  Dialog, Select and Tabs. A second `add` changes nothing.
- New Vite React and Vue apps and a new SvelteKit 3 app: the same install, their
  type checks and `npm run build`.
- The same three apps made with 0.2.3 and updated with `--overwrite` end with the
  same component files as a new install, and build. A SvelteKit app may need
  `npx svelte-kit sync` before `init`.
- Not checked: the Angular app in a browser from this tarball, Safari, Firefox
  and real phones.

Steps:

1. Push `chore/release-0-2-4` and open a draft PR. Wait for every check to go green. Merge on Joey's word. Done on 2026-12-27 (PR 759, `a9dbeee`).
2. Actions, **Publish**, Run workflow on `main` with version `0.2.4` and `dry_run` checked. Wait for green. Done on 2026-12-27 (run 46, `52071353906`).
3. Run it again with `dry_run` unchecked, once. Done on 2026-12-27 (run 47, `52073931792`).
4. Confirm the run header shows `main` at the merge commit. Joey approves the stage with two-factor authentication. Done on 2026-12-27.
5. Verify `werewolf-ui@0.2.4` on npm with `latest` pointing to it, and a clean public install in a new Angular app. Done on 2026-12-27 (a new Angular 22 app: `init`, `add button dialog select tabs` and a production build pass).
6. Record the publish here, date the 0.2.4 entry in `RELEASES`, make `date` required again and update `docs/STATUS.md`. Done on 2026-12-27.

## Release 0.2.3

`werewolf-ui@0.2.3` is published on 2026-12-25 at 04:18:59 UTC from `main` at
`cc24ea6` (PR 712), through Publish runs 44 (51718636509, dry run) and 45
(51720721323) and an approved stage with `--tag latest` (stage id recorded
privately). Integrity
`sha512-bHnzsNGBwV5MYwT9gpkRCg/2yZvsHKvV8W2N0PsV2bTt+Lr4kAHwbQPxZD5lUi8ZVUZoXYkRqg2igMiSXvnfkA==`
(shasum `366afdf5e4cc2ad51a71db51b2b1c8e95686fcc7`), the same in run 44's dry
run stage, run 45's stage and on npm, with an SLSA v1 provenance attestation.
`latest` moved to `0.2.3` automatically with no manual `dist-tag` step; old
dist tags `beta` (`0.1.0-beta.9`) and `alpha` (`0.1.0-alpha.4`) remain. The
tarball holds 219 files.

The version is bumped from `0.2.2` to `0.2.3` in the same places as 0.2.1,
with the version header of the 69 iOS and 69 Android fixtures regenerated by
`scripts/native-gate.mjs`.

Changelog against `0.2.2` (`git log 7d08d65..ca7d819` on `main`, PR 688 to
PR 711, then PR 713 and PR 714):

- New apps (PR 713, PR 714): `init` and `add` set up SvelteKit 3, which maps
  `#lib` in `package.json` instead of `$lib`, and the components pass the strict
  type check of a new Vite app, whose `npm run build` stopped on them.
- Web, all three frameworks (PR 693, PR 697, PR 703, PR 704): the edge of a List
  inside a Sheet or Dialog and its uncut focus rings, the larger touch area
  of Sidebar items, OtpInput paste, a disabled inline ColorPicker, the first List
  tap after a swipe, Tokenizer composition, and panels added to ResizablePanels
  (Vue in PR 699, Svelte in PR 701).
- Vue (PR 699, PR 702, PR 705): slot content that changes, `v-model` modifiers,
  Textarea and RichTextEditor imports in dev, form reset and cleared values.
- Svelte (PR 700, PR 701, PR 704, PR 705): bound variables that start undefined,
  form reset, form events and cleared values, one Tab stop per group, item order
  and labels that change, typing on a closed Select, List and Timeline lines.
- Native (PR 691, PR 693, PR 698): no divider above the first row of a grouped
  List, no clipped shadows and focus rings, and the optional
  `WerewolfSheetStyle`. Only `List`, `Sheet` and three runtime files (layers,
  list, modifiers) change on each platform.
- Checks (PR 692, PR 696): `small-target` accepts a text link one line tall with
  room around it, counts `::after`, and measures a disabled control as if it
  were enabled.
- Breaking: no command, option or exit code changes. The tokens and the theme do
  not change, so a web app only runs `add <name>` again with `--overwrite <path>`
  for each changed file. `List` and `Sheet` on native need the new runtime, so a
  native app reruns `init --platform ios|android` first, then
  `add list sheet --platform ios|android` with `--overwrite <path>` for each
  file it names (their Checkbox dependency is named too, for its version
  header).
- Not in the tarball: the approval rules (PR 688), the 0.2.2 publish record
  (PR 689), the CLI snapshot workflow (PR 690), the nightly render check
  (PR 692), the verify skill (PR 707), docs page weight (PR 708, PR 711) and CI
  (PR 709, PR 710).

Steps:

1. Merge PR 713 and PR 714, then update this branch from `main`. Push `chore/release-0-2-3` and open a draft PR. Wait for CI, Pro guard, Native fixtures, Native, Gitleaks and Consumers to go green. Joey merges. Done on 2026-12-25 (PR 712, `cc24ea6`).
2. Actions, **Publish**, Run workflow on `main` with version `0.2.3` and `dry_run` checked. Wait for green. Done on 2026-12-25 (run 44, `51718636509`).
3. Run it again with `dry_run` unchecked. Done on 2026-12-25 (run 45, `51720721323`).
4. Confirm the run header shows `main` at the merge commit. Joey approves the stage with two-factor authentication. Done on 2026-12-25.
5. Verify `werewolf-ui@0.2.3` on npm with `latest` pointing to it, and a clean public install. Done on 2026-12-25 (a new SvelteKit 3 app: `init`, `add button dialog select`, type check and build pass).
6. Record the publish here, date the 0.2.3 entry in `RELEASES`, make `date` required again and update `docs/STATUS.md`. Done on 2026-12-25.

## Release 0.2.2

`werewolf-ui@0.2.2` is published on 2026-12-23 at 11:00:36 UTC from `main` at
`7d08d65` (PR 687), through Publish runs 42 (51305807084, dry run) and 43
(51311198206) and an approved stage with `--tag latest` (stage id recorded
privately). Integrity
`sha512-GnV2Z75yHiOwvegwnAv3EcB0EYdnV+10EVwwdQ8J+wclKN+mDHRarmsFlfp8A827+DozZID5HV7EWUhgS28bmw==`
(shasum `a7f5644784d18263b7599ab9acfd702bcc1cb655`), the same in run 42's dry
run stage, run 43's stage and on npm, with an SLSA v1 provenance attestation.
`latest` moved to `0.2.2` automatically with no manual `dist-tag` step; old
dist tags `beta` (`0.1.0-beta.9`) and `alpha` (`0.1.0-alpha.4`) remain. The
tarball holds 219 files; the packed catalog counts are unchanged from 0.2.1
(90 React items, 94 Vue items, 96 Svelte items and 69 native components per
platform, with eight MCP tools).

- PRs 684 and 685 fix iOS hit targets, focus loss when shadows change, and sheet presentation inside a ZStack. Regenerate affected Swift components with the updated CLI.
- PR 686 adds optional native component lists and install items to remote registry metadata. MCP selects the item and components for the requested platform.
- The catalog counts are unchanged. The version headers of all 69 Swift and 69 Kotlin fixtures are regenerated.

Steps, each after Joey's yes:

1. Push `chore/release-0-2-2` and open a PR. Wait for CI, Pro guard, Native fixtures, Native, Gitleaks and Consumers to go green. Joey merges. Done on 2026-12-23 (PR 687, `7d08d65`).
2. Actions, **Publish**, Run workflow on `main` with version `0.2.2` and `dry_run` checked. Wait for green. Done on 2026-12-23 (run 42, `51305807084`).
3. Run it again with `dry_run` unchecked. Done on 2026-12-23 (run 43, `51311198206`).
4. Confirm the run header shows `main` at the merge commit and approve the stage with two-factor authentication. Done on 2026-12-23 (stage approved by Joey).
5. Verify `werewolf-ui@0.2.2` on npm with `latest` pointing to `0.2.2` and SLSA v1 provenance. Done on 2026-12-23.
6. Record the publish here (time, commit, runs, integrity, tags), add the npm publish date (UTC) to the 0.2.2 entry in `RELEASES`, make `date` required again, update `docs/STATUS.md`, and record the release in `werewolf-pro`'s `docs/DECISIONS.md`. Done on 2026-12-23 (DECISIONS entry recorded separately in `werewolf-pro`).

## Release 0.2.1

`werewolf-ui@0.2.1` is published on 2026-12-23 at 03:41:54 UTC from `main` at
`8d11577` (PR 682), through Publish runs 40 (51232075213, dry run) and 41
(51236538348) and an approved stage with `--tag latest` (stage id recorded
privately). Integrity
`sha512-RANKoTRmF1sLnwaVJy3thjsIuQYNq6NErsk2owkYyfqGCMNFLV2Nkh9e4nRgWjH6iG6M/sPAqMkiHo74VOgW4g==`
(shasum `a31a958490eebbda749dc854cd562a24419d830b`), the same in run 40's dry
run stage, run 41's stage and on npm, with an SLSA v1 provenance attestation.
`latest` moved to `0.2.1` automatically with no manual `dist-tag` step; old
dist tags `beta` (`0.1.0-beta.9`) and `alpha` (`0.1.0-alpha.4`) remain. The
tarball holds 219 files; the packed catalog (`data/manifest.json` in the npm
tarball) has 90 React items (equal to `CLI_CATALOG`), 94 Vue items (85
components, 9 support items), 96 Svelte items (85 components, 11 support
items) and 69 native components per platform.

The version is bumped from `0.2.0` to `0.2.1` in the same places as 0.2.0: the
package, the lockfile, the `version` fallbacks in `run.mjs`, the SARIF
`version` default in `output.mjs`, the release, catalog and native emit tests,
and the version header of the native consumer fixtures (header only,
regenerated with `scripts/native-gate.mjs`, 69 iOS and 69 Android). The
stale-data check in `package-data` now asks for `0.2.2`. The private workspace
packages keep `0.0.0`. The docs move in the same PR: `CLI_VERSION`, an undated
`RELEASES` entry (with `docs-pages.test.tsx` and the changelog heading allowing
the newest entry to stay undated until the publish record), the changelog note
and Site updates rows in English and Vietnamese, `svelte` in `CLI_FRAMEWORKS`
(component pages now show `npx werewolf-ui add <name>` for Svelte instead of the
registry URL), removing the "next CLI release" Svelte note on the Installation
page and in `README.md`, `docs/cli.md`, `docs/mcp.md` and `docs/STATUS.md`.

Changelog against `0.2.0` (`git log 9e8f714..cb10a00` on `main`, PR 662 to
PR 681):

- Svelte 5 and SvelteKit support (PR 669, PR 671 to PR 674, PR 676, PR 678,
  PR 681): all 85 web components ship in Svelte 5
  (`registry/werewolf/svelte/ui/`), tested for parity against React
  (`packages/svelte`). `init` and `add` detect Svelte apps on Vite and SvelteKit
  apps and install Svelte component folders (one `.svelte` file per part plus
  `index.ts`), including registry URL installs. Svelte `AgentBridge` and agent
  registration for 30 Svelte components share `lib/agent-core.ts` with React and
  Vue.
- Motion (PR 663, PR 665 to PR 667): entrances play only for content that
  arrives; status marks cross-fade in one cell; rows, errors and bars open and
  fold their own space; nine components and the Slider thumbs keep still under
  reduced motion. React, Vue and Svelte change together.
- Checks (PR 667): the lint warning `WW_MOTION`, and the render finding
  `reduced-motion` in `check` and `check_page`.
- Tokens (PR 675): the light `surface-seat` is a near-white key with a
  hairline, and picked List rows and RadioGroup cards take the new
  `surface-picked` utility (`color-background-picked-top`,
  `color-background-picked-bottom`, `shadow-picked`), on web, iOS and Android.
  Dark values do not change.
- Components (PR 680, PR 681): the bottom `Sheet` aligns its grabber, header,
  close button and body bleed on web, with the matching grabber width and top
  padding on native; `Logo` adds the Svelte mark.
- Breaking: no command, option or exit code is removed, and there are still
  eight MCP tools. `check` now exits 1 when a page still moves under reduced
  motion. `list` and `radio-group` need the new `surface-picked` utility, so an
  existing app runs `init` first, then `add <name>` again with
  `--overwrite <path>` for each changed file; native apps rerun
  `init --platform ios|android` and `add <name> --platform ios|android`.
- Not in the tarball: the 0.2.0 publish record (PR 662), the Select test fix
  (PR 664), the Motion docs page (PR 668), the 404 page and Pro menu (PR 677),
  the homepage artwork (PR 679) and the Svelte cells of the docs Code tab
  (PR 681).

Checked by hand with the packed candidate, outside the automated gate, which has
no packed Svelte app yet: a new SvelteKit 2 app with Svelte 5 and Vite 8 runs
`init`, installs all 85 components and `agent-bridge` in one `add`, passes
`svelte-check` with no errors and builds. The app needs a `src/lib` folder
before `svelte-kit sync`, or SvelteKit writes no `$lib` alias and `init` stops
with `WW_PROJECT_ALIAS`. A React app made with 0.2.0 has no `surface-picked`
until it runs `init` again.

Steps, each after Joey's yes:

1. Push `chore/release-0-2-1` and open a draft PR. Wait for CI, Pro guard,
   Native fixtures, Native, Gitleaks and Consumers to go green. Joey merges.
   Done on 2026-12-23 (PR 682, `8d11577`).
2. Actions, **Publish**, Run workflow on `main` with version `0.2.1` and
   `dry_run` checked. Wait for green, the `native` and `platforms` jobs
   included. The summary should say "Dry run: nothing was staged (tag latest)."
   Done on 2026-12-23 (run 40, `51232075213`).
3. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.2.1.tgz --tag latest`. Done on
   2026-12-23 (run 41, `51236538348`).
4. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt). Done on 2026-12-23 (stage approved by Joey).
5. Check `npm view werewolf-ui dist-tags`: `latest` should point to `0.2.1`
   with no hand move. Run the clean public install check: a fresh directory,
   then `npx werewolf-ui@0.2.1 --version`, `init` and the MCP tools (eight), and
   `add button` in a SvelteKit app. Done on 2026-12-23: `latest` points to
   `0.2.1`, `init` succeeded, `mcp` listed all eight tools, and `add button`
   installed the Svelte Button files in a SvelteKit app.
6. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the 0.2.1 entry in `RELEASES`, make `date` required
   again, update `docs/STATUS.md`, and record the release in `werewolf-pro`'s
   `docs/DECISIONS.md`. Done on 2026-12-23 (DECISIONS entry recorded separately
   in `werewolf-pro`).

## Release 0.2.0

`werewolf-ui@0.2.0` is published on 2026-12-21 at 17:52:54 UTC from `main` at
`9e8f714` (PR 661), through Publish runs 38 (50853494902, dry run; `gate`
passed on rerun after a transient Gradle plugin resolution miss) and 39
(50858457466) and an approved stage with `--tag latest` (stage id recorded
privately). Integrity
`sha512-pKfnV0Q5ve4IKB56RATbgL34z7vKNuT66v4KcHwjckI9ofgNtE4TwTe1jIm2Bflp3n+iM7zpU9a9bZbd+g0JqA==`
(shasum `ea14b8744b9752dd6478caec204e7a075f0cf08b`), the same in run 38's dry
run stage, run 39's stage and on npm, with an SLSA v1 provenance attestation.
`latest` moved to `0.2.0` automatically with no manual `dist-tag` step; old
dist tags `beta` (`0.1.0-beta.9`) and `alpha` (`0.1.0-alpha.4`) remain. The
packed catalog (`data/manifest.json` in the npm tarball) has 90 React items
(equal to `CLI_CATALOG`), 91 Vue items (85 components, 6 support items) and 69
native components per platform.

The version is bumped from `0.1.0` to `0.2.0` in the same places as 0.1.0: the
package, the lockfile, the `version` fallbacks in `run.mjs`, the SARIF
`version` default in `output.mjs`, the release, catalog and native emit tests,
and the version header of the native consumer fixtures (header only,
regenerated with `scripts/native-gate.mjs`, 69 iOS and 69 Android). The
stale-data check in `package-data` now asks for `0.2.1`. The private workspace
packages keep `0.0.0`. The docs move in the same PR: `CLI_VERSION`, an
undated `RELEASES` entry (with `docs-pages.test.tsx` and the changelog heading
allowing the newest entry to stay undated until the publish record), the
changelog note and Site updates rows in English and Vietnamese, removing the
"newer than 0.1.0" Vue note on the Installation page and `README.md`,
`docs/cli.md`, `docs/mcp.md` and `docs/STATUS.md` (the decision log moved to
the private `werewolf-pro` repository in PR 614). `CLI_CATALOG` stays at 90
React items (85 components, 5 support items), and the packed manifest now also
carries 91 Vue items (85 components, 6 support items) and 69 native components
per platform.

Changelog against `0.1.0` (`git log e3a73ed..85105b81` on `main`, PR 605 to
PR 660):

- Vue 3 and Nuxt support (PR 631, PR 633 to PR 652, PR 659): all 85 web
  components ship in Vue 3 (`registry/werewolf/vue/ui/`), tested for parity
  against React (`packages/vue`). `init` and `add` detect Vue 3 and Nuxt apps
  and install Vue component folders (one `.vue` file per part plus `index.ts`),
  including registry URL installs. Vue `AgentBridge` and agent registration for
  30 Vue components share `lib/agent-core.ts` with React.
- Web components (PR 612, PR 616, PR 623, PR 632): `Slider` adds
  `variant="inline"` with label and value inside the track; `Sidebar` renders
  the open column at `md` and up on the server; `Sheet` aligns bottom sheet
  behavior across web, iOS and Android; web dark glass buttons align with
  native.
- Native iOS and Android (PR 615, PR 617 to PR 620, PR 623 to PR 627, PR 629,
  PR 632, PR 654, PR 655, PR 657, PR 658, PR 660): full web parity sweep across
  actions, forms, overlays, navigation, layout, data display, feedback, chat
  and gallery controls, including attached `ButtonGroup` with a shared focus
  ring and seam, flush `ListItem` text, `fullWidth` native `Tabs`, recessed
  heat tracks, blurred inset shadows and rims, hit areas, bottom sheet
  behavior, keyboard handling and form controls.
- Design skill (PR 653): reads core references for standard screens and runs
  the CLI at `@latest`.
- Breaking: no command, option or exit code changes, and there are still eight
  MCP tools. Existing React apps get the web updates by running `add <name>`
  again; Vue or Nuxt apps run `init` and `add <name>`; native apps rerun
  `init --platform ios|android` and `add <name> --platform ios|android`.
- Not in the tarball: the 0.1.0 publish record (PR 605), the docs blog, RSS,
  halftone covers and AXIS posts (PR 606, PR 609, PR 611, PR 613, PR 628), the
  homepage artwork, guided dashboard build and agent section refresh (PR 607,
  PR 608), the PostHog bump (PR 610), the decision log move and agent doc
  cleanup (PR 614, PR 622), the CI sitemap and Compose compiler fix (PR 621),
  and the docs Code tab framework switch and Vue code cells (PR 630, PR 656).

Steps, each after Joey's yes:

1. Push `chore/release-0-2-0` and open a draft PR. Wait for CI, Pro guard,
   Native fixtures, Gitleaks and Consumers to go green. Joey merges. Done on
   2026-12-21 (PR 661, `9e8f714`).
2. Actions, **Publish**, Run workflow on `main` with version `0.2.0` and
   `dry_run` checked. Wait for green, the `native` and `platforms` jobs
   included. The summary should say "Dry run: nothing was staged (tag latest)."
   Done on 2026-12-21 (run 38, `50853494902`).
3. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.2.0.tgz --tag latest`. Done on
   2026-12-21 (run 39, `50858457466`).
4. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt). Done on 2026-12-21 (stage approved by Joey).
5. Check `npm view werewolf-ui dist-tags`: `latest` should point to `0.2.0`
   with no hand move. Run the clean public install check: a fresh directory,
   then `npx werewolf-ui@0.2.0 --version`, `init` and the MCP tools (eight).
   Done on 2026-12-21: `latest` points to `0.2.0`, `init` wrote 18 files and
   `mcp` listed all eight tools.
6. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the 0.2.0 entry in `RELEASES`, make `date` required
   again, update `docs/STATUS.md`, and record the release in `werewolf-pro`'s
   `docs/DECISIONS.md`. Done on 2026-12-21 (DECISIONS entry recorded separately
   in `werewolf-pro`).

## Release 0.1.0

`werewolf-ui@0.1.0` is published on 2026-12-13 at 15:55:02 UTC from `main` at
`e3a73ed` (PR 604), through Publish runs 36 (49125977504, dry run) and 37
(49128653216) and an approved stage with `--tag latest` (stage id recorded
privately). Integrity
`sha512-6DB7Sj6XocmpXAQEIVfZ8CO7sdtfkuJTdKiNJvTqlYBZ73e93M5in0GznEg0qIror6LhAdk20AuntBcl2U8hYw==`
(shasum `d1f609429ced61d4f5932ae8b5f5f411958dd05e`), the same in run 36's dry
run stage, run 37's stage and on npm, with an SLSA v1 provenance attestation.
It is the first version without a prerelease label and the first stage run
under `--tag latest` through the stage-only trusted publisher; `latest` moved
to `0.1.0` automatically with no manual `dist-tag` step. Old dist tags `beta`
(`0.1.0-beta.9`) and `alpha` (`0.1.0-alpha.4`) remain until Joey chooses to
remove them from his npm account. The packed catalog (`data/manifest.json` in
the npm tarball) has 90 items, equal to `CLI_CATALOG`.

The version is bumped from `0.1.0-beta.9` to `0.1.0` in the same places as
beta.9: the package, the lockfile, the `version` fallbacks in `run.mjs`, the
SARIF `version` default in `output.mjs`, the release, catalog and native emit
tests, and the version header of the native consumer fixtures (header only,
regenerated with `scripts/native-gate.mjs`, 69 iOS and 69 Android). The
stale-data check in `package-data` now asks for `0.1.1`. `--help` says
"Werewolf CLI" instead of "Werewolf CLI (beta)". The private workspace
packages keep `0.0.0`. The docs move in the same PR: `CLI_VERSION`, an
undated `RELEASES` entry (the newest entry may stay undated until the publish
record), the changelog note and Site updates rows in English and Vietnamese,
the beta wording on the Introduction and Installation pages, `README.md`,
`docs/cli.md`, `docs/mcp.md`, `docs/STATUS.md` and `docs/DECISIONS.md`.
`CLI_CATALOG` stays at 90 items (85 components, 69 native): no registry item
was added or removed after beta.9. The sitemap dates of the Carousel and
Table pages move to 2026-12-13, which `main` failed on after PR 603.

Changelog against `0.1.0-beta.9` (`git log 7a2049d..53abe55` on `main`, PR 590
to PR 603):

- Publish: a release is staged under `latest`, a prerelease under its own
  label, never a fixed `beta`.
- Navigation motion (PR 594, PR 597, PR 598, PR 600): Sidebar and Navbar
  slide one mark to the current link with `useIndicatorBox`, which Tabs and
  BottomNav now share (`lib/indicator.ts` in the `utils` item). A
  single-choice ToggleGroup slides its seat. The active icons of Sidebar and
  BottomNav cross-fade. The Navbar submenu in the phone Sheet collapses like
  Collapsible and its chevron turns. Sidebar keeps its open layout until it
  has narrowed to the rail. Tree branches grow and shrink, Stepper connectors
  fill in the direction of travel and the Breadcrumb underline fades. Under
  reduced motion, color and fade transitions stay.
- No hover on the current item (PR 602): the current Sidebar item and Navbar
  link skip the hover overlay, which flickered over the sliding mark.
- Component fixes (PR 603): a Carousel swipe follows the finger and eases to
  the slide, the round controls use the new `material-even-edge` utility, and
  the new `showStepButtons` prop (web) hides Previous and Next. SortableList
  keeps the dragged row under the pointer on web, iOS and Android. Right
  click, long press and Shift+F10 on a Table row open its ContextMenu. The two
  halves of a Stepper connector meet square, on web and native.
- Native (PR 591, PR 596, PR 601): the SwiftUI theme keeps its values in one
  shared storage and the Compose tokens are marked immutable, with the same
  values. The native Tabs mark fits its tab and slides between tabs. Android
  Tabs keep the height the list draws.
- Design skill (PR 591): tighter route triggers, cross-references and review
  tiers.
- Breaking: no command, option or exit code changes, and there are still
  eight MCP tools. An existing app gets the motion and the fixes by running
  `add <name>` again, and the `material-even-edge` utility by running `init`
  or `theme` again; native apps rerun `init --platform ios|android` and
  `add <name> --platform ios|android`.
- Not in the tarball: the beta.9 publish record (PR 590), the AXIS pin and
  baseline (PR 592, PR 593), the docs site sitemap, page fade and mega menu
  changes (PR 595, PR 599) and the native snapshot images.

Steps, each after Joey's yes:

1. Push `chore/release-0-1-0` and open a draft PR. Wait for CI, Pro guard,
   Native fixtures, Gitleaks and Consumers to go green. Joey merges. Done on
   2026-12-13 (PR 604, `e3a73ed`).
2. Actions, **Publish**, Run workflow on `main` with version `0.1.0` and
   `dry_run` checked. Wait for green, the `native` and `platforms` jobs
   included. The summary should say "Dry run: nothing was staged (tag
   latest)." Done on 2026-12-13 (run 36, `49125977504`).
3. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0.tgz --tag latest`. Done on
   2026-12-13 (run 37, `49128653216`).
4. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt). Done on 2026-12-13 (stage approved by Joey).
5. Check `npm view werewolf-ui dist-tags`: `latest` should point to `0.1.0`
   with no hand move. Run the clean public install check: a fresh app, then
   `npx werewolf-ui@0.1.0 --version`, init, add and the MCP tools (eight).
   Done on 2026-12-13: `latest` points to `0.1.0`.
6. Only if Joey wants it: `npm dist-tag rm werewolf-ui beta` (and `alpha`), so
   those tags stop pointing at old prereleases. The trusted publisher has no
   dist-tag access, so this runs from Joey's npm account with two-factor
   authentication.
7. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the 0.1.0 entry in `RELEASES`, make `date` required
   again, and mark the DECISIONS entry published. Done on 2026-12-13.

Werewolf Pro pins `werewolf-ui` and moves to `0.1.0` in its own PR after the
publish; its native shots hash includes the `werewolf-ui` version, so they
need recapturing on a Mac. `axis/` stays pinned to `0.1.0-beta.9`.

## Release 0.1.0-beta.9

`werewolf-ui@0.1.0-beta.9` is published on 2026-12-11 at 14:36:14 UTC from
`main` at `7a2049d` (PR 589), through Publish runs 34 (48790891668, dry run)
and 35 (48795929100) and an approved stage with `--tag beta` (stage id
recorded privately). Integrity
`sha512-7zrkecEk+m6MGRpJLj0F7jh4apAJHWVtygSVgDaEQyUGavi/cRhZ7bsd0OY06bS2XKfF+HBxlXVzjbWsxWpePA==`
(shasum `c9197cb58d2ffdab2ac7c6d62038ef3fd9bc1721`), the same in run 34's dry
run stage, run 35's stage and on npm. Dist tags `latest` and `beta` point to
it; the workflow stages only `beta`, so `latest` was moved by hand, and `alpha`
stays on `0.1.0-alpha.4`. The packed catalog (`data/manifest.json` in the npm
tarball) has 90 items, equal to `CLI_CATALOG`.

The release was prepared in PR 588 (`ff428cc`), the squash onto `main`. Publish
run 33 (48779504691, dry run on `ff428cc`) failed twice on iOS snapshots of
AlertDialog, then Dialog, taken while the overlay was still fading in. PR 589
(`7a2049d`) makes the in-window snapshots wait until the picture is still. It
changes only the iOS snapshot tests, which are not in the tarball. In run 35
every gate passed, and the stage step failed three times on
`TLOG_CREATE_ENTRY_ERROR` (HTTP 502 from the Sigstore transparency log that
npm provenance writes to) before the fourth attempt staged the tarball.

The version is bumped from `0.1.0-beta.8` to `0.1.0-beta.9` in the same places
as beta.8: the package, the lockfile, the `version` fallbacks in `run.mjs`, the
SARIF `version` default in `output.mjs` (new in PR 582), the release, catalog
and native emit tests, and the version header of the native consumer fixtures
(header only, regenerated with `scripts/native-gate.mjs`, 69 iOS and 69
Android). The stale-data check in `package-data` now asks for `0.1.0-beta.10`.
The private workspace packages keep `0.0.0`. The docs move in the same PR:
`CLI_VERSION`, an undated `RELEASES` entry (with `docs-pages.test.tsx` and the
changelog heading allowing the newest entry to stay undated until the publish
record), the changelog note and a Site updates row in English and Vietnamese,
`README.md`, `docs/cli.md`, `docs/mcp.md`, `docs/STATUS.md` and
`docs/DECISIONS.md`. `CLI_CATALOG` stays at 90 items (85 components, 69
native), equal to the packed `data/manifest.json`: no registry item was added
or removed after beta.8.

Changelog against `0.1.0-beta.8` (`git log 9805d44..264adf5` on `main`, PR 577
to PR 587):

- Agent bridge (PR 583 to PR 587): `operate_page` can press Buttons and reach
  most of a page. Button, Link, Breadcrumb links, the links of Sidebar,
  Navbar, BottomNav and Pagination, a Table column's sort button, a Token's
  remove button and List rows are found in the page. Toggle, ToggleGroup,
  Dialog, AlertDialog, Sheet, DropdownMenu, ContextMenu, Rating, Accordion,
  Command, NumberInput, Counter, TimePicker, Composer, Tokenizer, Collapsible,
  Tree and SortableList register. Stepper is read from the page and Toast is
  listed read-only. An invalid field carries its error text.
- Risk and app-drawn elements (PR 583, PR 587): an action that reaches `allow`
  carries a `risk`: `submit`, `reset` or `destructive` from the component, or
  `payment` and `approval` from the `data-agent-risk` attribute (any other
  value reads as `destructive`). `data-agent-control` lists an element the app
  draws itself as a `link` or a `button`.
- Hidden controls and loading (PR 584, PR 587): controls inside an open
  overlay's hidden background, `inert`, `hidden` or CSS `display: none` are
  left out. `operate_page` takes lists of numbers or strings and `{ from, to }`
  values, and waits up to 5 seconds for `aria-busy` to clear after the page
  loads and after each action; a page still busy carries `busy: true`.
- `npx werewolf-ui add agent-bridge` works; on beta.8 it failed with
  `Unknown component` because `add` took only `registry:ui` items (PR 584).
- CLI (PR 582): the new `hook` command and `init --hook` install a post-edit
  lint hook for Claude Code and Cursor. `lint` adds `--format sarif`,
  `--format github`, inline ignore comments with a required reason and
  `--report-unused-ignores`, with the warnings `WW_IGNORE_NO_REASON`,
  `WW_IGNORE_UNKNOWN_CODE` and `WW_IGNORE_UNUSED`. A fresh web `init` writes
  `"platforms": ["web"]` to `werewolf.json`.
- Design skill (PR 581, PR 582): references load on demand, the refinement
  passes `bolder`, `quieter` and `polish` are added, and the skill reads
  `platforms` before writing UI.
- MCP payloads (PR 581): `get_component` leaves out the packaged source files
  unless `includeSource: true`, `list_components` and `search` leave `spec` out
  of each item, and the page limit rises from 50 to 100.
- Breaking: no command, option or exit code is removed, and there are still
  eight MCP tools. An agent that read `files` from `get_component` now passes
  `includeSource: true`. An app whose `allow` returns true for every request
  now also lets an agent press every Button, submit and delete included. An
  existing app gets the bridge changes by running `add agent-bridge` and
  `add <name>` again.
- Not in the tarball: the beta.8 publish record and provenance note (PR 577,
  PR 578), the homepage agent bridge section, hero and comparison changes
  (PR 579), the sitemap refresh (PR 580), the AXIS staging, pilot-c and code
  review scripts (PR 581) and AXIS config D (PR 584).

Steps, each after Joey's yes:

1. Push `chore/release-beta-9` and open a draft PR. Wait for CI, Pro guard,
   Native fixtures, Gitleaks and Consumers to go green. Joey merges. Done:
   PR 588.
2. Actions, **Publish**, Run workflow on `main` with version `0.1.0-beta.9`
   (with the hyphen) and `dry_run` checked. Wait for green, the `native` and
   `platforms` jobs included. Done: run 34 (48790891668), after run 33
   (48779504691) failed on iOS snapshots and PR 589 fixed them.
3. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.9.tgz --tag beta`.
   Done: run 35 (48795929100), staged on the fourth attempt of the stage
   step after three Sigstore 502 errors, stage id recorded privately.
4. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
5. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.9`. Run the clean public install check: a fresh app, then
   `npx werewolf-ui@0.1.0-beta.9 --version`, init, add and the MCP tools
   (eight). Move `latest` by hand:
   `npm dist-tag add werewolf-ui@0.1.0-beta.9 latest`. Done on 2026-12-11:
   `latest` and `beta` both point to `0.1.0-beta.9`.
6. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the beta.9 entry in `RELEASES`, make `date` required
   again, and mark the DECISIONS entry published. Done on 2026-12-11.

## Release 0.1.0-beta.8

`werewolf-ui@0.1.0-beta.8` is published on 2026-12-10 at 11:39:56 UTC from
`main` at `9805d44` (PR 576), through Publish runs #30 (48523543140, dry run)
and #32 (48531669517) and an approved stage with `--tag beta` (stage id
recorded privately). Publish run #31 (48526560184) in between failed at the
gate, because the version was typed as `0.1.0 beta.8` with a space, and was
cancelled. Integrity
`sha512-sYpE0u/+FEE0rFJfIrIbAYvvImqcoR0vPENhlMrpl361Ql8Zud4/l9pU6Pqx1FMV45w1DLJRNBdhIXSIAft3tg==`
(shasum `8ef17fd4c7dd04878f9fb6f209b0d67f302686d2`), the same in run #32's
gate, its independent pack and on npm. Dist tags `latest` and `beta` point to
it; the workflow stages only `beta`, so `latest` was moved by hand, and `alpha`
stays on `0.1.0-alpha.4`. The packed catalog (`data/manifest.json` in the npm
tarball) has 90 items, equal to `CLI_CATALOG`, and `data/native` carries the 69
generated components for iOS and Android.

The release was prepared in PR 574 (`56183f6`), the squash onto `main`. Three
later commits landed before the publish: PR 573 (`730b6f6`, README reformat
and CI moved to GitHub Actions), PR 575 (`acabf17`, native font-scale,
`WerewolfStrings` and focus fixes) and PR 576 (`9805d44`, sitemap lastmod).
The published tarball includes the PR 575 native changes:
`data/native/ios/WerewolfStrings.swift` and
`data/native/android/WerewolfStrings.kt` are in it and match `9805d44`. The
`RELEASES` entry went out undated at merge; the publish record adds 2026-12-10
(UTC) and `date` is required on every entry again.

The version is bumped from `0.1.0-beta.7` to `0.1.0-beta.8` in the same places
as beta.7: the package, the lockfile, the `version` fallback in `run.mjs`, the
release, catalog and native emit tests, and the version header of the native
consumer fixtures (header only, regenerated with `scripts/native-gate.mjs`, 69
iOS and 69 Android). The packed README no longer names a tarball, so it does not
change. The stale-data check in `package-data` now asks for `0.1.0-beta.9`. The
private workspace packages keep `0.0.0`. The docs move in the same PR:
`CLI_VERSION`, an undated `RELEASES` entry (with `docs-pages.test.tsx` and the
changelog heading allowing the newest entry to stay undated until the publish
record), the changelog note and Site updates rows in English and Vietnamese,
`README.md`, `docs/cli.md`, `docs/mcp.md`, `docs/STATUS.md` and
`docs/DECISIONS.md`. `CLI_CATALOG` stays at 90 items (85 components, 69 native):
no registry item was added or removed after beta.7.

Changelog against `0.1.0-beta.7` (`git log 295b786..489ada95` on `main`, PR 538
to PR 572):

- Neutral light theme (PR 554, PR 568): the default light theme drops the warm
  ceramic cast and uses neutral grays (light page `#f8f8f8`, surface and raised
  `#ffffff`, sunken `#f0f0f0`, crisper neutral borders); dark is unchanged. The
  generated SwiftUI and Compose light token fixtures were stale after #554 and
  are regenerated in PR 568 (46 color values per platform).
- Components (PR 539, PR 543, PR 557): segmented `Tabs` use a
  `bg-background-sunken` track with a visible `border-border` instead of the
  translucent track, on web, in the spec and in the generated SwiftUI and
  Compose; the Navbar brand gets the standard `size-target-min` touch target;
  `useScrollLock` in `behaviors` sets `overflow: hidden` on `<html>` only, so
  sticky headers stay pinned while a modal layer is open.
- Lint and render check (PR 540, PR 539): `lint` adds three v2 warnings,
  `WW_SURFACE`, `WW_SHADOW_BORDER` and `WW_GLASS`, and allows `spacing-*` and
  `border-width` inside `border-radius` `calc()`/`max()`; the bundled design
  skill marks rules 9, 21 and 24 as checked by these lint codes. `check` and
  `check_page` re-read the page height on each scroll step (60,000px cap) and
  scroll to the bottom once, so `content-visibility: auto` sections are checked.
- npm package page (PR 548, PR 552): `homepage` is `https://www.werewolf-ui.dev`,
  new `keywords`, a search-friendly `description`, and the packed README is
  rewritten as a short public page with links to the docs.
- Breaking: no CLI command, option, exit code or MCP tool changes (still eight
  MCP tools). An existing app gets the neutral light theme by running `init` or
  `theme` again, and the component fixes by running `add <name>` again; native
  apps rerun `init --platform ios|android` and `add <name> --platform
  ios|android`.
- Not in the tarball: the beta.7 publish record (PR 538), docs page fixes and
  the Werewolf Dot display face (PR 539, PR 541), the AXIS benchmark kit
  (PR 542, PR 558 to PR 564, PR 570), the Agent Experience homepage and README
  copy (PR 543), the Cloudflare Workers hosting of the docs site (PR 544 to
  PR 546, PR 553, PR 555, PR 556), docs SEO (JSON-LD, Open Graph images,
  sitemap, favicon: PR 547, PR 549 to PR 552), `/llms-full.txt`, the `Link`
  header and Markdown negotiation (PR 565, PR 567, PR 566), the native fixtures
  drift check in CI (PR 568), the impeccable plan (PR 569), and the public-prep
  docs cleanup and gitleaks check (PR 571, PR 572).

The native compile gate needs Xcode and an Android SDK; it runs in the
**Native** workflow and in Publish's `native` job.

1. Merge this PR. Actions, **Publish**, Run workflow on `main` with version
   `0.1.0-beta.8` and `dry_run` checked. Wait for green, the `native` and
   `platforms` jobs included. Done: run #30 (48523543140).
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.8.tgz --tag beta`.
   Done: run #32 (48531669517), stage id recorded privately. Run #31
   (48526560184) failed at the gate on a mistyped version and was cancelled.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.8`. Run the clean public install check: a fresh app, then
   `npx werewolf-ui@0.1.0-beta.8 --version`, init, add and the MCP tools
   (eight). The workflow stages only `beta`, so move `latest` by hand:
   `npm dist-tag add werewolf-ui@0.1.0-beta.8 latest`. Done on 2026-12-10:
   `latest` and `beta` both point to `0.1.0-beta.8`.
5. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the beta.8 entry in `RELEASES`, make `date` required
   again, and mark the DECISIONS entry published. Done on 2026-12-10.

## Release 0.1.0-beta.7

`werewolf-ui@0.1.0-beta.7` is published on 2026-12-05 at 13:02:36 UTC from
`main` at `295b786` (PR 537), through Publish runs #28 (47506413202, dry run)
and #29 (47509667402) and an approved stage with `--tag beta` (stage id recorded privately). Integrity
`sha512-YN0akV6gXq1sv0nMfVkNP0rSRH/N4Hx8+xMgtxQKZgssLHjfhec2+T4mNZkXH979q37FEseNrENlwdyGxfp7Hw==`
(shasum `2e03f729a9e40d7a4fcd4546223b30af90644be9`), the same in the run's
gate, its independent pack and on npm. Dist tags `latest` and `beta` point to
it; the workflow stages only `beta`, so `latest` was moved by hand, and `alpha`
stays on `0.1.0-alpha.4`. The packed catalog (`data/manifest.json` in the npm
tarball) has 90 items, equal to `CLI_CATALOG`, and `data/native` carries the 69
generated components for iOS and Android; no component gained native status
since beta.6.

The release was prepared in PR 537 (`295b786`), the squash onto `main`. No
later commit landed before the publish. The `RELEASES` entry went out undated
at merge; the publish record adds 2026-12-05 (UTC) and `date` is required on
every entry again.

The version is bumped from `0.1.0-beta.6` to `0.1.0-beta.7` in the same places
as beta.6: the package, the lockfile, the `version` fallback in `run.mjs`, the
packed README tarball name, the release, catalog and native emit tests, and the
native consumer fixtures (regenerated with `scripts/native-gate.mjs`, 69 iOS
and 69 Android). The stale-data check in `package-data` now asks for
`0.1.0-beta.8`. The private workspace packages keep `0.0.0`. The docs move in
the same PR: `CLI_VERSION`, an undated `RELEASES` entry, the changelog note and
Site updates rows in English and Vietnamese, `README.md`, `docs/cli.md`,
`docs/mcp.md`, `docs/STATUS.md`, `docs/DECISIONS.md` and the CLI README.
`CLI_CATALOG` stays at 90 items (85 components, 69 native): no registry item
was added or removed after beta.6.

Changelog against `0.1.0-beta.6` (`git log 3e7e102..295b786` on `main`, PR 517
to PR 537):

- v2 tactile design language and liquid glass optics (PR 532, PR 533, PR 534,
  PR 536): Obsidian Dark and Matte Ceramic Stone Light surfaces, proportional
  concentric radii (`radius-shell`; `default` 6/14/14/20/28/36, `round`/`pill`
  6/18/24/24/32/44), new public tokens (`color-background-track`,
  `color-background-knob`, `color-background-well`, `color-background-seat-top`,
  `color-background-seat-bottom`, `color-background-material-chrome`,
  `color-accent-hot`, `color-accent-deep`, `radius-shell`, `shadow-panel`,
  `shadow-seat`, `shadow-glow-accent`, `display-*`, `font-weight-light`,
  `letter-spacing-*`, `duration-tactile`, `duration-seat`, `ease-tactile`,
  `ease-seat`, `blur-material-chrome`, `saturate-material-chrome`) and Tailwind
  utilities (`surface-panel`, `surface-seat`, `surface-well`,
  `surface-heat-track`, `glow-accent`, `material-chrome`, `caret-accent-hot`,
  `mask-scroll-y`, `text-display`, `tracking-*`).
- Components and specs (PR 520, PR 521, PR 525, PR 532, PR 533, PR 536):
  `Button` adds `variant="glass"` (web, iOS and Android), `BottomNav` defaults
  to `material-chrome` and gains `material="thin"` for photos and video, every
  material falls back to solid under `prefers-contrast: more`, `Progress`,
  `Slider`, `Switch` and segmented `Tabs` share the recessed channel with
  `surface-heat-track`, `Checkbox` uses a 24px frame with a 20px box to line up
  with `RadioGroup`, `cn` resolves `surface-*`, `material-*` and `glow-accent`
  conflicts, Chart light orange moves to OKLCH L 0.58 with pure greedy order,
  `PhoneInput` portals its country dropdown to avoid mobile clipping and scroll
  shift, `CopyButton` draws its check mark stroke with `icon-check-draw`,
  `Sheet` keeps fixed chrome over a scrollable body, hover overlays guard on
  fine pointers, and web `List` adds swipe actions.
- Native (PR 523, PR 525, PR 532, PR 533, PR 536): `werewolfGlass` uses system
  Liquid Glass (`glassEffect(.regular, in: shape)`) on iOS 26 while keeping
  `.ultraThinMaterial` on iOS 16 to 25 and solid under Reduce Transparency;
  native `Input` adds submit and autofill props; all 69 generated SwiftUI and
  Compose components and handwritten native runtimes sync to v2.
- Design skill, lint and render check (PR 526, PR 532, PR 533, PR 534): the
  bundled skill adds Generic as the sixth named failure with the swap test and
  teaches the v2 surface, well, rail, shell and tracking rules; lint accepts
  `letter-spacing-*`, `display-*` and `color-accent*` in `background-image`;
  `check` and `check_page` detect `near-tangent` alignment on borderless
  sculpted panels (`surface-panel`) as well as bordered boxes.
- Breaking: no CLI command, option, exit code or MCP tool changes (still eight
  MCP tools, seven read-only plus `operate_page`). Rerunning `init` or `theme`
  updates an existing app's surfaces and radii to the v2 palette and presets;
  native apps get the v2 tokens, runtimes and components by running
  `init --platform ios|android` and `add <name> --platform ios|android` again.
- Not in the tarball: the beta.6 publish record (PR 517), docs previews and
  maker copy (PR 518, PR 519), the References addition (PR 522), homepage
  animation pausing (PR 524), DECISIONS merge sync (PR 527), Next.js 16.5.0
  upgrade (PR 528), legal Wave 2 and `/pro/license` (PR 529), top promo bar
  (PR 530), and the opt-in cookie notice (PR 531).

The native compile gate needs Xcode and an Android SDK; it runs in the
**Native** workflow and in Publish's `native` job.

1. Merge this PR. Actions, **Publish**, Run workflow on `main` with version
   `0.1.0-beta.7` and `dry_run` checked. Wait for green, the `native` and
   `platforms` jobs included. Done: run #28 (47506413202).
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.7.tgz --tag beta`.
   Done: run #29 (47509667402), stage id recorded privately.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.7`. Run the clean public install check: a fresh app, then
   `npx werewolf-ui@0.1.0-beta.7 --version`, init, add and the MCP tools
   (eight). The workflow stages only `beta`, so move `latest` by hand:
   `npm dist-tag add werewolf-ui@0.1.0-beta.7 latest`. Done on 2026-12-05:
   `latest` and `beta` both point to `0.1.0-beta.7`.
5. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the beta.7 entry in `RELEASES`, make `date` required
   again, and mark the DECISIONS entry published. Done on 2026-12-05.

## Release 0.1.0-beta.6

`werewolf-ui@0.1.0-beta.6` is published on 2026-12-01 at 07:15:44 UTC from
`main` at `3e7e102` (PR 516), through Publish runs #26 (46590588906, dry run)
and #27 (46593615843) and an approved stage with `--tag beta` (stage id recorded privately). Integrity
`sha512-+PXfAJQKTSTaIVZ2E7PZC0b39m5Afq/q3rKFU4Alh7kSHx12JWhd5BXSosyb3PSLnbcHkK085LUTVhuj0n/Z7w==`
(shasum `b91489939d40283528d2e8b642ea6c86fee60cdc`), the same in the run's
pack and on npm. Dist tags `latest` and `beta` point to it; the workflow
stages only `beta`, so `latest` was moved by hand, and `alpha` stays on
`0.1.0-alpha.4`. The packed catalog (`data/manifest.json` in the npm tarball)
has 90 items, equal to `CLI_CATALOG`; no component gained native status since
beta.5.

The release was prepared in PR 516 (`3e7e102`), the squash onto `main`. No
later commit landed before the publish. The `RELEASES` entry went out undated
at merge; the publish record adds 2026-12-01 (UTC) and `date` is required on
every entry again.

The version is bumped from `0.1.0-beta.5` to `0.1.0-beta.6` in the same places
as beta.5: the package, the lockfile, the `version` fallback in `run.mjs`, the
packed README tarball name, the release, catalog and native emit tests, and the
version header of the native consumer fixtures (header only, 69 iOS and 69
Android). The stale-data check in `package-data` now asks for `0.1.0-beta.7`.
The private workspace packages keep `0.0.0`. The docs move in the same PR:
`CLI_VERSION`, `CLI_CATALOG` (adds `citation`, `collapsible`, `copy-button`,
`phone-input` and `tool-call`, 90 items), an undated `RELEASES` entry, the
changelog note and Site updates rows in English and Vietnamese, `README.md`,
`docs/cli.md`, `docs/mcp.md` and the CLI README.

`operate_page` ships in this version (Joey asked on 2026-12-01). Select,
Slider, Combobox and DatePicker register with the agent bridge since PR 512,
the condition of the 2026-11-25 decision. The `UNRELEASED_TOOLS` set and the
`unreleased` option of `createServer` are removed, so the published server
offers eight tools: seven read-only and `operate_page`, the first that is not.
The packed-CLI and stdio tests list all eight and check that `operate_page`
refuses a remote URL with `WW_URL`. The 2026-11-25 decision also asked for a
**Consumers** pass: `npm run test:consumers` passed locally on 2026-12-01 (3 of
3 cases) after the consumer MCP check learned the eighth tool. The Publish dry
run repeats it on the CI matrix.

Changelog against `0.1.0-beta.5` (`git log 7483b4e..3e7e102` on `main`, PR 511
to PR 516):

- New registry items (PR 512): Collapsible, CopyButton, PhoneInput, ToolCall
  and Citation. Select, Slider, Combobox and DatePicker register with
  `agent-bridge`.
- Chart defaults `table` to hidden for every type; `table="toggle"` keeps the
  in-place View data button (PR 513).
- BottomNav hover recolors the label and icon of an unselected item, with no
  overlay, on a fine pointer only. The generated SwiftUI and Compose BottomNav
  follow the spec, and the spec schema gains the selected and hover state and
  `stateVariants` (PR 514).
- A screen recipe can name a `phone` view that replaces the interface below
  `md` (PR 515).
- MCP `operate_page` is served: it reads the agent bridge snapshot of a page on
  this computer and runs up to 20 actions through the components' own change
  handlers, only the ones the app's `allow` permits.
- Breaking: no command, option or exit code changes. An MCP client that
  assumed every tool is read-only now sees one tool with `readOnlyHint: false`.
  Native apps set up with beta.5 get the BottomNav change by running
  `add BottomNav --platform ios` or `--platform android` again.
- Not in the tarball: the beta.5 publish record (PR 511).

The native compile gate needs Xcode and an Android SDK; it runs in the
**Native** workflow and in Publish's `native` job.

1. Merge this PR. Actions, **Publish**, Run workflow on `main` with version
   `0.1.0-beta.6` and `dry_run` checked. Wait for green, the `native` and
   `platforms` jobs included. Done: run #26 (46590588906).
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.6.tgz --tag beta`.
   Done: run #27 (46593615843), stage id recorded privately.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.6`. Run the clean public install check: a fresh app, then
   `npx werewolf-ui@0.1.0-beta.6 --version`, init, add and the MCP tools
   (eight). The workflow stages only `beta`, so move `latest` by hand:
   `npm dist-tag add werewolf-ui@0.1.0-beta.6 latest`. Done on 2026-12-01:
   `latest` and `beta` both point to `0.1.0-beta.6`.
5. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the beta.6 entry in `RELEASES`, make `date` required
   again, and mark the DECISIONS entry published. Done on 2026-12-01.

## Release 0.1.0-beta.5

`werewolf-ui@0.1.0-beta.5` is published on 2026-11-29 at 09:24:02 UTC from
`main` at `7483b4e` (PR 510), through Publish runs #24 (46241373231, dry run)
and #25 (46244410171) and an approved stage with `--tag beta` (stage id recorded privately). Integrity
`sha512-NIsoHgXWl4Hp+OTG6b3G82ueDbEWhbdeGx2RKZNuxu+zH5+lH0M5WcKf4UBoDY8+Ve4S5ellw22CPJws1hBLNw==`
(shasum `90b480c82a3be070ccf14bc91970d201dc5a145d`), the same in the run's
gate, its independent pack and on npm. Dist tags `latest` and `beta` point to
it; the workflow stages only `beta`, so `latest` was moved by hand, and
`alpha` stays on `0.1.0-alpha.4`. The packed catalog has 85 items, equal to
`CLI_CATALOG`, and `data/native` carries the 69 generated components for iOS
and Android.

The release was prepared in PR 510 (`7483b4e`), the squash onto `main`. No
later commit landed before the publish. The `RELEASES` entry went out undated
at merge; the publish record adds 2026-11-29 (UTC) and `date` is required on
every entry again.

The version is bumped from `0.1.0-beta.4` to `0.1.0-beta.5` in the same places
as beta.4: the package, the lockfile, the `version` fallback in `run.mjs`, the
packed README tarball name, the release, catalog and native emit tests, and the
version header of the native consumer fixtures (regenerated with
`scripts/native-gate.mjs`, header only, 69 iOS and 69 Android). The stale-data
check in `package-data` now asks for `0.1.0-beta.6`. The private workspace
packages keep `0.0.0`. The docs move in the same PR: `CLI_VERSION`,
`RELEASES`, the changelog note and a Site updates row in English and
Vietnamese, the AI agents page, `README.md`, `docs/cli.md`, `docs/mcp.md` and
the CLI README. `CLI_CATALOG` does not change: no registry item was added or
removed after beta.4.

`operate_page` stays out of this version. The 2026-11-25 decision holds it
until Select, Slider, Combobox and DatePicker register with the agent bridge
and **Consumers** passes; none of the four registers yet, so
`UNRELEASED_TOOLS` keeps it and the published server still offers seven
read-only tools.

Changelog against `0.1.0-beta.4` (`git log 271bdc5..7483b4e` on `main`, PR
504 to PR 510):

- MCP security fix (PR 508): `list_components`, `search` and `get_component`
  use a `werewolf.json` registry entry, and the environment variables its
  headers name, only when the registry's base is on the free site's `related`
  list. Other `werewolf.json` registries get no request, so a cloned app can
  no longer receive a variable such as `GITHUB_TOKEN` when an agent lists
  components. `login` keys and the Pro CI flow keep working; `add` is
  unchanged.
- Android: `init --platform android` rewrites fully qualified
  `dev.werewolfui` names in runtime files (`WerewolfPlot.kt`,
  `WerewolfChatRuntime.kt`), which failed to compile in beta.4 in any app with
  its own package (PR 505). `Modifier.werewolfShadow` draws each outer layer
  around the component's shape with Compose `dropShadow` instead of filling a
  grey rect, and the generator applies it before the background and padding
  (PR 506). Apps set up with beta.4 get both by running `init` and `add` with
  `--platform android` again.
- Tokens: the bundled `style-dictionary` moves from 5.6.0 to 5.8.0 (PR 509).
  Only the `rgba()` alpha in the web CSS changes, to the shortest decimal with
  the same 8-bit value; JSON, SwiftUI and Compose output are byte-identical.
- Breaking: no command, option or exit code changes. An app that relied on MCP
  reading a third-party registry from `werewolf.json` alone now needs
  `npx werewolf-ui login` for that registry.
- Not in the tarball: one swiftc run for every Swift spec example (PR 507), the
  dev dependency audit bumps, the removed `.pyc` and the `AgentBridge`
  `expose` docs (PR 508), and the beta.4 publish record (PR 504).

Local results on 2026-11-29 are in the pull request body. The native compile
gate needs Xcode and an Android SDK; it runs in the **Native** workflow and in
Publish's `native` job.

1. Merge this PR. Actions, **Publish**, Run workflow on `main` with version
   `0.1.0-beta.5` and `dry_run` checked. Wait for green, the `native` and
   `platforms` jobs included. Done: run #24 (46241373231).
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.5.tgz --tag beta`.
   Done: run #25 (46244410171), stage id recorded privately.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.5`. Run the clean public install check: a fresh app, then
   `npx werewolf-ui@0.1.0-beta.5 --version`, init, add and the MCP tools
   (seven). The workflow stages only `beta`, so move `latest` by hand:
   `npm dist-tag add werewolf-ui@0.1.0-beta.5 latest`. Done on 2026-11-29:
   `latest` and `beta` both point to `0.1.0-beta.5`.
5. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the beta.5 entry in `RELEASES`, make `date` required
   again, and mark the DECISIONS entry published. Done on 2026-11-29.

## Release 0.1.0-beta.4

`werewolf-ui@0.1.0-beta.4` is published on 2026-11-27 at 06:03:17 UTC from
`main` at `271bdc5` (PR 503), through Publish runs #22 (45940364458, dry run)
and #23 (45945730269) and an approved stage with `--tag beta` (stage id recorded privately). Integrity
`sha512-/aWjZZxnXULC8p/381vSgeGr5V9uDPQCQ1IX6GATmpkBWA8JJ/ucHwOZsq1ba4eJD8h6PnukKSMeKjLexkiz4Q==`
(shasum `81e39cf0a66bb3a9931b3da3dca94a50393e2783`), the same in the run's
gate, its independent pack and on npm. Dist tags `latest` and `beta` point to
it; the workflow stages only `beta`, so `latest` was moved by hand, and
`alpha` stays on `0.1.0-alpha.4`. The packed catalog has 85 items, equal to
`CLI_CATALOG`, and `data/native` carries the 69 generated components for iOS
and Android.

The release was prepared in PR 503 (`271bdc5`), the squash onto `main`. No
later commit landed before the publish. The `RELEASES` entry went out undated
at merge; the publish record adds 2026-11-27 (UTC) and `date` is required on
every entry again.

The version is bumped from `0.1.0-beta.3` to `0.1.0-beta.4` in the same places
as beta.3: the package, the lockfile, the `version` fallback in `run.mjs`, the
packed README tarball name, the release, catalog and native emit tests, and the
version header of the native consumer fixtures (regenerated with
`scripts/native-gate.mjs`, header only, 69 iOS and 69 Android). The stale-data
check in `package-data` now asks for `0.1.0-beta.5`. The private workspace
packages keep `0.0.0`. The docs move in the same PR: `CLI_VERSION`,
`CLI_CATALOG` (adds `agent-bridge`, `toolbar`, `tree`), `RELEASES`, the
changelog note and Site updates rows in English and Vietnamese, the AI agents
page, `README.md`, `docs/cli.md`, `docs/mcp.md` and the CLI README.

`operate_page` stays out of this version (DECISIONS, 2026-11-25): the same PR
adds `UNRELEASED_TOOLS` to `packages/mcp/src/server.mjs`, so the published
server offers seven read-only tools and answers a call to `operate_page` as an
unknown tool. The handler, its schema and `page-bridge.mjs` stay in the bundle;
the beta that ships the tool empties the set and moves the tests back to eight.

Changelog against `0.1.0-beta.3` (`git log 04581bd..271bdc5` on `main`, PR
446 to PR 503):

- Native: 69 generated SwiftUI and Compose components, 36 more than beta.3
  (all native status stable): Accordion, AttachmentPreview, AvatarStack,
  Breadcrumb, Calendar, Carousel, Chart, Checklist, CodeBlock, ColorPicker,
  Combobox, Composer, ContextMenu, ConversationList, DataTrend, DatePicker,
  DropdownMenu, EmojiPicker, GroupAvatar, Image, MessageActions, MessageBubble,
  MessageList, NumberInput, OtpInput, Pagination, Popover, Rating, Slider,
  SortableList, Stepper, Table, Timeline, TimePicker, Tokenizer and Tooltip
  (PR 449 to PR 501). Native vocabulary for overlays, pickers and chat (PR 467,
  PR 477, PR 490). Fixes: Slider text in the
  POSIX locale and its maximum, outer shadows on SwiftUI (PR 476, PR 483,
  PR 484).
- Native radius preset at run time on `WerewolfRoot` and `WerewolfTheme`
  (PR 470).
- Tokens: `corner-smoothing`, the iOS continuous corner on every platform
  (PR 461). Radius presets reshuffled (PR 463): `default` 6/12/16/20px with
  smoothing, `round` 6/24/20/28px with smoothing, `pill` the same radii with
  circular corners; the old 4/8/12/16px `default` is gone
  (`--radius-base 8px` restores it). Chart tokens
  `color-background-chart-strong-1..8`, `color-chart-band-1..4`,
  `color-text-on-chart-1..8` and the `hatch` utility (PR 497).
- CLI: `init` in an empty or non-web directory (PR 459).
- MCP: a remote registry index is read only with that registry's key, and a
  registry without a key adds nothing (PR 458). `operate_page` is not served.
- Catalog: Toolbar, Tree and `agent-bridge` (PR 491), so 85 items and 80
  components. Web changes: circle icon Button, dot-only Badge, BottomNav dot
  (PR 469), flat Slider and Progress rails (PR 475), Image aspect ratios and
  ColorPicker hue knob (PR 486), shared behaviors, RichTextEditor on Toolbar,
  DropdownMenu without its menu primitive, modal DropdownMenu hides the page and
  locks scroll, virtual Command (PR 491, PR 492), new Chart look (PR 497).
- Agent bridge: free core, MIT. Input, Textarea, Switch, Checkbox, RadioGroup
  and Tabs register; Select, Slider, Combobox and DatePicker come later.
- Breaking: no command, option or exit code changes. The reshuffled radius
  presets change the corners of an existing app after `init` or `theme`.
- Site only, not in the tarball: the `@radix-ui/react-*` replacement plan
  (PR 493), records (PR 446 to PR 448, PR 452, PR 453, PR 455) and the
  analytics bump (PR 502).

Local results on 2026-11-27 are in the pull request body. The native compile
gate needs Xcode and an Android SDK; it runs in the **Native** workflow and in
Publish's `native` job.

1. Merge this PR. Actions, **Publish**, Run workflow on `main` with version
   `0.1.0-beta.4` and `dry_run` checked. Wait for green, the `native` and
   `platforms` jobs included. Done: run #22 (45940364458).
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.4.tgz --tag beta`.
   Done: run #23 (45945730269), stage id recorded privately.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.4`. Run the clean public install check: a fresh app, then
   `npx werewolf-ui@0.1.0-beta.4 --version`, init, add and the MCP tools
   (seven). The workflow stages only `beta`, so move `latest` by hand:
   `npm dist-tag add werewolf-ui@0.1.0-beta.4 latest`. Done on 2026-11-27:
   `latest` and `beta` both point to `0.1.0-beta.4`.
5. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the beta.4 entry in `RELEASES`, make `date` required
   again, and mark the DECISIONS entry published. Done on 2026-11-27.

## Release 0.1.0-beta.3

`werewolf-ui@0.1.0-beta.3` is published on 2026-11-19 at 07:23:14 UTC from
`main` at `04581bd` (PR 445), through Publish runs #20 (44472695872, dry run)
and #21 (44475089974) and an approved stage with `--tag beta` (stage id recorded privately). Integrity
`sha512-ZUG6svoju6GsGNI2EtRWiZSK8eGf+rgJT28F4W5yxNo0VbFNMKJEMgtryMiQl+uiNgGaqYc0gkiZiH3a7qCKSw==`
(shasum `d60a6be153449a4b00629715bd8ad246052d7d65`), the same in the run's
gate, its independent pack and on npm. Dist tags `latest` and `beta` point to
it; the workflow stages only `beta`, so `latest` was moved by hand, and
`alpha` stays on `0.1.0-alpha.4`. The packed catalog has 82 items, equal to
`CLI_CATALOG`, and `data/native` carries the 33 generated components for iOS
and Android.

The release was prepared in PR 442 (`35ae5f4`). Runs #17 to #19 on `35ae5f4`,
`57cb2b6` and `777e8ba` ended cancelled after their native compile jobs and
consumer jobs failed; PR 443, PR 444 and PR 445 fixed the generated Swift,
Kotlin and fixture galleries. The published commit `04581bd` is the merge of
PR 445, so beta.3 includes PR 442 to PR 445. The `RELEASES` entry went out undated at merge; the publish record
adds 2026-11-19 (UTC) and `date` is required on every entry again.

The version is bumped from `0.1.0-beta.2` to `0.1.0-beta.3` in the same places
as beta.2: the package, the lockfile, the `version` fallback in `run.mjs`, the
packed README tarball name, the release, catalog and native emit tests, and the
version header of the native consumer fixtures (regenerated with
`scripts/native-gate.mjs`). The stale-data check in `package-data` now asks for
`0.1.0-beta.4`. The private workspace packages keep `0.0.0`. The docs move in
the same PR: `CLI_VERSION`, `CLI_CATALOG`, `RELEASES`, the changelog note and
Site updates rows in English and Vietnamese, `README.md`, `docs/cli.md`,
`docs/mcp.md` and the CLI README.

Changelog against `0.1.0-beta.2` (`git log 9c880af..04581bd` on `main`, PR
383 to PR 445):

- Native wave N1: 33 generated SwiftUI and Compose components, 20 more than
  beta.2 (all native status stable): AlertDialog, Avatar, BottomNav,
  ButtonGroup, Checkbox, Counter, Dialog, Field, Link, List with ListItem,
  Metadata, Progress, RadioGroup, Select, Sheet, Tabs, Textarea, Toast, Toggle
  and ToggleGroup (PR 383 to PR 441). Install with `npx werewolf-ui init
  --platform ios|android` and `npx werewolf-ui add <component> --platform
  ios|android`; a native component's own dependencies install with it.
- `add --platform` installs remote registry items that ship files for the
  platform, with the Android package rewritten (PR 414). An item without files
  for it returns `WW_NATIVE_UNSUPPORTED`. The MCP tools take the platform
  filter for remote items.
- Native runtime: the layer and `present` behavior behind Sheet, Dialog,
  AlertDialog and Toast (PR 418), list, meter and toaster helpers.
- Deferred on native: Android glass on BottomNav (solid fill for now, PR 422),
  side Sheets (bottom edge only), and the lists in each spec's `native.deferred`
  block (for example Dialog `size`, Toast `position`, Select popover options,
  Tabs `pending`, Checkbox `indeterminate`).
- MCP: `search` matches any word and ranks components first (PR 434).
- Lint: `WW_TRANSITION` and `WW_Z_INDEX` (PR 397).
- Tokens: `color-overlay-scrim-sheet`, `color-overlay-highlight-on-raised`,
  `color-overlay-shade-on-raised`, `shadow-inset`, `duration-spring` and
  `ease-spring`. Under the `pill` preset `radius-element` is 24px, not 9999px
  (PR 439): the one visible change for a project on that preset.
- Catalog: List (PR 415) and the shared `behaviors` item (PR 389), so 82 items
  and 78 components. Web changes: bottom Sheet follows the iOS system sheet
  (PR 430, PR 432), tactile Slider, Switch and Tabs (PR 407), quieter Label
  (PR 424), raised bevel paused (PR 411).
- Screen recipe schema: `mobile` shell and `platforms` (PR 440).
- Native compile fixes found by the Publish dry run, merged before the publish
  commit: the Dialog, BottomNav, List and Sheet galleries in the consumer
  fixtures, the `drawLayer` import in the Android backdrop blur, the Kotlin
  output of Counter, RadioGroup, Sheet, Tabs and ToggleGroup, and a signature
  check that needs no toolchain (PR 443 to PR 445).
- Breaking: no command, option or exit code changes. The `pill` radius and
  Label color changes alter the look of existing apps after `init` or `theme`.
- Site only, not in the tarball: header, search and homepage work, the
  References page (PR 391, PR 393) and the Next.js security upgrade (PR 431).

Local results on 2026-11-19 are in the pull request body. The native compile
gate needs Xcode and an Android SDK, so it ran only where the Publish workflow
runs it (macOS and Ubuntu).

1. Merge this PR. Actions, **Publish**, Run workflow on `main` with version
   `0.1.0-beta.3` and `dry_run` checked. Wait for green, the `native` job
   included. Done: run #20 (44472695872), after the fixes in PR 443 to PR 445.
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.3.tgz --tag beta`.
   Done: run #21 (44475089974), stage id recorded privately.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.3`. Run the clean public install check: a fresh app, then
   `npx werewolf-ui@0.1.0-beta.3 --version`, init, add and the MCP tools.
   Moving `latest` is Joey's call afterwards:
   `npm dist-tag add werewolf-ui@0.1.0-beta.3 latest`. Done on 2026-11-19:
   `latest` and `beta` both point to `0.1.0-beta.3`.
5. Record the publish here (time, commit, runs, integrity, tags), add the npm
   publish date (UTC) to the beta.3 entry in `RELEASES`, and mark the DECISIONS
   entry published. Done on 2026-11-19.

## Release 0.1.0-beta.2

`werewolf-ui@0.1.0-beta.2` is published on 2026-11-13 at 09:18:18 UTC from
`main` at `9c880af` (PR 382), through Publish runs #15 (43394852142, dry run)
and #16 (43396798952) and an approved stage with `--tag beta` (stage id recorded privately). Integrity
`sha512-a1JaYyWYuJVLRLg5x97/uOH+gDKk3NFEOSjVOA32/ogW873ecraxJFw3WxpfZ6ybfWGbViSeCrc2483djzaYuQ==`
(shasum `f6e448b34384ff3c907e428a69b0feaac85f281a`). Dist tags `latest` and
`beta` point to it; `latest` was moved by hand and `alpha` stays on
`0.1.0-alpha.4`. The packed catalog has 80 items, equal to `CLI_CATALOG`, and
`data/native` carries the 13 generated components for iOS and Android.

Joey confirmed the version on 2026-11-13. The version is bumped from
`0.1.0-beta.1` to `0.1.0-beta.2` in the same places as beta.1: the package,
the lockfile, the `version` fallback in `run.mjs`, the packed README tarball
name, the release, catalog and native emit tests, and the version header of
the native consumer fixtures (regenerated with `scripts/native-gate.mjs`).
`@werewolf-ui/core`, `@werewolf-ui/mcp` and `@werewolf-ui/tokens` are private
workspace packages bundled into the CLI, so they keep `0.0.0`. The Publish
workflow still stages with dist tag `beta`, and since PR 361 it also waits
for the native compile gate (`native` job, iOS on macOS and Android on
Ubuntu) before `stage`.

As with beta.1, the docs move in the same PR as the bump: `CLI_VERSION`,
`RELEASES`, the changelog note and Site updates rows in English and
Vietnamese, `README.md`, `docs/mcp.md`, `docs/cli.md` and the "next npm
release" notes on the AI agents page. The publish date was not decided at
merge, so the beta.2 entry in `RELEASES` went out undated; the publish
record adds 2026-11-13 (UTC) and `date` is required on every entry again.

Changelog against `0.1.0-beta.1` (`git log 698b167..` on `main`, PR 309 to
PR 381):

- Native components: `init --platform ios|android` (PR 358) on a detected
  SwiftPM, Xcode or Gradle app (PR 357) and `add <name> --platform
  ios|android` (PR 359), from generated components bundled in the catalog
  (PR 356). Generated for SwiftUI and Jetpack Compose: Alert, Badge, Button,
  Card, EmptyState, Input, Kbd, Label, Separator, Skeleton, Spinner, Switch
  and Token (PR 328 to PR 381). Packed consumer layouts (PR 360) and the
  compile gate (PR 355, PR 361, PR 366) cover them.
- MCP: native platform filter and generated source (PR 363), remote registry
  index discovery (PR 314) and `get_skill_file` (PR 317).
- Agent rules: the design skill installs as `SKILL.md` and `references/`
  (PR 317) and covers native install (PR 362).
- Tokens: `size-inline-*` (PR 327) and `size-icon-*` (PR 343).
- Catalog: FilterBar removed (PR 315), 80 items and 77 components, with the
  Navbar submenu (PR 344, PR 345), NumberInput drag (PR 346, PR 347), Toast
  positions (PR 325) and Segmented Tabs (PR 321, PR 324).
- Site only, not in the tarball: the component page platform mode (PR 372,
  PR 380), native docs pages (PR 364), screen patterns (PR 311), the reading
  rail (PR 312), legal pages (PR 316), copy passes (PR 318, PR 319, PR 349,
  PR 350), homepage sections (PR 367) and layout fixes (PR 310, PR 348).

1. Merge this PR. Actions, **Publish**, Run workflow on `main` with version
   `0.1.0-beta.2` and `dry_run` checked. Wait for green, the `native` job
   included. Done: run #15 (43394852142).
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.2.tgz --tag beta`.
   Done: run #16 (43396798952), stage id recorded privately.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.2`. Moving `latest` is Joey's call, after a clean install
   check: `npm dist-tag add werewolf-ui@0.1.0-beta.2 latest`. Done on
   2026-11-13: `latest` and `beta` both point to `0.1.0-beta.2`.
5. Record the publish here (time, commit, runs, integrity, tags), add the
   npm publish date (UTC) to the beta.2 entry in `RELEASES`, and mark the
   DECISIONS entry published. Done on 2026-11-13.

## Release 0.1.0-beta.1

`werewolf-ui@0.1.0-beta.1` is published on 2026-11-04 at 16:24:05 UTC from
`main` at `698b167` (PR 308), through Publish runs #13 (41858388667) and #14
(41861367527) and an approved stage with `--tag beta`. Integrity
`sha512-JJ0jbaalVGsng4Arh5xFgZpZXP8u6cxDfeGs+cY/ZMiYnkXwtMqUb8cwLXkKIbCGH1fINSAcyL3FoDTrwZhXsw==`
(shasum `fd02ccbd195f6ecaf993fc6f1aee3d07664cb920`). Dist tags `latest` and
`beta` point to it; `latest` was moved by hand and `alpha` stays on
`0.1.0-alpha.4`. The packed catalog has 81 items, equal to `CLI_CATALOG`, so
every component page shows `npx werewolf-ui add <name>`.

The version is bumped to `0.1.0-beta.1` and the Publish workflow still stages
with dist tag `beta`; it has no `latest` logic, so `latest` moves only by hand.

Unlike beta.0, the docs move in the same PR as the version bump:
`apps/docs/lib/docs/release.ts` (`CLI_VERSION`, `RELEASES` dated
2026-11-04), the changelog note in English and Vietnamese, `README.md`,
`docs/mcp.md`, `docs/cli.md` and the docs pages now name beta.1, and
`COLOR_MODE_NEXT_CLI` and its test are gone. The publish date stayed
2026-11-04 (UTC), so `RELEASES` and the changelog needed no correction. The
post-release docs pass drops the "from the next CLI release" install note on
component pages, which no page used once beta.1 packed every component.

Changelog against `0.1.0-beta.0` (`git log 5e74948..` on `main`, PR 299 to
PR 307):

- Color modes: `init` installs light and dark tokens and puts on `:root` the
  mode the app shows today, else light; a `werewolf.json` from before color
  modes keeps dark. `init --color-mode`, `theme --color-mode`, `colorMode` in
  `werewolf.json`, `data.colorMode` in `--json`, and `colorMode` on the MCP
  `generate_theme` tool (light by default) (PR 300).
- `add <url>`: the full https URL of a registry item JSON (http only on
  localhost), sent with no keys and no redirects; a site URL of a bundled item
  installs from the packed catalog (PR 307).
- Install guards: no package lifecycle scripts, remote registry files only in
  the configured ui, components, lib, hooks and styles directories, registry
  requests refuse redirects, loopback page checks stay on this computer, and
  package managers resolve outside `node_modules` (PR 306).
- Sidebar close row and `sheetTitle` in the packed catalog (PR 299). The
  catalog stays at 81 items (78 components).
- `--help` says beta instead of local alpha, and the package description no
  longer says local alpha.
- Site only, not in the tarball: the site kit (PR 301), the beta.0 changelog
  (PR 302), the sticky heading (PR 303), the logo hover (PR 304), the footer and
  header fade (PR 305), and the docs wording pass and one domain (PR 307).

1. Merge this PR. Actions, **Publish**, Run workflow on `main` with version
   `0.1.0-beta.1` and `dry_run` checked. Wait for green.
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.1.tgz --tag beta`.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.1` and `alpha` stay on `0.1.0-alpha.4`. Moving `latest` is
   Joey's call, after a clean install check:
   `npm dist-tag add werewolf-ui@0.1.0-beta.1 latest`. Done on 2026-11-04:
   `latest` and `beta` both point to `0.1.0-beta.1`.
5. Record the publish here (time, commit, runs, integrity, tags) and mark the
   DECISIONS entry published. Done on 2026-11-04.

## Release 0.1.0-beta.0

`werewolf-ui@0.1.0-beta.0` is published on 2026-11-03 at 14:48:54 UTC from
`main` at `5e74948` (#298): Publish run #11 (41650629351) was the dry run and
run #12 (41653634466) staged it with `--tag beta`, which the stage-only
trusted publisher accepted. Integrity
`sha512-xm+Uh/fRzPX/HvnlZJd8kwjdtburtVotMuDzHQtRzp0/rPs7Di2ghZDBYlduwArHDRk49Zc4I2rueY5NlWSYfw==`
(shasum `c2f8a5e32d98e5e395cc0e12a626d67754a53558`). Dist tags `latest` and
`beta` point to it; `latest` was moved by hand and `alpha` stays on
`0.1.0-alpha.4`. The packed catalog has 81 items, equal to `CLI_CATALOG`.
The docs name beta.0 from the changelog follow-up of 2026-11-04.

The version is bumped to `0.1.0-beta.0` and the Publish workflow now stages
with dist tag `beta` instead of `alpha`. Nothing else in the workflow changes:
it has no `latest` logic, so `latest` moves only by hand. #299 (Sidebar
`sheetTitle`) and #300 (`--color-mode`) merged after `5e74948` and are not in
this version.

Changelog against `0.1.0-alpha.4` (commits to `packages/`, `registry/`,
`components/` and `skills/` since `c4af685`, the commit alpha.4 was published
from):

- New command `check <url...>` and a sixth MCP tool, `check_page`: screenshots
  of running pages at desktop and phone width in both themes, with named
  render findings that static lint can't see. Pages on this computer only;
  the browser is not bundled (`playwright-core` from the app, or
  `CHROME_PATH`) (#291).
- `init` reports every unmet requirement in one run instead of one per run
  (#296).
- The `AGENTS.md` block and pointer rules that `init` writes name `llms.txt`,
  the `.md` version of every docs page, `npx werewolf-ui check <url>` after a
  UI change and the stdio MCP config (#295). They no longer say dark is the
  default theme, a rule for this repository only (#297), or list planned
  commands (#290).
- Every `registry:ui` description lists the full variant and size enums from
  its spec (#295).
- Three new components in the catalog: Carousel (#278), Counter and
  TimePicker (#277). 81 items in all (78 components).
- DropdownMenu submenus with a safe triangle (#279); Progress shapes and
  Slider steps (#271); Toast stack mode (#273); Button glass gloss, a brighter
  rim and a cross-fading `loadingText` (#280, #282, #292); finite corners on
  tall boxes under the pill radius (#288).
- The design skill review pass and motion in place (#291).
- Updated components on the same names are reported as conflicts in an app
  that installed the earlier copy, so existing apps keep theirs until they
  pass `--overwrite`.

The trusted publisher from the first release still matches the repository
(`joeynguyen1412/werewolf-ui`). Before this release it had only been shown to
accept `--tag alpha`; the real stage accepted `--tag beta`.

1. Merge the version bump. Actions, **Publish**, Run workflow on `main` with
   version `0.1.0-beta.0` and `dry_run` checked. Wait for green.
2. Run it again with `dry_run` unchecked. The stage step runs
   `npm stage publish ./candidate/werewolf-ui-0.1.0-beta.0.tgz --tag beta`.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`: `beta` should point to
   `0.1.0-beta.0`, `latest` and `alpha` to `0.1.0-alpha.4`. Moving `latest`
   is Joey's call, after a clean install check:
   `npm dist-tag add werewolf-ui@0.1.0-beta.0 latest`. Until then,
   `npx werewolf-ui@latest` keeps installing alpha.4.
5. Merge the docs follow-up the same day: it moves
   `apps/docs/lib/docs/release.ts` (version, date, catalog with `carousel`,
   `counter` and `time-picker`), the changelog note, `README.md` and
   `docs/mcp.md` to the new version, and drops the "next release" notes on
   `check` and `check_page`. It also writes the changelog entry in English
   and Vietnamese (see "Changelog with every CLI release"). A docs test fails when `README.md` or
   `docs/mcp.md` name another version than `CLI_VERSION`.

## Release 0.1.0-alpha.4

`werewolf-ui@0.1.0-alpha.4` is published on 2026-10-29 at 14:38:05 UTC from
`main` at `c4af685` (#268): Publish run #9 was the dry run, run #10
(40889035367) staged it, and Joey approved the stage with two-factor
authentication. Dist tags `latest` and `alpha` point to it. Integrity
`sha512-A0DA+G044PaPDyMszCLGztBu/INCDZvGDdv08RVkp/kFeZRGRlojt83OJcZfkaSxcrbNVbUhBXtmJDaL95WE7g==`
(shasum `1e9f991469ef18ce7db02c4c8c6e1f2dedf2ca6c`). The packed catalog has 78
items, equal to `CLI_CATALOG`. The docs name alpha.4 from #269, merged the same
day.

Changelog against `0.1.0-alpha.3` (commits to `packages/`, `registry/`,
`components/` and `skills/` since `57c5f44`, the commit alpha.3 was published
from):

- The CLI runs in any React TypeScript project: a `package.json` without
  `next` or `vite` resolves as framework `react` instead of failing with
  `WW_PROJECT_CONFIG`. React 19, Tailwind v4, compiler aliases and the
  lockfile checks are unchanged. Earlier versions reject `framework: "react"`
  in `werewolf.json` (#236).
- Two new components in the catalog: Logo, with brand marks and country flags
  (#240, #253, #261), and RichTextEditor (#258). 78 items in all (75
  components).
- `material-clear`, a specular rim on every material level and working edge
  refraction through `refractMaterial` (#243).
- Two page-level lint rules: `WW_PLACEHOLDER` (filler text, links and images
  that point nowhere) and `WW_VIEWPORT_HEIGHT` (`vh` page heights, with an
  exact `h-dvh` fix), and the screen recipe schema and page shell layouts in
  the design rules (#251).
- OtpInput draws six joined cells by default, with `variant="split"` (#261).
- Slider is a split track with a centered bar handle; the props are unchanged
  (#266).
- zod 4.6.7 in the MCP server (GHSA-mrhx-c7xc-m3w5) (#267).
- Updated components on the same names are reported as conflicts in an app
  that installed the earlier copy, so existing apps keep theirs until they
  pass `--overwrite`.

The trusted publisher from the first release still matches the repository
(`joeynguyen1412/werewolf-ui`), so no npm settings change is needed.

1. Merge the version bump. Actions, **Publish**, Run workflow on `main` with
   version `0.1.0-alpha.4` and `dry_run` checked. Wait for green.
2. Run it again with `dry_run` unchecked.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`. If `latest` still points to
   `0.1.0-alpha.3`, run `npm dist-tag add werewolf-ui@0.1.0-alpha.4 latest`
   after a clean install check.
5. Merge the docs PR prepared with the bump, the same day: it moves
   `apps/docs/lib/docs/release.ts` (version, date, catalog with `logo` and
   `rich-text-editor`), the changelog note, `README.md` and `docs/mcp.md` to
   the new version. Correct the date in `RELEASES` if npm shows another UTC
   day. A docs test fails when `README.md` or `docs/mcp.md` name another
   version than `CLI_VERSION`.

## Release 0.1.0-alpha.3

`werewolf-ui@0.1.0-alpha.3` is published on 2026-10-25 at 16:38:03 UTC from
`main` at `57c5f44` (#235), stage approved by Joey, dist tags `latest` and
`alpha`. Integrity
`sha512-w3bnvxWXYKG4FAu1yhPF+WTPHBWKWZnpXBvA/vS5DHLlpaafYNoSzOfg5WGhtor6nnr6r5r3n0lU4Bz5iV28ZQ==`
(shasum `3b46360c8f4f61c85544f46c7ff23ae2a9d3220f`). The packed catalog has
the same 76 items as alpha.2. #236 merged after the publish and ships in
alpha.4. The docs named alpha.2 until 2026-10-29.

`werewolf-ui@0.1.0-alpha.2` has no `login` and installs only from the bundled
catalog.

Changelog against `0.1.0-alpha.2` (commits to `packages/`, `registry/` and
`components/` since `1ffd1fc`):

- `add @<namespace>/<item>` installs from a remote registry configured under
  `registries` in `werewolf.json` or `components.json`, with keys in headers
  read from the environment (#234).
- New commands `login` (OAuth device flow; the key is saved outside the app)
  and `logout` (revokes and removes it) (#234).
- New diagnostics: `WW_REGISTRY_UNKNOWN`, `WW_REGISTRY_AUTH`,
  `WW_REGISTRY_ACCESS`, `WW_REGISTRY_NOT_FOUND`, `WW_REGISTRY_OFFLINE`,
  `WW_REGISTRY_RESPONSE`, `WW_LOGIN`, `WW_CREDENTIALS`.
- GroupAvatar shows members as overlapping round avatars instead of tiles
  splitting one circle (#232). `add` reports a conflict for an installed copy
  that differs.
- ContextMenu spec examples no longer show visible Rename and Delete buttons
  (#233).
- Only names with a namespace other than `@werewolf` touch the network; every
  other command stays offline.

Publish it the same way as `0.1.0-alpha.2` below, with version
`0.1.0-alpha.3`:

1. Merge the version bump. Actions, **Publish**, Run workflow on `main` with
   version `0.1.0-alpha.3` and `dry_run` checked. Wait for green.
2. Run it again with `dry_run` unchecked.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`. If `latest` still points to
   `0.1.0-alpha.2`, run `npm dist-tag add werewolf-ui@0.1.0-alpha.3 latest`
   after a clean install check.
5. Update `apps/docs/lib/docs/release.ts` and the changelog so the docs pin
   and describe the new version.

## Release 0.1.0-alpha.2

`werewolf-ui@0.1.0-alpha.2` is published on 2026-10-24 (Publish run #6 on
`main` at `1ffd1fc`, stage approved by Joey, dist tag `alpha`). Integrity
`sha512-NTWA3g5GWbsDjYxkO0OEws4LP6telFCUPNTthvlgIZWP/LsDigQwcgNSqZNgcXvEilLEydr5W/ciY7g0YjnzvQ==`.
The packed catalog has 76 items (73 components). Run #4 failed at the gate
because it ran before the version bump was merged; run #5 was the dry run.

The previous release, `werewolf-ui@0.1.0-alpha.1` (2026-10-16), had 53
components; every component added to the registry after it returned
`WW_COMPONENT` from `add`.

Changelog against `0.1.0-alpha.1` (from the packed `data/manifest.json` of
both versions and the commits to `packages/` since):

- 20 more components in the catalog: AttachmentPreview, AvatarStack,
  ButtonGroup, Chart, Checklist, CodeBlock, Composer, ConversationList,
  EmojiPicker, FileUpload, FilterBar, GroupAvatar, MessageActions,
  MessageBubble, MessageList, Navbar, OtpInput, ResizablePanels, SortableList
  and Timeline (73 components in all).
- Nine chart tokens: `color-background-chart-1` to `-8` and
  `color-border-chart-marker`. The seed format is unchanged.
- Updated components on the same names (raised form fields, quieter Button
  secondary and ghost, inset Sidebar layout, more props for Input, Button,
  Select, Tabs, Badge, Token, Card, Dialog, AlertDialog and Avatar, Slider
  value tooltip). `add` reports a conflict for an installed file that
  differs, so existing apps keep their copy until they pass `--overwrite`.
- Updated design skill rules (inset app layout and the other rule changes
  since 2026-10-17).
- `get_component` and the catalog carry dependency counts per component.
- `add` passes `--no-audit` and `--no-fund` to npm.
- `docs` prints URLs on `https://www.werewolf-ui.dev`; alpha.1 printed
  the old Vercel address, which keeps working.
- The packed README no longer says the package is unpublished.

Publish it with the [publication procedure](#publication-procedure): the
trusted publisher from the first release still exists, so skip step 2.

1. Merge the version bump. Actions, **Publish**, Run workflow on `main` with
   version `0.1.0-alpha.2` and `dry_run` checked. Wait for green.
2. Run it again with `dry_run` unchecked.
3. Confirm the run header shows `main` at the merge commit, then
   `npm stage list werewolf-ui`, `npm stage view <stage-id>` and, if the
   integrity equals the run summary, `npm stage approve <stage-id>` (two-factor
   prompt).
4. Check `npm view werewolf-ui dist-tags`. If `latest` still points to
   `0.1.0-alpha.1`, run `npm dist-tag add werewolf-ui@0.1.0-alpha.2 latest`
   after a clean install check.
5. Update `apps/docs/lib/docs/release.ts` (version, date, catalog) so the docs
   pin and describe the new version.

## Radius presets (shipped in 0.1.0-alpha.1)

These radius changes were listed here as pending; the published
`0.1.0-alpha.1` already has them (checked in its packed `dist/core.mjs` on
2026-10-24). They change the radius tokens a project gets from its seed.

- `radius-base` accepts a new preset, `round`: `radius-inner` 6px,
  `radius-element` 12px, `radius-container` 16px and `radius-page` 20px.
- `pill` is rounder: `radius-container` goes from 16 to 20px, `radius-page`
  from 24 to 28px and `radius-item` from 11 to 15px.
- `radius-inner` stops at 6px for every seed. A px seed above 10px gets a
  smaller `radius-inner` than before: `"12px"` goes from 8 to 6px.
- `sharp`, `default` and the default seed give the same radius tokens as
  before.
