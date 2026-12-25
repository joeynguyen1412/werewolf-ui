# NumberInput step button experiment

[Roadmap A](../plans/2026-12-25-state-machines.md) · [Pilot scope](../plans/2026-12-25-number-input-machine.md) · base `cc24ea6c` · implementation `d4732313`

## Decision for review

Keep the shared press-and-hold logic for review. It removes two copies of the timing rules and fixes a reproducible lost activation after cancellation. It adds one local file to each install. The measured size increase stays under 1,024 gzip bytes for each framework. This evidence covers the step buttons only. Editing, validation and scrubbing remain in their existing adapters.

## Production JavaScript size in bytes

| Entry | Minified before | Minified after | Gzip before | Gzip after | Gzip change |
| --- | ---: | ---: | ---: | ---: | ---: |
| React | 26,991 | 27,308 | 8,735 | 8,902 | +167 (1.91%) |
| Vue | 30,212 | 30,744 | 9,640 | 9,827 | +187 (1.94%) |
| Svelte | 33,277 | 33,779 | 10,322 | 10,502 | +180 (1.74%) |

Measured with Node 26.15.1 and Vite 8.4.0. Each entry bundles its local imports into ES2022 modules with minification. Package imports stay external. Gzip uses Node defaults. Compare each entry to its own baseline. Application size, render counts, CPU, memory and frame times were not measured.

The three adapters together removed 100 lines and added 24. The shared file adds 55 lines, for 21 fewer implementation lines across the repository. This excludes registries, tests and tools. Total npm and registry dependency counts stayed at 4 and 4 for React, 4 and 5 for Vue, and 3 and 5 for Svelte. The component item itself grew from one file to two for React and two to three for Vue and Svelte.

## Interaction evidence

| Check | Base | Pilot |
| --- | --- | --- |
| Existing component tests | 45 React, 9 Vue, 9 Svelte | All 63 retained and passing |
| Additional tests | None | 6 core scenarios and 1 teardown test per framework |
| Click up from zero, hold down for 449, 450 and 550 ms, then release and wait 300 ms | 1, 0, −1, −1 on all three | Same |
| Hold down another 450 ms, cancel, leave, release, focus Increase and press Space | Stays at −2 on all three | Advances to −1 on all three |
| Emulated touch tap then 450 ms hold on Increase | Not recorded on base | Ends at 2 on all three |
| Fresh CLI installation | Not repeated on base | All three install, repeat with no writes and bundle the installed machine |

Chromium desktop used dark mode and mobile emulation used light mode. The desktop cancellation event was dispatched synthetically. The browser clock controls timing. On touch, a leave event can follow release before the synthesized click. The first prototype lost the suppression flag there and reached 3. The final transition retains suppression across that leave. Cancellation while holding clears suppression. No physical device or screen reader was tested.

## Reproduce

Use separate worktrees and the same lockfile. In each run `npm ci` and `npm run build:tokens`. On the baseline copy only the measurement script and playground examples from the pilot. Keep the baseline implementation and existing unit tests unchanged.

```sh
node scripts/measure-number-input.mjs
node .claude/skills/verify/playground/examples/number-input.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/number-input*.test.*)
(cd packages/vue && ../../node_modules/.bin/vitest run test/number-input*.test.*)
(cd packages/svelte && ../../node_modules/.bin/vitest run test/number-input*.test.*)
```

The browser probe intentionally fails on the base at the Space assertion. Use the Chromium setup in the repository verification guide. For installation, build the CLI, then use the fresh-app route in that guide with each framework and add NumberInput twice. Confirm that the rewritten import resolves to the installed file and build each installed component entry with its framework plugin.

The next review decision is whether to take B1 and B3. Revert the implementation commit to roll back all three adapters and registries together. Keep the cancellation scenario when preparing a separate fix.

## Verification record

The combined verify command exited with one failure. The catalog determinism check read two different versions while the touch fix was being edited. The diff showed the new leave event between reads. With source held fixed, the full core workspace passed 2,465 of 2,465. Docs type checking passed separately. The combined results across workspaces, counting the successful core rerun once, are 13,988 passed and 85 skipped. This is an aggregate across runs. The comment check and whitespace check passed.

The focused suites passed 52 tests in docs (including six machine cases), 10 in Vue and 10 in Svelte. The browser probe passed six scenes. Each fresh install produced a byte-identical machine file and a working production entry build with its framework prerequisites. The MCP component lookup succeeded in the React fixture.
