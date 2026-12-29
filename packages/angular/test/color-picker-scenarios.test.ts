import { afterEach, beforeAll, beforeEach, vi } from "vitest"

import { ColorPicker } from "@/registry/werewolf/angular/ui/color-picker"
import data from "../../../apps/docs/test/color-picker-scenarios.json"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { handleColorChange } from "../../../apps/docs/test/helpers/color-picker-app"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountScenarios } from "./helpers/scenarios"

beforeAll(() => {
  const rect = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function () {
    if (this.matches('[data-slot="color-picker-area"]')) return new DOMRect(100, 100, 200, 120)
    if (this.matches('[data-slot="color-picker-hue"]')) return new DOMRect(100, 230, 200, 12)
    return rect.call(this)
  }
})

beforeEach(() => {
  window.innerWidth = 1024
})

afterEach(() => {
  document.body.innerHTML = ""
})

const template = `<form (submit)="$event.preventDefault()">
  <button type="reset">Reset</button>
  @if (held.mounted !== false) {
    <ww-color-picker
      aria-label="Accent color"
      [value]="controlled.value ? held.value : held.defaultValue"
      (valueChange)="onValue($event)"
      (valueCommit)="app.change('commit', $event)"
      [open]="controlled.open ? held.open : (held.defaultOpen ?? false)"
      (openChange)="app.change('open', $event)"
      [disabled]="held.disabled ?? false"
      [invalid]="held.invalid ?? false"
      [name]="held.name"
      [swatches]="held.swatches ?? []"
      [hexError]="held.hexError"
      [variant]="held.variant ?? 'input'"
    />
  }
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</form>`

const all = data as unknown as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter(angularPlays) }, ({ props = {} }) => {
  const mounted = mountScenarios([ColorPicker], template, props, {
    controlled: { value: "value" in props, open: "open" in props },
    onValue(this: { held: Record<string, unknown> }, value: string | undefined) {
      if (value !== undefined) handleColorChange(this.held, mounted.app, value)
    },
  })
  return {
    ...mounted,
    destroy: () => {
      mounted.destroy()
      // Angular's change-detection scheduler and useFocusScope schedule 0ms/rAF callbacks cleared within 1ms.
      vi.advanceTimersByTime(1)
    },
  }
})
