// Plays apps/docs/test/number-input-editing-scenarios.json in Chromium with a real keyboard and mouse. About 40s.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/number-input-editing-scenarios.json", import.meta.url),
  files: ["number-input.tsx", "number-input.vue", "number-input.svelte"],
})
