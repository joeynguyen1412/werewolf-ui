// Plays apps/docs/test/number-input-scenarios.json in Chromium with a real mouse and touch. About 30s.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/number-input-scenarios.json", import.meta.url),
  files: ["number-input.tsx", "number-input.vue", "number-input.svelte"],
})
