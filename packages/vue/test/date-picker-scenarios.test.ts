import { afterAll, afterEach, beforeAll, beforeEach } from "vitest"
import { h } from "vue"

import { DatePicker } from "@/registry/werewolf/vue/ui/date-picker"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/registry/werewolf/vue/ui/dialog"
import data from "../../../apps/docs/test/date-picker-scenarios.json"
import { datePickerProps, handleDateChange } from "../../../apps/docs/test/helpers/date-picker-app"
import { scenarioTests, type Field, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountVue } from "./helpers/scenarios"

// Popover content in Reka UI mounts and focuses on a real timer when opening.
const realTimeout = window.setTimeout.bind(window)
function mountDrawn(...args: Parameters<typeof mountVue>): Field {
  const field = mountVue(...args)
  return {
    ...field,
    flush: async (run) => {
      await field.flush(run)
      await new Promise((resolve) => realTimeout(resolve, 20))
    },
  }
}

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

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) =>
  mountDrawn((held, app) => {
    const picker = h(DatePicker, {
      ...datePickerProps(held, initial),
      "onUpdate:value": (value: unknown) => handleDateChange(held, app, value),
    })
    return h("div", [
      held.mounted === false
        ? null
        : held.inDialog
          ? h(
              Dialog,
              {
                open: Boolean(held.dialogOpen),
                "onUpdate:open": (open: boolean | undefined) => app.change("dialogOpen", Boolean(open)),
              },
              () => [
                h(DialogTrigger, { id: "dialog-trigger" }, () => "Open dialog"),
                h(DialogContent, null, () => [
                  h(DialogTitle, null, () => "Booking"),
                  h(DialogDescription, null, () => "Choose dates"),
                  picker,
                ]),
              ],
            )
          : picker,
      h("button", { type: "button", id: "next" }, "Next"),
      h("p", { id: "outside" }, "Outside"),
    ])
  }, initial),
)
