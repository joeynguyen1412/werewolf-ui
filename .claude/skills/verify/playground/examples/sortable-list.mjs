// Plays apps/docs/test/sortable-list-scenarios.json in Chromium with a real mouse, touch and keyboard. About 90s.
import { runScenarios } from "../scenarios.mjs"

const only = process.argv[2]

await runScenarios({
  data: new URL("../../../../../apps/docs/test/sortable-list-scenarios.json", import.meta.url),
  files: ["sortable-list.tsx", "sortable-list.vue", "sortable-list.svelte", "sortable-list.ts"].filter(
    file => !only || file.endsWith(`.${only === "react" ? "tsx" : only === "angular" ? "ts" : only}`),
  ),
})
