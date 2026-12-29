// Plays apps/docs/test/tree-scenarios.json in Chromium with a real mouse, keyboard and Tab navigation.
// `node tree.mjs vue` runs one framework.
import { runScenarios } from "../scenarios.mjs"

const only = process.argv[2]

await runScenarios({
  data: new URL("../../../../../apps/docs/test/tree-scenarios.json", import.meta.url),
  files: ["tree.tsx", "tree.vue", "tree.svelte"].filter(file => !only || file.endsWith(only === "react" ? "tsx" : only)),
})
