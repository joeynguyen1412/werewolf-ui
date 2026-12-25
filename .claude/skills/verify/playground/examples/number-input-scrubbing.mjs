// Plays apps/docs/test/number-input-scrubbing-scenarios.json in Chromium with a real mouse, touch and keyboard. About 60s.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/number-input-scrubbing-scenarios.json", import.meta.url),
  files: ["number-input.tsx", "number-input.vue", "number-input.svelte"],
})
