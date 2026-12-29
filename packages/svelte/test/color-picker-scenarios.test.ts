import { afterEach, beforeAll, beforeEach } from "vitest"

import data from "../../../apps/docs/test/color-picker-scenarios.json"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  const rect = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function () {
    if (this.matches('[data-slot="color-picker-area"]')) return new DOMRect(100, 100, 200, 120)
    if (this.matches('[data-slot="color-picker-hue"]')) return new DOMRect(100, 230, 200, 12)
    if (this.matches('[data-slot="color-picker-content"]')) return new DOMRect(500, 500, 288, 300)
    return rect.call(this)
  }
})

beforeEach(() => {
  window.innerWidth = 1024
})

afterEach(() => {
  document.body.innerHTML = ""
})

const imports = [
  ui("color-picker", "ColorPicker"),
  'import { colorPickerProps, handleColorChange } from "../../../../apps/docs/test/helpers/color-picker-app"',
]
const markup = `
<form onsubmit={(event) => event.preventDefault()}>
  <button type="reset">Reset</button>
  {#if held.mounted !== false}
    {@const { value: _value, open: _open, ...passed } = colorPickerProps(held, initial)}
    <ColorPicker
      aria-label="Accent color"
      {...passed}
      bind:value={() => ("value" in initial ? (held.value ?? undefined) : held.ownValue), (next) => { if (!("value" in initial)) held.ownValue = next }}
      bind:open={() => ("open" in initial ? held.open : held.ownOpen), (next) => { if (!("open" in initial)) held.ownOpen = next }}
      onValueChange={(value) => handleColorChange(held, app, value)}
      onValueCommit={(value) => app.change("commit", value)}
      onOpenChange={(open) => app.change("open", open)}
    />
  {/if}
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</form>
`

scenarioTests(data as unknown as ScenarioData, ({ props = {} }) => mountScenarios(imports, markup, props))
