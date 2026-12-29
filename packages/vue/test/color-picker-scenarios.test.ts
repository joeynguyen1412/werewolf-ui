import { afterEach, beforeAll, beforeEach } from "vitest"
import { h } from "vue"

import { ColorPicker } from "@/registry/werewolf/vue/ui/color-picker"
import data from "../../../apps/docs/test/color-picker-scenarios.json"
import { colorPickerProps, handleColorChange } from "../../../apps/docs/test/helpers/color-picker-app"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountVue } from "./helpers/scenarios"

beforeAll(() => {
  const Observer = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver ??= Observer as unknown as typeof ResizeObserver
  globalThis.IntersectionObserver ??= Observer as unknown as typeof IntersectionObserver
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

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) =>
  mountVue(
    (held, app) =>
      h("form", { onSubmit: (event: Event) => event.preventDefault() }, [
        h("button", { type: "reset" }, "Reset"),
        held.mounted === false
          ? null
          : h(ColorPicker, {
              ariaLabel: "Accent color",
              ...colorPickerProps(held, initial),
              "onUpdate:value": (value: string | undefined) => { if (value !== undefined) handleColorChange(held, app, value) },
              onCommit: (value: string) => app.change("commit", value),
              "onUpdate:open": (open: boolean | undefined) => app.change("open", Boolean(open)),
            }),
        h("button", { type: "button", id: "next" }, "Next"),
        h("p", { id: "outside" }, "Outside"),
      ]),
    initial,
  ),
)
