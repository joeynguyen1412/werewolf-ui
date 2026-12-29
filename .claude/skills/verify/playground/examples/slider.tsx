import { useState } from "react"
import { Slider } from "@/registry/werewolf/ui/slider"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: object; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [props, setProps] = useState<Record<string, unknown>>({ value: [50], ...scene.scenarioProps })
  scene.set = next => setProps(current => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp(next => scene.set(next)))
  const { mounted = true, boxDir, ariaLabelledby, ...held } = props as { mounted?: boolean; boxDir?: "ltr" | "rtl"; ariaLabelledby?: string; orientation?: "horizontal" | "vertical" }
  return (
    <>
      <span id="slider-label">Range</span>
      <button id="prev" type="button">Prev</button>
      {mounted ? (
        <div dir={boxDir} style={{ width: held.orientation === "vertical" ? undefined : 200, height: held.orientation === "vertical" ? 200 : undefined }}>
          <Slider {...(ariaLabelledby ? { "aria-labelledby": ariaLabelledby } : { "aria-label": "Volume" })} {...held} onValueChange={value => app.change("value", value)} />
        </div>
      ) : null}
      <button id="next" type="button">Next</button>
    </>
  )
}
