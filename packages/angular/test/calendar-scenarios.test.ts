import { afterEach, beforeEach, vi } from "vitest"

import { Calendar } from "@/registry/werewolf/angular/ui/calendar"
import data from "../../../apps/docs/test/calendar-scenarios.json"
import { angularPlays } from "../../../apps/docs/test/helpers/angular-scenarios"
import { calendarProps, handleDateChange } from "../../../apps/docs/test/helpers/date-picker-app"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { mountScenarios } from "./helpers/scenarios"

beforeEach(() => {
  window.innerWidth = 1024
})

afterEach(() => {
  document.body.innerHTML = ""
})

const template = `<div>
  <button type="button" id="prev">Prev</button>
  @if (held.mounted !== false) {
    @let p = props();
    <ww-calendar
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
    />
  }
  <button type="button" id="next">Next</button>
  <p id="outside">Outside</p>
</div>`

const all = data as unknown as ScenarioData
scenarioTests({ ...all, scenarios: all.scenarios.filter(angularPlays) }, ({ props = {} }) => {
  const mounted = mountScenarios([Calendar], template, props, {
    controlled: { value: "value" in props },
    props(this: { held: Record<string, unknown> }) {
      return calendarProps(this.held, props)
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
