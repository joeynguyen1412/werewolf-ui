import { describe, expect, test } from "vitest"

import { Rating as ReactRating } from "@/registry/werewolf/ui/rating"
import { sameAsReact } from "./helpers/from-react"

// Which option holds the roving tab stop before any focus differs: React's primitive sets it once mounted.
const IGNORE = /^(?:tabindex|aria-required|data-active|style)$/

describe("Rating", () => {
  test.each([
    ["a score", { defaultValue: 3 }],
    ["no score, size lg, ten stars", { size: "lg", max: 10 }],
    ["half steps", { defaultValue: 2.5, allowHalf: true }],
    ["disabled", { defaultValue: 2, disabled: true }],
    ["a class and its own labels", { defaultValue: 1, class: "gap-sm", itemLabel: (v: number) => `${v}*` }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await sameAsReact(<ReactRating aria-label="Rate it" dir="ltr" {...(rest as object)} className={className as string | undefined} />, { ignore: IGNORE })
  })

  test.each([
    ["a whole score", { value: 4 }],
    ["a partial score, in Vietnamese", { value: 3.5, locale: "vi" }],
    ["no score", { value: 0, size: "sm" }],
  ] as const)("read only, %s, matches React", async (_, props) => {
    await sameAsReact(<ReactRating readOnly dir="ltr" {...props} />)
  })
})
