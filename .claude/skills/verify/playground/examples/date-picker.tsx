import { useState } from "react"
import { DatePicker, type DatePickerProps } from "@/registry/werewolf/ui/date-picker"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/registry/werewolf/ui/dialog"
import { datePickerProps, handleDateChange } from "../../../../../apps/docs/test/helpers/date-picker-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: Record<string, unknown>; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<Record<string, unknown>>(initial)
  scene.set = (next) => setHeld((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  const picker = (
    <DatePicker
      {...(datePickerProps(held, initial) as DatePickerProps)}
      onValueChange={(value: unknown) => handleDateChange(held, app, value)}
    />
  )
  return (
    <div>
      <style>{'[data-slot="popover-content"], [data-slot="dialog-content"], [data-slot="calendar"] * { animation: none !important; transition: none !important }'}</style>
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
      <p id="outside" style={{ marginTop: 320 }}>
        Outside
      </p>
    </div>
  )
}
