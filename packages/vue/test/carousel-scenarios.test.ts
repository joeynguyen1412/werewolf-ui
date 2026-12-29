import { h } from "vue"

import { Carousel } from "@/registry/werewolf/vue/ui/carousel"
import { stubCarouselLayout } from "../../../apps/docs/test/helpers/carousel-layout"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/carousel-scenarios.json"
import { mountVue } from "./helpers/scenarios"

scenarioTests(data as ScenarioData, ({ props: initial = {} }) => {
  const restore = stubCarouselLayout()
  const controlled = "index" in initial
  const field = mountVue((held, app) => {
    const {
      mounted = true,
      width = 400,
      boxDir,
      slides = ["One", "Two", "Three"],
      index,
      slideAction: _slideAction,
      ...carouselProps
    } = held as {
      mounted?: boolean
      width?: number
      boxDir?: "ltr" | "rtl"
      slides?: string[]
      index?: number
      slideAction?: number
    }
    return [
      h("button", { id: "before", type: "button" }, "Before"),
      mounted
        ? h("div", { "data-carousel-box": "", dir: boxDir, style: { width: `${width}px` } }, [
            h(
              Carousel,
              {
                label: "Places",
                ...(carouselProps as Record<string, unknown>),
                ...(controlled ? { index } : {}),
                "onUpdate:index": (value: number | undefined) => {
                  if (value !== undefined) app.change("index", value)
                },
              },
              {
                default: () =>
                  slides.map((name, i) =>
                    h("div", { key: name }, [
                      h("span", name),
                      h(
                        "button",
                        { type: "button", id: `slide-${i}-btn`, onClick: () => app.change("slideAction", i) },
                        `Action ${name}`,
                      ),
                      i === 0 ? h("input", { id: "slide-0-input", "aria-label": "Slide 1 note", value: "abc" }) : null,
                    ]),
                  ),
              },
            ),
          ])
        : null,
      h("button", { id: "after", type: "button" }, "After"),
    ]
  }, { ...initial })
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
