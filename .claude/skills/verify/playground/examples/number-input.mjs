// Plays apps/docs/test/number-input-scenarios.json in Chromium with a real mouse and touch. About 30s.
import { runScenarios } from "../scenarios.mjs"

const only = process.argv[2]

await runScenarios({
  data: new URL("../../../../../apps/docs/test/number-input-scenarios.json", import.meta.url),
  files: ["number-input.tsx", "number-input.vue", "number-input.svelte", "number-input.ts"].filter(
    file => !only || file.endsWith(`.${only === "react" ? "tsx" : only === "angular" ? "ts" : only}`),
  ),
})
