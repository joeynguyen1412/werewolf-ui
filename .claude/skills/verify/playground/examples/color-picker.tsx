import { useState } from "react"
import { ColorPicker } from "@/registry/werewolf/ui/color-picker"
import { colorPickerProps, handleColorChange } from "../../../../../apps/docs/test/helpers/color-picker-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: Record<string, unknown>; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<Record<string, unknown>>(initial)
  scene.set = (next) => setHeld((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <style>{'[data-slot="color-picker-content"] { animation: none !important; transition: none !important }'}</style>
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
      <p id="outside" style={{ marginTop: 320 }}>
        Outside
      </p>
    </form>
  )
}
