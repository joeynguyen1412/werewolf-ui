// Plays apps/docs/test/calendar-scenarios.json in Chromium with a real mouse and keyboard.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/calendar-scenarios.json", import.meta.url),
  files: ["calendar.tsx", "calendar.vue", "calendar.svelte"],
})
