// Plays apps/docs/test/slider-scenarios.json in Chromium with a real mouse, touch and keyboard.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/slider-scenarios.json", import.meta.url),
  files: ["slider.tsx", "slider.vue", "slider.svelte"],
})
