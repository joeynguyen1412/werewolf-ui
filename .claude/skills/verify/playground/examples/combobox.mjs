// Plays apps/docs/test/combobox-scenarios.json in Chromium with a real mouse, touch, keyboard and composition. About 40s.
// `node combobox.mjs vue` runs one framework.
import { runScenarios } from "../scenarios.mjs"

const only = process.argv[2]

await runScenarios({
  data: new URL("../../../../../apps/docs/test/combobox-scenarios.json", import.meta.url),
  files: ["combobox.tsx", "combobox.vue", "combobox.svelte", "combobox.ts"].filter(
    file => !only || file.endsWith(`.${only === "react" ? "tsx" : only === "angular" ? "ts" : only}`),
  ),
})
