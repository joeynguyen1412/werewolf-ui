import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import { Carousel as RCarousel } from "@/registry/werewolf/ui/carousel"
import { Carousel as VCarousel } from "@/registry/werewolf/vue/ui/carousel"
import { expectParity } from "./helpers/parity"

const vueSlides = () => ["One", "Two", "Three"].map((text) => h("img", { alt: text, src: `/${text}.png` }))

describe("Carousel", () => {
  test("looping, second slide", async () => {
    await expectParity(
      <RCarousel label="Photos" defaultIndex={1} labels={{ next: "Tiếp" }}>
        {["One", "Two", "Three"].map((text) => (
          <img key={text} alt={text} src={`/${text}.png`} />
        ))}
      </RCarousel>,
      VCarousel,
      { label: "Photos", defaultIndex: 1, labels: { next: "Tiếp" } },
      { default: vueSlides },
    )
  })

  test("no loop at the start, no step buttons, and one slide", async () => {
    await expectParity(
      <RCarousel label="Photos" loop={false}>
        {["One", "Two", "Three"].map((text) => (
          <img key={text} alt={text} src={`/${text}.png`} />
        ))}
      </RCarousel>,
      VCarousel,
      { label: "Photos", loop: false },
      { default: vueSlides },
    )
    await expectParity(
      <RCarousel label="Photos" showStepButtons={false}>
        <img alt="One" src="/One.png" />
      </RCarousel>,
      VCarousel,
      { label: "Photos", showStepButtons: false },
      { default: () => [h("img", { alt: "One", src: "/One.png" })] },
    )
  })

  test("buttons, indicators and keys move the slide", async () => {
    const wrapper = mount(VCarousel, { props: { label: "Photos" }, slots: { default: vueSlides }, attachTo: document.body })
    const current = () => wrapper.findAll('[data-slot="carousel-indicator"]').findIndex((dot) => dot.attributes("aria-current") === "true")
    await wrapper.find('[data-slot="carousel-next"]').trigger("click")
    expect(current()).toBe(1)
    expect(wrapper.emitted("update:index")).toEqual([[1]])
    await wrapper.find('[data-slot="carousel"]').trigger("keydown", { key: "End" })
    expect(current()).toBe(2)
    await wrapper.find('[data-slot="carousel"]').trigger("keydown", { key: "ArrowRight" })
    expect(current()).toBe(0)
    await wrapper.findAll('[data-slot="carousel-indicator"]')[2].trigger("click")
    expect(current()).toBe(2)
    expect(wrapper.find('[data-slot="carousel-track"]').attributes("style")).toContain("translate3d(-200%, 0, 0)")
    wrapper.unmount()
  })
})
