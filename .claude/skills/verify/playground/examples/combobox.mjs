// Plays apps/docs/test/combobox-scenarios.json in Chromium with a real mouse, touch, keyboard and composition. About 40s.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/combobox-scenarios.json", import.meta.url),
  files: ["combobox.tsx", "combobox.vue", "combobox.svelte"],
})
