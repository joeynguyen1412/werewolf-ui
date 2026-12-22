import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Carousel as RCarousel } from "@/registry/werewolf/ui/carousel"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const carousel = sv(
  ui("carousel", "Carousel"),
  `<Carousel {...p}>{#snippet children(text)}<img alt={text} src={\`/\${text}.png\`} />{/snippet}</Carousel>`,
  "let p = $props()",
)
const photos = ["One", "Two", "Three"]
const reactSlides = photos.map((text) => <img key={text} alt={text} src={`/${text}.png`} />)

describe("Carousel", () => {
  test("looping, second slide", async () => {
    await expectParity(<RCarousel label="Photos" defaultIndex={1} labels={{ next: "Tiếp" }}>{reactSlides}</RCarousel>, carousel, {
      props: { label: "Photos", defaultIndex: 1, labels: { next: "Tiếp" }, items: photos },
    })
  })

  test("no loop at the start, no step buttons, and one slide given as a snippet", async () => {
    await expectParity(<RCarousel label="Photos" loop={false}>{reactSlides}</RCarousel>, carousel, { props: { label: "Photos", loop: false, items: photos } })
    await expectParity(
      <RCarousel label="Photos" showStepButtons={false}>
        <img alt="One" src="/One.png" />
      </RCarousel>,
      sv(ui("carousel", "Carousel"), `{#snippet one()}<img alt="One" src="/One.png" />{/snippet}<Carousel label="Photos" showStepButtons={false} slides={[one]} />`),
    )
  })

  test("buttons, indicators and keys move the slide", async () => {
    const changes: number[] = []
    const { host, destroy } = await mountSvelte(carousel, { label: "Photos", items: photos, onIndexChange: (i: number) => changes.push(i) })
    const current = () => [...host.querySelectorAll('[data-slot="carousel-indicator"]')].findIndex((dot) => dot.getAttribute("aria-current") === "true")
    const key = (name: string) => {
      host.querySelector('[data-slot="carousel"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
      flushSync()
    }
    host.querySelector<HTMLButtonElement>('[data-slot="carousel-next"]')!.click()
    flushSync()
    expect(current()).toBe(1)
    expect(changes).toEqual([1])
    key("End")
    expect(current()).toBe(2)
    key("ArrowRight")
    expect(current()).toBe(0)
    host.querySelectorAll<HTMLButtonElement>('[data-slot="carousel-indicator"]')[2].click()
    flushSync()
    expect(current()).toBe(2)
    expect(host.querySelector('[data-slot="carousel-track"]')!.getAttribute("style")).toContain("translate3d(-200%, 0, 0)")
    destroy()
  })
})
