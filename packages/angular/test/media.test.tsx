import { describe, expect, test } from "vitest"

import { Image as RImage } from "@/registry/werewolf/ui/image"
import { sameAsReact } from "./helpers/from-react"

describe("Image", () => {
  for (const ratio of [undefined, "16:9", 1.5] as const)
    for (const radius of ["auto", "full"] as const)
      test(`ratio ${ratio ?? "none"}, ${radius}`, async () => {
        const props = { src: "/photo.jpg", alt: "A lake", placeholderSrc: "data:image/png;base64,AAAA", ratio, radius }
        await sameAsReact(<RImage {...props} />)
      })
  test("with no src the frame carries the name", async () => {
    await sameAsReact(<RImage alt="A lake" ratio="1:1" />)
  })
})
