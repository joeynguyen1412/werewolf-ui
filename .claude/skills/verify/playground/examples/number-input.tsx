import { useState } from "react"
import { NumberInput } from "@/registry/werewolf/ui/number-input"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: object; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [props, setProps] = useState<Record<string, unknown>>({ value: 0, ...scene.scenarioProps })
  scene.set = next => setProps(current => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp(next => scene.set(next)))
  const { cap, mounted = true, boxDir, ...held } = props as { cap?: number; mounted?: boolean; boxDir?: string }
  return mounted ? <div dir={boxDir}><NumberInput {...held} onValueChange={value => app.change("value", value, cap)} /></div> : null
}
