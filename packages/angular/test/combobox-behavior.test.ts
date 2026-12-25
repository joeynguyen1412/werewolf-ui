import { afterEach, describe, expect, test, vi } from "vitest"

import { Combobox, ComboboxGroup, ComboboxItem } from "@/registry/werewolf/angular/ui/combobox"
import { NumberInput } from "@/registry/werewolf/angular/ui/number-input"
import { $, change, key, show, type } from "./helpers/act"

afterEach(() => {
  document.body.innerHTML = ""
})

describe("NumberInput", () => {
  test("a number bound to the app follows the step buttons, and the app's number shows", () => {
    const { host, state, fixture, draw } = show([NumberInput], '<ww-number-input aria-label="Guests" max="10" locale="en-US" [(value)]="value" />', { value: 9 as number | null | undefined })
    const input = $<HTMLInputElement>(host, "input")
    const [down, up] = host.querySelectorAll("button")
    up.click()
    draw()
    expect([state.value, input.value, up.disabled]).toEqual([10, "10", true])
    down.click()
    draw()
    expect(state.value).toBe(9)
    change(fixture, { value: 1234 })
    expect(input.value).toBe("1,234")
    change(fixture, { value: undefined })
    expect(input.value).toBe("")
  })

  test("max at or below min throws", () => {
    expect(() => show([NumberInput], '<ww-number-input min="5" max="5" />')).toThrow(RangeError)
  })

  test("a field that goes away stops a repeating step button", () => {
    const { host, draw, destroy } = show([NumberInput], '<ww-number-input [value]="0" />')
    vi.useFakeTimers()
    try {
      $(host, 'button[aria-label="Increase"]').dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
      vi.advanceTimersByTime(450)
      draw()
      expect($<HTMLInputElement>(host, "input").value).toBe("1")
      destroy()
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })

  test("the app's own key handler runs first and can keep a key", () => {
    const { host, state, draw } = show([NumberInput], '<ww-number-input [(value)]="value" (keydown)="$event.preventDefault()" />', { value: 1 as number | null })
    key($(host, "input"), "ArrowUp")
    draw()
    expect(state.value).toBe(1)
  })
})

describe("Combobox", () => {
  const countries = (attrs = "", extra = {}) =>
    show(
      [Combobox, ComboboxGroup, ComboboxItem],
      `<ww-combobox aria-label="Country" emptyText="None" [(value)]="value" [(open)]="open" ${attrs}>
        @if (more) {<ww-combobox-item value="jp">{{ japan }}</ww-combobox-item>}
        <ww-combobox-item value="vn">Vietnam</ww-combobox-item>
        <ww-combobox-group heading="Europe">
          <ww-combobox-item value="de"><b>Germany</b></ww-combobox-item>
          <ww-combobox-item value="fr" disabled>France</ww-combobox-item>
        </ww-combobox-group>
      </ww-combobox>`,
      { value: "" as string | undefined, open: false, more: false, japan: "Japan", ...extra },
    )
  const field = (host: HTMLElement) => $<HTMLInputElement>(host, 'input[role="combobox"]')
  const options = () => [...document.querySelectorAll('[data-slot="combobox-item"]')].map((item) => item.textContent!.trim())
  const highlighted = () => document.querySelector("[data-highlighted]")?.textContent?.trim()

  test("typing filters, arrows skip a disabled option, Enter picks, and Escape puts the picked option back", () => {
    const { host, state, draw } = countries()
    const input = field(host)
    const press = (name: string) => (key(input, name), draw())
    input.focus()
    type(input, "an")
    draw()
    expect(options()).toEqual(["Germany", "France"])
    expect(highlighted()).toBe("Germany")
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)!.textContent).toContain("Germany")
    press("ArrowDown")
    expect(highlighted()).toBe("Germany")
    press("Enter")
    expect([state.value, input.value, input.getAttribute("aria-expanded")]).toEqual(["de", "Germany", "false"])
    type(input, "zz")
    draw()
    expect($(document, '[data-slot="combobox-empty"]').textContent).toBe("None")
    // Before the page is drawn again.
    type(input, "z")
    press("Escape")
    expect([state.open, input.value]).toEqual([false, "Germany"])
    press("ArrowUp")
    expect(highlighted()).toBe("Germany")
  })

  test("the Enter that ends a composition after compositionend, as Safari sends it, picks nothing", () => {
    const { host, state, draw } = countries()
    const input = field(host)
    type(input, "ger")
    draw()
    input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "ger" }))
    key(input, "Enter", { keyCode: 229 })
    draw()
    expect([state.value, state.open]).toEqual(["", true])
    key(input, "Enter")
    draw()
    expect(state.value).toBe("de")
  })

  test("a press on the box opens the list with the focus in the field; a press outside closes it", async () => {
    const { host, state, draw } = countries('size="lg"', { value: "de" })
    field(host).parentElement!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))
    draw()
    expect(document.activeElement).toBe(field(host))
    expect(highlighted()).toBe("Germany")
    await new Promise((resolve) => setTimeout(resolve))
    host.querySelector("svg")!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
    draw()
    expect(state.open).toBe(true)
    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
    draw()
    expect(state.open).toBe(false)
  })

  test("the field and the list follow the options as the app changes them", () => {
    const { host, state, fixture, draw } = countries("", { value: "jp" })
    expect(field(host).value).toBe("")
    change(fixture, { more: true })
    expect(field(host).value).toBe("Japan")
    change(fixture, { japan: "Nhật Bản", open: true })
    expect(field(host).value).toBe("Nhật Bản")
    expect(options()).toEqual(["Nhật Bản", "Vietnam", "Germany", "France"])
    $(document, '[data-slot="combobox-item"]:nth-of-type(2)').click()
    draw()
    expect(state.value).toBe("vn")
    change(fixture, { value: undefined })
    expect(field(host).value).toBe("")
  })
})
