// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach } from "vitest"

import { ColorPicker } from "@/registry/werewolf/ui/color-picker"
import data from "./color-picker-scenarios.json"
import { colorPickerProps, handleColorChange } from "./helpers/color-picker-app"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"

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
  mountReact<Record<string, unknown>>(
    (held, app) => (
      <form onSubmit={(event) => event.preventDefault()}>
        <button type="reset">Reset</button>
        {held.mounted !== false && (
          <ColorPicker
            aria-label="Accent color"
            {...colorPickerProps(held, initial)}
            onValueChange={(value) => handleColorChange(held, app, value)}
            onValueCommit={(value) => app.change("commit", value)}
            onOpenChange={(open) => app.change("open", open)}
          />
        )}
        <button type="button" id="next">
          Next
        </button>
        <p id="outside">Outside</p>
      </form>
    ),
    initial,
  ),
)
