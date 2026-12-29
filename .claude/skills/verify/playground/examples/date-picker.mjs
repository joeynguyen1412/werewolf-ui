// Plays apps/docs/test/date-picker-scenarios.json in Chromium with a real mouse and keyboard.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/date-picker-scenarios.json", import.meta.url),
  files: ["date-picker.tsx", "date-picker.vue", "date-picker.svelte"],
})
