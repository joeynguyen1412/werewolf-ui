// Plays apps/docs/test/sortable-list-scenarios.json in Chromium with a real mouse, touch and keyboard. About 90s.
import { runScenarios } from "../scenarios.mjs"

await runScenarios({
  data: new URL("../../../../../apps/docs/test/sortable-list-scenarios.json", import.meta.url),
  files: ["sortable-list.tsx", "sortable-list.vue", "sortable-list.svelte"],
})
