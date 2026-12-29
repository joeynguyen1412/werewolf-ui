import { h } from "vue"

import { Slider } from "@/registry/werewolf/vue/ui/slider"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import { stubSliderLayout } from "../../../apps/docs/test/helpers/slider-layout"
import data from "../../../apps/docs/test/slider-scenarios.json"
import { mountVue } from "./helpers/scenarios"

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver

scenarioTests(data as ScenarioData, ({ props }) => {
  const restore = stubSliderLayout()
  const field = mountVue((held, app) => {
    const { mounted = true, boxDir, ariaLabelledby, ...sliderProps } = held as {
      mounted?: boolean
      boxDir?: string
      ariaLabelledby?: string
      orientation?: "horizontal" | "vertical"
    }
    return [
      h("span", { id: "slider-label" }, "Range"),
      h("button", { id: "prev", type: "button" }, "Prev"),
      mounted
        ? h(
            "div",
            {
              dir: boxDir,
              style: {
                width: sliderProps.orientation === "vertical" ? undefined : "200px",
                height: sliderProps.orientation === "vertical" ? "200px" : undefined,
              },
            },
            [
              h(Slider, {
                ...(ariaLabelledby ? { ariaLabelledby } : { ariaLabel: "Volume" }),
                ...(sliderProps as Record<string, unknown>),
                "onUpdate:value": (value: number[] | undefined) => app.change("value", value),
              }),
            ],
          )
        : null,
      h("button", { id: "next", type: "button" }, "Next"),
    ]
  }, { value: [50], ...props })
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
