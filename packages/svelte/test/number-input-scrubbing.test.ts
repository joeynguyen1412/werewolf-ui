import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/number-input-scrubbing-scenarios.json"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

scenarioTests(data as ScenarioData, ({ props }) =>
  mountScenarios(
    ui("number-input", "NumberInput"),
    `{#if held.mounted !== false}<div dir={held.boxDir}><NumberInput {...held} bind:value={() => held.value, () => {}} onValueChange={(value) => app.change("value", value, held.cap)} /></div>{/if}`,
    { ...props },
  ))
