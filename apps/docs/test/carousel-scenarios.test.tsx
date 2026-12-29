// @vitest-environment jsdom
import { Carousel, type CarouselProps } from "@/registry/werewolf/ui/carousel"
import { stubCarouselLayout } from "./helpers/carousel-layout"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import data from "./carousel-scenarios.json"

type Held = Partial<CarouselProps> & {
  mounted?: boolean
  width?: number
  boxDir?: "ltr" | "rtl"
  slides?: string[]
  slideAction?: number
}

scenarioTests(data as ScenarioData, ({ props: initial = {} }) => {
  const restore = stubCarouselLayout()
  const controlled = "index" in initial
  const field = mountReact<Held>(
    ({ mounted = true, width = 400, boxDir, slides = ["One", "Two", "Three"], slideAction: _slideAction, index, ...held }, app) => (
      <>
        <button id="before" type="button">Before</button>
        {mounted && (
          <div data-carousel-box="" dir={boxDir} style={{ width }}>
            <Carousel
              label="Places"
              {...held}
              {...(controlled ? { index } : {})}
              onIndexChange={(value) => app.change("index", value)}
            >
              {slides.map((name, i) => (
                <div key={name}>
                  <span>{name}</span>
                  <button type="button" id={`slide-${i}-btn`} onClick={() => app.change("slideAction", i)}>
                    Action {name}
                  </button>
                  {i === 0 && <input id="slide-0-input" aria-label="Slide 1 note" defaultValue="abc" />}
                </div>
              ))}
            </Carousel>
          </div>
        )}
        <button id="after" type="button">After</button>
      </>
    ),
    { ...(initial as Held) },
  )
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
