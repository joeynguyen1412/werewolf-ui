import { useState } from "react"
import { OtpInput, type OtpInputProps } from "@/registry/werewolf/ui/otp-input"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

type SceneProps = Omit<OtpInputProps, "onValueChange" | "onComplete"> & {
  mounted?: boolean
  tick?: number
}

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: SceneProps; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const [held, setHeld] = useState<SceneProps>(initial)
  const [submits, setSubmits] = useState<string[]>([])
  scene.set = (next) => setHeld((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  const controlled = "value" in initial
  const { mounted: _m, tick: _t, value, defaultValue, ...rest } = held

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const code = String(new FormData(event.currentTarget).get(held.name ?? "code") ?? "")
        setSubmits((prev) => [...prev, code])
      }}
    >
      <button type="button" id="prev">Prev</button>
      {held.mounted !== false && (
        <OtpInput
          aria-label="Code"
          {...rest}
          {...(controlled ? { value: value ?? "" } : { defaultValue })}
          onValueChange={(next) => app.change("value", next)}
          onComplete={(code) => app.change("complete", code)}
        />
      )}
      <button type="button" id="next">Next</button>
      <button type="submit" id="submit">Submit</button>
      <output id="submits">{JSON.stringify(submits)}</output>
      <p id="outside" style={{ marginTop: 120 }}>Outside</p>
    </form>
  )
}
