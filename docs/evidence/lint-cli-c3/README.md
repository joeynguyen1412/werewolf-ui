# C3 consumer lint evidence

C3 is implemented in this PR, pending Chief of Staff review. C2 shipped through
[PR #128](https://github.com/joeynguyen1412/werewolf-ui/pull/128). This branch starts
from main at `77a454a`. Joey authorizes C3 inline, with no reviewer or subagent
dispatch. Stop before D1 and publication. Agents do not merge.

Reproduce after `npm ci` and `npm run build:cli`:

```bash
node docs/evidence/lint-cli-c3/capture.mjs
```

The capture installs the local tarball outside the repository and calls its actual
CLI. It stores the clean result, original BOM/CRLF/Unicode source, first diagnostics,
first fix report, repaired source and second fix report in `acceptance.json`.
The Node 20 run writes `acceptance.node20.json`. Exact changed files and final source
locations are retained. Clean lint exits 0. Broken and partially repaired lint exit
1 because the ambiguous literal remains an error. The second fix changes no files.
The typo is repaired; unrelated bytes survive.

`corpus.json` uses the shared scanner against the current registry and docs, then
the unchanged C2 rules. Registry errors are zero. The existing docs conflict
`pr-28` at component-doc.tsx remains an error without a safe replacement. It is
raised for layout/design review, without exemptions or weakened checks.

Regression tests cover ignore rules and negations, explicit-path confinement,
symlinks, UTF-8, file/directory limits, cancellation, source/config/policy races,
overlapping edits, reanalysis failures and transaction rollback. Packed acceptance
also checks warnings, JSON serialization, exit codes and bundled license notices.
This evidence does not prove arbitrary runtime styles or whole-page accessibility.

Validation:

- Full `npm test`: 3,435 passed, 45 skipped, zero failures.
- Node 20.20.2 explicit core/CLI test globs: 361 passed, zero skipped/failures.
- Packed consumer capture passes on Node 24.19.0 and 20.20.2.
- New C3 regressions cover 26 cases in the full run; existing writer regressions
  remain enabled. The initial tests fail for missing scanner/fixer/CLI routing.
- CLI build and docs typecheck/build pass. Docs changes receive another targeted
  docs test/typecheck/build run before the PR. Exact final counts go in the PR body.
