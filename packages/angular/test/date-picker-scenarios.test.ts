import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest"

import { DatePicker } from "@/registry/werewolf/angular/ui/date-picker"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger, Portal } from "@/registry/werewolf/angular/ui/dialog"
import data from "../../../apps/docs/test/date-picker-scenarios.json"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { datePickerProps, handleDateChange } from "../../../apps/docs/test/helpers/date-picker-app"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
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
    if (this.dataset?.["slot"] || this.id) return new DOMRect(100, 100, 280, 40)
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

const pickerMarkup = `@let p = props();
<ww-date-picker
  [mode]="p.mode ?? 'single'"
  [value]="controlled.value ? p.value : p.defaultValue"
  (valueChange)="onValue($event)"
  [disabled]="p.disabled"
  [minDate]="p.minDate"
  [maxDate]="p.maxDate"
  [locale]="p.locale"
  [weekStartsOn]="p.weekStartsOn"
  [numberOfMonths]="p.numberOfMonths ?? 1"
  [captionLayout]="p.captionLayout ?? 'dropdown'"
  [rangeStartLabel]="p.rangeStartLabel ?? 'start of range'"
  [rangeEndLabel]="p.rangeEndLabel ?? 'end of range'"
  [placeholder]="p.placeholder ?? 'Pick a date'"
  [modal]="p.modal ?? false"
  [size]="p.size ?? 'md'"
/>`

const template = `<div>
  @if (held.mounted !== false) {
    @if (held.inDialog) {
      <ng-container wwDialog [open]="!!held.dialogOpen" (openChange)="app.change('dialogOpen', $event)">
        <button type="button" wwDialogTrigger id="dialog-trigger">Open dialog</button>
        <ww-dialog-content *wwPortal>
          <h2 wwDialogTitle>Booking</h2>
          <p wwDialogDescription>Choose dates</p>
          ${pickerMarkup}
        </ww-dialog-content>
      </ng-container>
    } @else {
      ${pickerMarkup}
    }
  }
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</div>`

const all = data as unknown as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter(angularPlays) }, ({ props = {} }) => {
  const mounted = mountScenarios([DatePicker, Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, Portal], template, props, {
    controlled: { value: "value" in props },
    props(this: { held: Record<string, unknown> }) {
      return datePickerProps(this.held, props)
    },
    onValue(this: { held: Record<string, unknown> }, value: unknown) {
      handleDateChange(this.held, mounted.app, value)
    },
  })
  return {
    ...mounted,
    destroy: () => {
      mounted.destroy()
      vi.advanceTimersByTime(10)
    },
  }
})
