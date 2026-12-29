import { useState } from "react"
import { Carousel } from "@/registry/werewolf/ui/carousel"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

type CarouselSceneProps = {
  mounted?: boolean
  width?: number
  boxDir?: "ltr" | "rtl"
  slides?: string[]
  index?: number
  defaultIndex?: number
  loop?: boolean
  showStepButtons?: boolean
}

export default function Scene() {
  const scene = window as unknown as {
    scenarioProps?: CarouselSceneProps
    scenarioApp?: ReturnType<typeof createScenarioApp>
    set: (props: object) => void
  }
  const [initial] = useState(() => scene.scenarioProps ?? {})
  const controlled = "index" in initial
  const [props, setProps] = useState<CarouselSceneProps>(initial)
  scene.set = (next) => setProps((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  const { mounted = true, width = 400, boxDir, slides = ["One", "Two", "Three"], index, defaultIndex, loop, showStepButtons } = props

  return (
    <>
      <button id="before" type="button">Before</button>
      {mounted && (
        <div data-carousel-box="" dir={boxDir} style={{ width }}>
          <Carousel
            label="Places"
            {...(controlled ? { index } : { defaultIndex })}
            loop={loop}
            showStepButtons={showStepButtons}
            onIndexChange={(value) => app.change("index", value)}
          >
            {slides.map((name, i) => (
              <div key={name} className="flex h-48 flex-col items-center justify-center gap-sm bg-background-raised p-md">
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
  )
}
