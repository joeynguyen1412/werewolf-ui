// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest"

import { DatePicker, type DatePickerProps } from "@/registry/werewolf/ui/date-picker"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/registry/werewolf/ui/dialog"
import data from "./date-picker-scenarios.json"
import { datePickerProps, handleDateChange } from "./helpers/date-picker-app"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"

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
  mountReact<Record<string, unknown>>(
    (held, app) => {
      const picker = (
        <DatePicker
          {...(datePickerProps(held, initial) as DatePickerProps)}
          onValueChange={(value: unknown) => handleDateChange(held, app, value)}
        />
      )
      return (
        <div>
          {held.mounted !== false &&
            (held.inDialog ? (
              <Dialog open={Boolean(held.dialogOpen)} onOpenChange={(open) => app.change("dialogOpen", open)}>
                <DialogTrigger id="dialog-trigger">Open dialog</DialogTrigger>
                <DialogContent>
                  <DialogTitle>Booking</DialogTitle>
                  <DialogDescription>Choose dates</DialogDescription>
                  {picker}
                </DialogContent>
              </Dialog>
            ) : (
              picker
            ))}
          <button type="button" id="next">
            Next
          </button>
          <p id="outside">Outside</p>
        </div>
      )
    },
    initial,
  ),
)
