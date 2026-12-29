// @vitest-environment jsdom
import { Slider, type SliderProps } from "@/registry/werewolf/ui/slider"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import { stubSliderLayout } from "./helpers/slider-layout"
import data from "./slider-scenarios.json"

type Held = Partial<SliderProps> & { mounted?: boolean; boxDir?: "ltr" | "rtl"; ariaLabelledby?: string }

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

scenarioTests(data as ScenarioData, ({ props }) => {
  const restore = stubSliderLayout()
  const field = mountReact<Held>(
    ({ mounted = true, boxDir, ariaLabelledby, ...held }, app) => (
      <>
        <span id="slider-label">Range</span>
        <button id="prev" type="button">Prev</button>
        {mounted && (
          <div
            dir={boxDir}
            style={{
              width: held.orientation === "vertical" ? undefined : 200,
              height: held.orientation === "vertical" ? 200 : undefined,
            }}
          >
            <Slider
              {...(ariaLabelledby ? { "aria-labelledby": ariaLabelledby } : { "aria-label": "Volume" })}
              {...held}
              onValueChange={value => app.change("value", value)}
            />
          </div>
        )}
        <button id="next" type="button">Next</button>
      </>
    ),
    { value: [50], ...(props as Held) },
  )
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
