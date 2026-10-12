# C2 source-only lint evidence (2026-10-12)

C2 is implemented in this PR, pending Chief of Staff review. The owned branch starts from main at `84a89d504e1b13718d8dc14272d54cc862223eef`, after C1, the icon migration and the motion changes. Work and review are inline, as Joey requested. Stop before C3; no merge or publication is authorized.

## Behavior and boundaries

The public core accepts supplied files and returns all nine rule codes plus extraction diagnostics. The [contract](../../../packages/core/src/lint/README.md) documents options, limits, ordering, suggestions, fix eligibility and scope limitations. CLI lint still returns `WW_COMMAND`. C2 does not scan projects, apply fixes or write consumer files.

The rule suite uses actual packaged public metadata. Red tests cover missing lint, every rule, wrong properties, arbitrary properties, original UTF-16 substrings, incompatible solid pairs, conditional/variant relationships, pseudo-elements, disabled overrides, unknown JSX entities, limits and suggestions. TDD and inline review also catch the missing ESM parser globals in the packed public core. The installed test disables filesystem reads/writes after loading package data and includes consumer imports and throw expressions that must not execute.

## Fresh verification

| Check | Result |
| --- | --- |
| `node --test packages/core/test/lint-rules.test.mjs` | 58 passed, 0 skipped |
| `npm run build:cli` | exit 0 |
| `npm test` | 3,409 passed, 45 skipped, 0 failed |
| Core in the full workspace suite | 157 passed |
| CLI in the full workspace suite | 179 passed (includes the default-discovered consumer helper) |
| Tokens / vibe-test / docs | 93 / 42 / 2,938 passed; docs has 45 skipped |
| `npm test -w @werewolf-ui/docs -- test/registry-classes.test.ts` | 268 passed |
| `npm run typecheck -w @werewolf-ui/docs` | exit 0 |
| `npm run build -w @werewolf-ui/docs` | exit 0, 226 static pages generated |
| Node 20.20.2 data and CLI builds | exit 0 |
| Node 20.20.2 explicit core/CLI test globs | 335 passed, 0 skipped (excludes the consumer helper) |
| Installed public core lint outside the repository | passes on Node 24.19.0 and Node 20.20.2; notices checked |
| `git diff --check` and changed-file em-dash scan | exit 0 / no matches |
| Deslop and dynamic legibility | exit 0; .mjs has no registered language pack |

One verification run incorrectly overlaps a rebuild with tarball tests. Three `npm pack` tests report an EOF while `dist/project.mjs` is being rewritten. The fresh full suite runs after both builds finish and passes all checks. No test is removed or loosened.

The repository has no format/lint script or formatter configuration. Format/lint Gate B is not applicable. The generic wrapper's dry run infers a formatter from the managed worktree path, so its proposed commands are not installed or treated as evidence. Risk is M. The composition gate uses its explicit no-army override because Joey requires inline self-review without reviewer or subagent dispatch. No Review Army is claimed.

## Corpus adjudication

Run `node docs/evidence/lint-rules-c2/capture.mjs` after building package data. It compares the entire result with reversed input order, records a diagnostic digest and checks the audited error inventory. [corpus.json](corpus.json) records 114 files, 816 static sites, 681 dynamic sites, zero parse failures and zero limit failures. The extra docs component directories broaden C1's historical corpus; its counts are not reused as C2 evidence.

Registry rule errors: zero. The docs corpus has one genuine spacing conflict at `apps/docs/app/[lang]/(docs)/components/component-doc.tsx:656`: `pr-28` reserves copy-button space. DESIGN.md 9.2 calls for token spacing; 112px has no exact spacing role. The rule reports `WW_SPACING`, with no fix. This existing layout conflict is raised for Joey/Chief of Staff review rather than inventing a token, changing layout or exempting the code.

False positives found and fixed: numeric-looking `2xl` spacing roles; dimension formulas subtracting spacing/border terms; scrollbar-thumb border paint; pseudo-element fills mistaken for element fills; disabled foreground overrides across base/variant styles. Current scrollbar selectors are a confined structural exception, not general permission to use border tokens as backgrounds. Existing component and docs tests remain unchanged.

The 681 unresolved expressions remain explicit warnings. The corpus does not claim complete runtime styling or whole-page accessibility. [fixture.json](fixture.json) contains the original CRLF/Unicode source, exact substrings, suggestions and eligible edit metadata for a broken fixture. Actual edit application and second-pass repair evidence belong to C3.

## Dependencies and notices

Core adds direct dependencies already present in the lockfile: `tailwindcss` 4.3.3 (MIT), pinned, and `colorjs.io` ^0.5.2 (installed 0.5.2, MIT). Registry metadata and installed license texts are checked. The utility entry is the pure compiler behind the existing `@tailwindcss/node` 4.3.3 adapter; it uses the same generated theme machinery without the adapter's filesystem resolver or native optimization dependency. The upstream default utility theme is copied into the private manifest at build time, with no handwritten utility or public token inventory. The compiler API is version-pinned and covered by source and installed-tarball tests.

The CLI build includes the compiler's MIT notice, the existing color/parser notices and TypeScript's required third-party notices in `dist/THIRD-PARTY-NOTICES.txt`. The packed acceptance test checks these. No dependency version is upgraded. Default seed, public token names, color math, thresholds, component APIs and native sizing remain unchanged.
