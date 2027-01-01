import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, test } from "vitest"

import { Rating as ReactRating } from "@/registry/werewolf/ui/rating"
import { Rating } from "@/registry/werewolf/vue/ui/rating"
import { expectParity, vueHtml } from "./helpers/parity"

const IGNORE = /^(?:tabindex|aria-required|data-active)$/

describe("Rating", () => {
  test.each([
    ["a score", { defaultValue: 3 }],
    ["no score, size lg, ten stars", { size: "lg", max: 10 }],
    ["half steps", { defaultValue: 2.5, allowHalf: true }],
    ["disabled", { defaultValue: 2, disabled: true }],
    ["a class and its own labels", { defaultValue: 1, class: "gap-sm", itemLabel: (v: number) => `${v}*` }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactRating aria-label="Rate it" dir="ltr" {...(rest as object)} className={className as string | undefined} />, Rating, { ariaLabel: "Rate it", dir: "ltr", ...props }, {}, { ignore: IGNORE })
  })

  test.each([
    ["a whole score", { value: 4 }],
    ["a partial score, in Vietnamese", { value: 3.5, locale: "vi" }],
    ["no score", { value: 0, size: "sm" }],
  ] as const)("read only, %s, matches React", async (_, props) => {
    await expectParity(<ReactRating readOnly dir="ltr" {...props} />, Rating, { readOnly: true, dir: "ltr", ...props })
  })

  test("a partial star fills with a gradient up to its share", async () => {
    const html = await vueHtml(Rating, { readOnly: true, value: 3.5, dir: "ltr" })
    expect(html).toContain('<stop offset="50%" style="stop-color:var(--color-warning);"')
    expect(html).toMatch(/fill="url\(#rf[^"]+i3\)"/)
  })

  test("picking a star and End emit the value", async () => {
    const wrapper = mount(Rating, { props: { ariaLabel: "Rate it", defaultValue: 1 }, attachTo: document.body })
    await flushPromises()
    await wrapper.findAll('[data-slot="rating-option"]')[3].trigger("click")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([4])
    await wrapper.find('[data-slot="rating"]').trigger("keydown", { key: "End" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([5])
    expect(wrapper.findAll('[data-slot="rating-item"]').map((item) => item.attributes("data-state"))).toEqual(Array(5).fill("checked"))
    wrapper.unmount()
  })

  test("a max outside 1 to 10 throws, like React", () => {
    expect(() => mount(Rating, { props: { max: 11, ariaLabel: "x" } })).toThrow(RangeError)
  })
})
