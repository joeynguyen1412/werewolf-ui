import { useState } from "react"
import { Calendar, type CalendarProps } from "@/registry/werewolf/ui/calendar"
import { calendarProps, handleDateChange } from "../../../../../apps/docs/test/helpers/date-picker-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: Record<string, unknown>; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<Record<string, unknown>>(initial)
  scene.set = (next) => setHeld((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  return (
    <div>
      <style>{'[data-slot="calendar"] * { animation: none !important; transition: none !important }'}</style>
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
      <p id="outside" style={{ marginTop: 320 }}>
        Outside
      </p>
    </div>
  )
}
