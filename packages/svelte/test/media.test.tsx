import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Citation as RCitation } from "@/registry/werewolf/ui/citation"
import { Image as RImage } from "@/registry/werewolf/ui/image"
import { expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const image = sv(ui("image", "Image"), "<Image {...p} />", "let p = $props()")
const citation = sv(ui("citation", "Citation"), "<Citation {...p} />", "let p = $props()")

describe("Image", () => {
  for (const ratio of [undefined, "16:9", 1.5] as const)
    for (const radius of ["auto", "full"] as const)
      test(`ratio ${ratio ?? "none"}, ${radius}`, async () => {
        const props = { src: "/photo.jpg", alt: "A lake", placeholderSrc: "data:image/png;base64,AAAA", ratio, radius }
        await expectParity(<RImage {...props} />, image, { props })
      })
  test("with no src the frame carries the name", async () => {
    await expectParity(<RImage alt="A lake" ratio="1:1" />, image, { props: { alt: "A lake", ratio: "1:1" } })
  })
  test("fades in once loaded", async () => {
    let loads = 0
    const { host, destroy } = await mountSvelte(image, { src: "/photo.jpg", alt: "", onload: () => loads++ })
    expect(host.querySelector('[data-slot="image"]')!.getAttribute("data-status")).toBe("loading")
    host.querySelector('[data-slot="image-full"]')!.dispatchEvent(new Event("load"))
    flushSync()
    expect(host.querySelector('[data-slot="image"]')!.getAttribute("data-status")).toBe("loaded")
    expect(host.querySelector('[data-slot="image-full"]')!.getAttribute("data-loaded")).toBe("")
    expect(loads).toBe(1)
    destroy()
  })
})

// Placement and ids are each primitive's own; the panel is named by the source's title in both.
const IGNORE = /^(?:tabindex|data-aria-hidden|aria-hidden|data-dismissable-layer|dir|data-side|data-align|style|aria-controls|aria-haspopup|aria-expanded)$/

describe("Citation", () => {
  for (const [index, showDomain] of [[1, false], [2, true], [undefined, false]] as const)
    test(`index ${index ?? "none"}${showDomain ? ", with domain" : ""}`, async () => {
      const props = { index, showDomain, title: "Design tokens", href: "https://www.example.com/tokens", snippet: "Tokens name every decision." }
      await expectParity(<RCitation {...props} />, citation, { props, ignore: /^(?:aria-haspopup|aria-expanded)$/ })
    })
  test("open", async () => {
    const props = { index: 1, title: "Design tokens", href: "javascript:alert(1)", domain: "example.com", snippet: "Tokens name every decision.", open: true }
    await expectClientParity(<RCitation {...props} />, citation, { props, ignore: IGNORE })
  })
})
