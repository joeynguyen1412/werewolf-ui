import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Rating as ReactRating } from "@/registry/werewolf/ui/rating"
import { expectParity, mountSvelte, sv, svelteHtml, ui } from "./helpers/parity"

// Which option holds the roving tab stop before any focus differs: React's primitive sets it once mounted.
const IGNORE = /^(?:tabindex|aria-required|data-active|style)$/
const rating = sv(ui("rating", "Rating"), "<Rating {...p} />", "let p = $props()")

describe("Rating", () => {
  test.each([
    ["a score", { defaultValue: 3 }],
    ["no score, size lg, ten stars", { size: "lg", max: 10 }],
    ["half steps", { defaultValue: 2.5, allowHalf: true }],
    ["disabled", { defaultValue: 2, disabled: true }],
    ["a class and its own labels", { defaultValue: 1, class: "gap-sm", itemLabel: (v: number) => `${v}*` }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactRating aria-label="Rate it" dir="ltr" {...(rest as object)} className={className as string | undefined} />, rating, {
      props: { "aria-label": "Rate it", dir: "ltr", ...props },
      ignore: IGNORE,
    })
  })

  test.each([
    ["a whole score", { value: 4 }],
    ["a partial score, in Vietnamese", { value: 3.5, locale: "vi" }],
    ["no score", { value: 0, size: "sm" }],
  ] as const)("read only, %s, matches React", async (_, props) => {
    await expectParity(<ReactRating readOnly dir="ltr" {...props} />, rating, { props: { readOnly: true, dir: "ltr", ...props } })
  })

  test("a partial star fills with a gradient up to its share", async () => {
    const html = await svelteHtml(rating, { readOnly: true, value: 3.5, dir: "ltr" })
    expect(html).toMatch(/<stop (?:offset="50%" style="stop-color: ?var\(--color-warning\);"|style="stop-color: ?var\(--color-warning\);" offset="50%")/)
    expect(html).toMatch(/fill="url\(#rf[^"]+i3\)"/)
  })

  test("picking a star and End give the value", async () => {
    const changes: number[] = []
    const { host, destroy } = await mountSvelte(rating, { "aria-label": "Rate it", defaultValue: 1, onValueChange: (v: number) => changes.push(v) })
    host.querySelectorAll<HTMLButtonElement>('[data-slot="rating-option"]')[3].click()
    flushSync()
    expect(changes.at(-1)).toBe(4)
    host.querySelectorAll<HTMLButtonElement>('[data-slot="rating-option"]')[3].dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }))
    flushSync()
    expect(changes.at(-1)).toBe(5)
    expect([...host.querySelectorAll('[data-slot="rating-item"]')].map((item) => item.getAttribute("data-state"))).toEqual(Array(5).fill("checked"))
    expect(host.querySelectorAll('[data-slot="rating-option"]')[4].getAttribute("tabindex")).toBe("0")
    destroy()
  })

  test("a partial star draws its gradient in the SVG namespace once mounted", async () => {
    const { host, destroy } = await mountSvelte(rating, { readOnly: true, value: 2.5, dir: "ltr" })
    expect(host.querySelector("linearGradient")!.namespaceURI).toBe("http://www.w3.org/2000/svg")
    destroy()
  })

  test("a max outside 1 to 10 throws, like React", async () => {
    await expect(svelteHtml(rating, { max: 11, "aria-label": "x" })).rejects.toThrow(RangeError)
  })
})
