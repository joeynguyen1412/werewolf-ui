# NumberInput step button experiment

Base revision `cc24ea6c`. Decide whether one small TypeScript state machine can replace three copies of press-and-hold logic while keeping installation, styling and the public API stable. This experiment covers both step buttons on the web. Keep parsing, scrubbing, keyboard editing, Agent Bridge, tokens and native code out of scope.

## Behavior to preserve

| Starting point | Event | Expected behavior |
| --- | --- | --- |
| Idle | Primary press | Remember direction and wait 450 ms |
| Waiting | Release followed by click | Stop waiting. Step once on click |
| Waiting | Delay expires | Step immediately and start repeating every 100 ms |
| Repeating | Tick | Step from the latest value, respecting bounds |
| Repeating | Release followed by click | Stop the timer and consume only the release click |
| Waiting or repeating | Leave, cancel or destroy | Stop timers. A later independent activation must work |
| Idle | Click without a pointer press | Step once |

Use a pure transition function and a small per-instance timer owner. Keep timer handles outside render state. Let each adapter call its current step function. Never initialize browser resources on import. Do not add a runtime dependency or a new registry item.

## Work order and handoff

1. **Baseline.** Before editing production code, run each existing NumberInput suite and record the test counts. Build each web component alone with identical production settings before and after. Bundle local imports, externalize packages and record minified and gzip bytes, tool versions and entry points. Save a repeatable measurement command. Exercise a short click and a hold in the browser.
2. **Core.** Add a shared file next to `registry/werewolf/lib/field-surface.ts`. Test transitions and timer cleanup with a deterministic clock, including interruption, changed direction, release and a subsequent independent click. Keep verification independent of framework rendering.
3. **Adapters.** Replace the repeat logic in `registry/werewolf/ui/number-input.tsx`, `vue/ui/number-input/NumberInput.vue` and `svelte/ui/number-input/NumberInput.svelte` under the same registry root. Preserve current callbacks and teardown. Add the shared file to the NumberInput item in `registry.json`. Regenerate both framework registries with their workspace registry scripts.
4. **Parity.** Run the same interaction scenarios against all three adapters. Check 449, 450 and 550 ms, both directions, release, bounds, cancellation and unmount. Exercise each in the verification playground. Check the installed imports in fresh apps and run the repository checks.
5. **Report.** Compare each framework to its own baseline. Report test counts, behavior changes, compressed size delta, dependency counts, limitations and the commit under review. Keep the implementation local until Joey approves publication.

## Decision

Proceed to review if the existing suites still pass, the three implementations agree on the scenarios, installed imports resolve, dependency counts stay flat and each gzip increase is at most 1,024 bytes. Document any pre-existing failure separately. A passing experiment does not authorize migration of the other interactions.
