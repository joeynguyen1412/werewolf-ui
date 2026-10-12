# C1 extraction evidence

Captured on 2026-10-12 in the owned C1 worktree, based on main at
`e7c3bf8584665c1aeb8ed4ddd356b1a306896e21`. Before final CI, the owned branch
integrates latest main at `99845e7bd80870f4620dd161b901714856556a7e` (PR #125),
preserving the upstream changes. Checks below are rerun on that combined state.
C1 is pending review in [draft PR #126](https://github.com/joeynguyen1412/werewolf-ui/pull/126).

## Verification

| Command or scenario | Result |
| --- | --- |
| `npm test -w @werewolf-ui/core -- test/lint-extraction.test.mjs` | 41 passed, 0 failed |
| `npm test` on Node 24.19.0 | 3,350 passed, 45 skipped, 0 failed |
| Node 20.20.2 CLI build, then `node --test packages/core/test/*.test.mjs packages/cli/test/*.test.mjs` | 276 passed, 0 failed; explicit globs exclude the consumer helper file counted by default Node discovery |
| `npm run build:cli` | Exit 0; includes parser notices and the internal extraction bundle |
| `npm run typecheck -w @werewolf-ui/docs` | Exit 0 |
| `npm run build -w @werewolf-ui/docs` | Exit 0 |

Full-suite counts: CLI 178, core 99, tokens 93, vibe-test 42, docs 2,938 passed
and 45 skipped. No thresholds or existing checks change.

The initial extraction test fails before the modules exist. Subsequent red
assertions expose interpolation fragments inside arbitrary values, shadowed
helper calls, missing dynamic coverage, grammar errors, CSS escape terminators,
property normalization offsets, URL paths, comment boundaries and BOM parser
locations. Each has a passing regression after implementation. The tarball test
first fails for a missing extraction bundle, then for missing parser ESM globals.
Both failures are repaired and verified outside the repository.

## Exact source and false positives

[Recorded extraction](extraction.json) contains original source, decoded values,
UTF-16 offsets, line/column ranges, exact original substrings, diagnostics and
coverage. The escaped class `\u0070-4` has value `p-4`; the escaped declaration
`\x23fff` has value `#fff`. Their ranges select the complete original escapes.
CRLF and an earlier astral character remain part of the offset calculation.

Comments, prose strings and JSX text containing `#fff` produce no style sites.
CSS selectors and import URLs produce no declaration sites. A background URL
remains one declaration value, including comment-looking path bytes; its fragment
is never extracted as a separate color. Conditional branches retain separate
contexts. Helper calls use imported symbols, so parameters, local variables,
catch bindings and loop bindings cannot impersonate an imported helper.

The corpus check parses 82 files under `registry/werewolf`, `apps/docs/app` and
`apps/docs/components`: 815 static sites, 2,388 candidates, 681 dynamic sites,
0 parse failures and 0 limit failures. Ordinary site offsets select their exact
original values. This is extraction evidence, not token-rule validation or a
claim that dynamic styles are fully checked.

The installed-tarball test imports the extraction bundle in a temporary consumer
with engine-strict npm. It parses supplied source whose module import does not
exist and whose statements would throw if executed. No consumer module is read
or evaluated. Existing packed init/add/theme and unavailable-lint tests also pass.

## Contract and limits

The internal analyzer binds a supplied package data version and copies helper
configuration. There is no global analyzer cache. Named, configured default and
namespace imports retain their binding identity. A module constraint is optional;
unconfigured local functions are outside helper recognition.

Unknown expressions and JSX attribute spreads report `WW_DYNAMIC` warnings.
Unsupported JSX entities retain their raw value, mark context as unresolved,
omit edit ranges and report a warning. C2 must not classify those raw values as
fully resolved tokens. Unsupported grammars or helper options fail explicitly.
Parse failures are `WW_PARSE` errors. Files over 1 MiB and parser nesting capacity
failures report `WW_LIMIT` with limit coverage, rather than an empty success.

Uncertain source mappings and declarations normalized across comments have no
edit range. Every extraction diagnostic has `fix: null`. CSS extraction parses
declaration structure, not full property/value validity. Token rules, suggestions,
the public core lint API, file scanning and safe writes remain C2/C3.

The parser dependencies are pinned direct core dependencies: typescript 5.9.3
(Apache-2.0, reused from the existing CLI dependency) and postcss 8.5.29 (MIT,
upgraded from the previously indirect 8.5.28). Package metadata and license files
are reviewed. The packed artifact includes their license texts and required
notices, including the existing parser's ThirdPartyNoticeText.txt. The build
continues to reject unreviewed licenses and missing notices. Utility compilation
machinery is deferred to C2.

Review is inline per Joey's instruction. Risk is M, with the composition
no-army override documenting that instruction; no Review Army is claimed.
No public token, default seed, color math, contrast threshold, native size or
component API changes. Stop before C2 for Chief of Staff and Joey review.
