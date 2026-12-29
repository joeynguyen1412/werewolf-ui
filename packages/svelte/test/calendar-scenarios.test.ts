import { afterEach, beforeEach } from "vitest"

import data from "../../../apps/docs/test/calendar-scenarios.json"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

beforeEach(() => {
  window.innerWidth = 1024
})

afterEach(() => {
  document.body.innerHTML = ""
})

const imports = [
  ui("calendar", "Calendar"),
  'import { calendarProps, handleDateChange } from "../../../../apps/docs/test/helpers/date-picker-app"',
]
const markup = `
<div>
  <button type="button" id="prev">Prev</button>
  {#if held.mounted !== false}
    {@const { value: _value, ...passed } = calendarProps(held, initial)}
    {#if "value" in initial}
      <Calendar
        {...passed}
        bind:value={() => calendarProps(held, initial).value, () => {}}
        onValueChange={(value) => handleDateChange(held, app, value)}
      />
    {:else}
      <Calendar
        {...passed}
        onValueChange={(value) => handleDateChange(held, app, value)}
      />
    {/if}
  {/if}
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</div>
`

scenarioTests(data as unknown as ScenarioData, ({ props = {} }) => mountScenarios(imports, markup, props))
