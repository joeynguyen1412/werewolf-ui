// Plays apps/docs/test/color-picker-scenarios.json in Chromium with a real mouse and keyboard.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/color-picker-scenarios.json", import.meta.url),
  files: ["color-picker.tsx", "color-picker.vue", "color-picker.svelte"],
})
