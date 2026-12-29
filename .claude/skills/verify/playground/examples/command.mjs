// Plays apps/docs/test/command-scenarios.json in Chromium with a real mouse, touch, keyboard and composition.
// `node command.mjs vue` runs one framework.
import { runScenarios } from "../scenarios.mjs"

const only = process.argv[2]

await runScenarios({
  data: new URL("../../../../../apps/docs/test/command-scenarios.json", import.meta.url),
  files: ["command.tsx", "command.vue", "command.svelte"].filter(file => !only || file.endsWith(only === "react" ? "tsx" : only)),
})
