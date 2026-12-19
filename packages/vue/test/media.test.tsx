import { describe, expect, test } from "vitest"
import { nextTick } from "vue"
import { mount } from "@vue/test-utils"

import { Image as RImage } from "@/registry/werewolf/ui/image"
import { Citation as RCitation } from "@/registry/werewolf/ui/citation"
import { Image as VImage } from "@/registry/werewolf/vue/ui/image"
import { Citation as VCitation } from "@/registry/werewolf/vue/ui/citation"
import { expectClientParity, expectParity } from "./helpers/parity"

describe("Image", () => {
  for (const ratio of [undefined, "16:9", 1.5] as const)
    for (const radius of ["auto", "full"] as const)
      test(`ratio ${ratio ?? "none"}, ${radius}`, async () => {
        const props = { src: "/photo.jpg", alt: "A lake", placeholderSrc: "data:image/png;base64,AAAA", ratio, radius }
        await expectParity(<RImage {...props} />, VImage, props)
      })
  test("with no src the frame carries the name", async () => {
    await expectParity(<RImage alt="A lake" ratio="1:1" />, VImage, { alt: "A lake", ratio: "1:1" })
  })
  test("fades in once loaded", async () => {
    const wrapper = mount(VImage, { props: { src: "/photo.jpg", alt: "" } })
    expect(wrapper.get('[data-slot="image"]').attributes("data-status")).toBe("loading")
    await wrapper.get('[data-slot="image-full"]').trigger("load")
    await nextTick()
    expect(wrapper.get('[data-slot="image"]').attributes("data-status")).toBe("loaded")
    expect(wrapper.get('[data-slot="image-full"]').attributes("data-loaded")).toBe("")
    expect(wrapper.emitted("load")).toHaveLength(1)
  })
})

// Placement and ids are each primitive's own; the panel is named by the source's title in both.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|data-dismissable-layer|dir|data-side|data-align|style|aria-controls)$/

describe("Citation", () => {
  for (const [index, showDomain] of [[1, false], [2, true], [undefined, false]] as const)
    test(`index ${index ?? "none"}${showDomain ? ", with domain" : ""}`, async () => {
      const props = { index, showDomain, title: "Design tokens", href: "https://www.example.com/tokens", snippet: "Tokens name every decision." }
      await expectParity(<RCitation {...props} />, VCitation, props)
    })
  test("open", async () => {
    const props = { index: 1, title: "Design tokens", href: "javascript:alert(1)", domain: "example.com", snippet: "Tokens name every decision.", open: true }
    await expectClientParity(<RCitation {...props} />, VCitation, props, {}, { ignore: IGNORE })
  })
})
