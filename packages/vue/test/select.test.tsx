import { describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"
import { IconWorld as RWorld } from "@tabler/icons-react"
import { IconWorld as VWorld } from "@tabler/icons-vue"

import * as RS from "@/registry/werewolf/ui/select"
import * as VS from "@/registry/werewolf/vue/ui/select"
import { expectClientParity, expectParity } from "./helpers/parity"

// The two primitives write the trigger's own bookkeeping (dir, the listbox it controls, autocomplete) differently.
const IGNORE = /^(?:dir|aria-controls|aria-autocomplete|data-state|tabindex|style|data-aria-hidden|aria-hidden|data-dismissable-layer|aria-labelledby|data-side|data-align|data-highlighted)$/

// jsdom lays nothing out, so the lists' scrolling calls get no-ops.
Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false

const options = ["Hà Nội", "Đà Nẵng", "Huế"]

describe("Select trigger", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    for (const variant of ["placeholder", "value", "icon", "invalid", "disabled"] as const)
      test(`${size}, ${variant}`, async () => {
        const value = variant === "value" ? "Huế" : undefined
        // A value shows only once the options are on the page, so it is compared there.
        await (value ? expectClientParity : expectParity)(
          <RS.Select value={value} disabled={variant === "disabled"}>
            <RS.SelectTrigger size={size} invalid={variant === "invalid"} aria-label="City" leadingIcon={variant === "icon" ? <RWorld /> : undefined}>
              <RS.SelectValue placeholder="Pick a city" />
            </RS.SelectTrigger>
            <RS.SelectContent>{options.map((o) => <RS.SelectItem key={o} value={o}>{o}</RS.SelectItem>)}</RS.SelectContent>
          </RS.Select>,
          VS.Select,
          { value, disabled: variant === "disabled" },
          {
            default: () => [
              h(VS.SelectTrigger, { size, invalid: variant === "invalid", "aria-label": "City" }, {
                default: () => h(VS.SelectValue, { placeholder: "Pick a city" }),
                ...(variant === "icon" ? { "leading-icon": () => h(VWorld) } : {}),
              }),
              h(VS.SelectContent, null, () => options.map((o) => h(VS.SelectItem, { key: o, value: o }, () => o))),
            ],
          },
          { ignore: IGNORE },
        )
      })
})

describe("Select list", () => {
  test("open, with groups", async () => {
    await expectClientParity(
      <RS.Select open defaultValue="Huế">
        <RS.SelectTrigger aria-label="City"><RS.SelectValue /></RS.SelectTrigger>
        <RS.SelectContent className="max-h-80">
          <RS.SelectGroup>
            <RS.SelectLabel>North</RS.SelectLabel>
            <RS.SelectItem value="Hà Nội">Hà Nội</RS.SelectItem>
          </RS.SelectGroup>
          <RS.SelectSeparator />
          <RS.SelectGroup>
            <RS.SelectLabel>Central</RS.SelectLabel>
            <RS.SelectItem value="Huế">Huế</RS.SelectItem>
            <RS.SelectItem value="Đà Nẵng" disabled>Đà Nẵng</RS.SelectItem>
          </RS.SelectGroup>
        </RS.SelectContent>
      </RS.Select>,
      VS.Select,
      { open: true, defaultValue: "Huế" },
      {
        default: () => [
          h(VS.SelectTrigger, { "aria-label": "City" }, () => h(VS.SelectValue)),
          h(VS.SelectContent, { class: "max-h-80" }, () => [
            h(VS.SelectGroup, null, () => [h(VS.SelectLabel, null, () => "North"), h(VS.SelectItem, { value: "Hà Nội" }, () => "Hà Nội")]),
            h(VS.SelectSeparator),
            h(VS.SelectGroup, null, () => [
              h(VS.SelectLabel, null, () => "Central"),
              h(VS.SelectItem, { value: "Huế" }, () => "Huế"),
              h(VS.SelectItem, { value: "Đà Nẵng", disabled: true }, () => "Đà Nẵng"),
            ]),
          ]),
        ],
      },
      { ignore: IGNORE },
    )
  })
})

describe("Select choice", () => {
  test("Enter on an option sets the value", async () => {
    const wrapper = mount(VS.Select, {
      props: { open: true },
      slots: { default: () => [h(VS.SelectTrigger, { "aria-label": "City" }, () => h(VS.SelectValue)), h(VS.SelectContent, null, () => options.map((o) => h(VS.SelectItem, { key: o, value: o }, () => o)))] },
      attachTo: document.body,
    })
    await nextTick()
    const item = [...document.querySelectorAll<HTMLElement>('[data-slot="select-item"]')].find((el) => el.textContent === "Huế")!
    item.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    await flushPromises()
    await flushPromises()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["Huế"])
    wrapper.unmount()
  })
})
