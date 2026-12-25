import { scenarioTests } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/number-input-editing-scenarios.json"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

scenarioTests(data, ({ props }) =>
  mountScenarios(
    ui("number-input", "NumberInput"),
    `<NumberInput {...held} bind:value={() => held.value, () => {}} onValueChange={(value) => app.change("value", value, held.cap)} />`,
    { value: 0, ...props },
  ))
