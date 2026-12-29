import { afterAll, afterEach, beforeAll, beforeEach } from "vitest"

import data from "../../../apps/docs/test/date-picker-scenarios.json"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

let originalRect: typeof HTMLElement.prototype.getBoundingClientRect
let originalRects: typeof HTMLElement.prototype.getClientRects

beforeAll(() => {
  const Observer = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver ??= Observer as unknown as typeof ResizeObserver
  globalThis.IntersectionObserver ??= Observer as unknown as typeof IntersectionObserver
  Element.prototype.scrollIntoView ??= () => {}
  originalRect = HTMLElement.prototype.getBoundingClientRect
  originalRects = HTMLElement.prototype.getClientRects
  HTMLElement.prototype.getBoundingClientRect = function () {
    if (this.dataset?.slot || this.id) return new DOMRect(100, 100, 280, 40)
    return originalRect.call(this)
  }
  HTMLElement.prototype.getClientRects = function () {
    if (!this.isConnected) return [] as unknown as DOMRectList
    return [this.getBoundingClientRect()] as unknown as DOMRectList
  }
})

afterAll(() => {
  HTMLElement.prototype.getBoundingClientRect = originalRect
  HTMLElement.prototype.getClientRects = originalRects
})

beforeEach(() => {
  window.innerWidth = 1024
})

afterEach(() => {
  document.body.innerHTML = ""
})

const imports = [
  ui("date-picker", "DatePicker"),
  ui("dialog", "Dialog", "DialogTrigger", "DialogContent", "DialogTitle", "DialogDescription"),
  'import { datePickerProps, handleDateChange } from "../../../../apps/docs/test/helpers/date-picker-app"',
]
const markup = `
<div>
  {#if held.mounted !== false}
    {@const { value: _value, ...passed } = datePickerProps(held, initial)}
    {#if held.inDialog}
      <Dialog open={Boolean(held.dialogOpen)} onOpenChange={(open) => app.change("dialogOpen", open)}>
        <DialogTrigger id="dialog-trigger">Open dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>Booking</DialogTitle>
          <DialogDescription>Choose dates</DialogDescription>
          {#if "value" in initial}
            <DatePicker
              {...passed}
              bind:value={() => datePickerProps(held, initial).value, () => {}}
              onValueChange={(value) => handleDateChange(held, app, value)}
            />
          {:else}
            <DatePicker
              {...passed}
              onValueChange={(value) => handleDateChange(held, app, value)}
            />
          {/if}
        </DialogContent>
      </Dialog>
    {:else if "value" in initial}
      <DatePicker
        {...passed}
        bind:value={() => datePickerProps(held, initial).value, () => {}}
        onValueChange={(value) => handleDateChange(held, app, value)}
      />
    {:else}
      <DatePicker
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
