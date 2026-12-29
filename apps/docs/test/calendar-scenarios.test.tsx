// @vitest-environment jsdom
import { afterEach, beforeEach } from "vitest"

import { Calendar, type CalendarProps } from "@/registry/werewolf/ui/calendar"
import data from "./calendar-scenarios.json"
import { calendarProps, handleDateChange } from "./helpers/date-picker-app"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"

beforeEach(() => {
  window.innerWidth = 1024
})

afterEach(() => {
  document.body.innerHTML = ""
})

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) =>
  mountReact<Record<string, unknown>>(
    (held, app) => (
      <div>
        <button type="button" id="prev">
          Prev
        </button>
        {held.mounted !== false && (
          <Calendar
            {...(calendarProps(held, initial) as CalendarProps)}
            onValueChange={(value: unknown) => handleDateChange(held, app, value)}
          />
        )}
        <button type="button" id="next">
          Next
        </button>
        <p id="outside">Outside</p>
      </div>
    ),
    initial,
  ),
)
