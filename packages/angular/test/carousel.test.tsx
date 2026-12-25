import { describe, test } from "vitest"

import { Carousel as RCarousel } from "@/registry/werewolf/ui/carousel"
import { sameAsReact } from "./helpers/from-react"

const reactSlides = ["One", "Two", "Three"].map((text) => <img key={text} alt={text} src={`/${text}.png`} />)

describe("Carousel", () => {
  test("looping, second slide", async () => {
    await sameAsReact(<RCarousel label="Photos" defaultIndex={1} labels={{ next: "Tiếp" }}>{reactSlides}</RCarousel>)
  })

  test("no loop at the start, no step buttons, and one slide", async () => {
    await sameAsReact(<RCarousel label="Photos" loop={false}>{reactSlides}</RCarousel>)
    await sameAsReact(<RCarousel label="Photos" showStepButtons={false}>
        <img alt="One" src="/One.png" />
      </RCarousel>)
  })
})
