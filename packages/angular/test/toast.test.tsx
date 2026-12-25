import { describe, test } from "vitest"

import * as RT from "@/registry/werewolf/ui/toast"
import { sameOnPage } from "./helpers/from-react"

// React's primitive marks parts by its own attribute names; the live regions that read a toast out come and go on a
// timer. Neither is part of what the two must share.
const IGNORE = /^(?:style|data-[a-z]*-?toast-announce-[\w-]+|data-stack-[\w-]+)$/
const noLiveRegions = (html: string) => html.replace(/<span role="status"[^>]*>[^<]*<\/span>/g, "")
const compare = { ignore: IGNORE, normalize: noLiveRegions }

describe("Toast", () => {
  for (const variant of ["default", "success", "danger", "warning", "info"] as const)
    test(variant, async () => {
      await sameOnPage(<RT.Toaster>
          <RT.Toast open duration={Infinity} variant={variant} title="Saved" description="All good." action={<RT.ToastAction altText="Undo from History">Undo</RT.ToastAction>} />
        </RT.Toaster>, compare)
    })
  for (const position of RT.TOAST_POSITIONS)
    for (const stack of [true, false])
      test(`${position}, ${stack ? "stacked" : "column"}, not dismissible`, async () => {
        await sameOnPage(<RT.Toaster position={position} stack={stack} labels={{ region: "Thông báo", dismiss: "Đóng" }}>
            <RT.Toast open duration={Infinity} title="One" />
            <RT.Toast open duration={Infinity} title="Two" dismissible={false} />
          </RT.Toaster>, compare)
      })
})
