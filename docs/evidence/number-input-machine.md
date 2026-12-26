# NumberInput step button pilot: evidence

[Pilot plan](../plans/2026-12-25-number-input-machine.md) · [Roadmap](../plans/2026-12-25-state-machines.md) · base `cc24ea6c` · first version `c39ccb1b`

## Result

One shared helper, `registry/werewolf/lib/number-input-hold.ts`, replaces three copies of the press-and-hold logic. It fixes the defects the scenarios found in the base. The first version of this pilot was a state machine that fixed one of them and added a new one. This record replaces its results.

## Scenarios

The list has 20 scenarios. Each count is the same for React, Vue and Svelte.

| Revision | Unit suites | Chromium |
| --- | ---: | ---: |
| Base `cc24ea6c` | 11 of 20 | 10 of 20 |
| First version `c39ccb1b` | 12 of 20 | 12 of 20 |
| Now | 20 of 20 | 20 of 20 |

The base differs by one because `disabled` turning on and off quickly sends no leave event in Chromium, and the unit suites send one. The scenario fails on the base only in the browser.

What a person would see on the base:

- Holding the right mouse button changes the value.
- `readOnly` or hidden step buttons during a hold do not stop it. When the buttons come back, the value keeps running with nothing pressed.
- After a hold that ends outside the button, or is cancelled, the next activation without a pointer press is lost. A screen reader can send such an activation.

On the first version, leaving the button during a hold and returning to release added one step.

## State machine or plain helper

Both versions below pass all unit scenarios. The adapters and the measurement are the same, only the shared file differs. The corrected state machine was not committed.

| | Plain helper, kept | Corrected state machine |
| --- | ---: | ---: |
| Lines in the shared file | 47 | 56 |
| React gzip change | +86 | +206 |
| Vue gzip change | +134 | +235 |
| Svelte gzip change | +112 | +222 |

## Production JavaScript size in bytes

| Entry | Minified before | Minified after | Gzip before | Gzip after | Gzip change |
| --- | ---: | ---: | ---: | ---: | ---: |
| React | 26,991 | 27,032 | 8,735 | 8,821 | +86 (1.0%) |
| Vue | 30,212 | 30,465 | 9,640 | 9,774 | +134 (1.4%) |
| Svelte | 33,277 | 33,491 | 10,322 | 10,434 | +112 (1.1%) |

Measured with Node 22.24.0 and Vite 8.4.0. Each entry bundles its local imports into minified ES2022 modules. Package imports stay external.

The adapters lost 100 lines and gained 39, and the shared file has 47, so the repository has 14 fewer implementation lines. This excludes registries, tests and tools. Each install gains one local file. Dependencies do not change.

## Fresh installs

In a new Vite app per framework, `init` and `add number-input` installed the component, a second `add` changed nothing, and the production build passed. The installed helper is identical to the source. In Chromium, each built app stepped once on a click, repeated on a hold, stopped on leave and added nothing on return and release.

## Reproduce

Run `npm ci` and `npm run build:tokens` first.

```sh
node scripts/measure-component.mjs number-input
node .claude/skills/verify/playground/examples/number-input.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/number-input)
(cd packages/vue && ../../node_modules/.bin/vitest run test/number-input)
(cd packages/svelte && ../../node_modules/.bin/vitest run test/number-input)
```

The runners are shared by every component and described in [interaction scenarios](../../.claude/skills/verify/interaction-scenarios.md). The counts above were taken again with them.

To repeat this on an older revision, restore its `registry/` folder (`git checkout cc24ea6c -- registry/`), remove `registry/werewolf/lib/number-input-hold.ts`, and take the two tests at the end of `apps/docs/test/number-input-hold.test.tsx` and its import of the helper out, then run the commands. Restore both with `git checkout HEAD -- registry/ apps/docs/test/number-input-hold.test.tsx`.

## Not tested

Physical touch devices, screen readers, Firefox and Safari. Cancel events were dispatched by script. Runtime performance was not measured. An app that rejects or caps a step still gets different requests from React than from Vue and Svelte, as the plan describes.
