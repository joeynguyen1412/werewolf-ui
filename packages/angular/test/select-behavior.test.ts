import { FormsModule } from "@angular/forms"
import { describe, expect, test } from "vitest"

import { Portal, Select, SelectContent, SelectItem, SelectLabel, SelectGroup, SelectTrigger, SelectValue } from "@/registry/werewolf/angular/ui/select"
import { key, show, wait } from "./helpers/act"

// jsdom lays nothing out, so the list's scrolling calls get a no-op.
Element.prototype.scrollIntoView ||= () => {}

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!
const pointer = (type: string, init: MouseEventInit = {}, pointerType = "mouse") => Object.assign(new MouseEvent(type, { bubbles: !/enter|leave/.test(type), cancelable: true, ...init }), { pointerType })
const option = (label: string) => [...document.querySelectorAll<HTMLElement>("[role=option]")].find((element) => element.textContent?.trim() === label)!
const focused = () => document.activeElement?.textContent?.trim()

const imports = [FormsModule, Portal, Select, SelectContent, SelectItem, SelectLabel, SelectGroup, SelectTrigger, SelectValue]
const list = `<button wwSelectTrigger aria-label="City"><span wwSelectValue placeholder="Pick a city"></span></button>
  <ww-select-content *wwPortal>
    <div wwSelectGroup><div wwSelectLabel>North</div>
      <div wwSelectItem value="hn">Hà Nội</div><div wwSelectItem value="hp" disabled>Hải Phòng</div></div>
    @for (city of cities; track city.value) {<div wwSelectItem [value]="city.value">{{ city.label }}</div>}
  </ww-select-content>`
const fields = { value: undefined as string | undefined, open: false, cities: [{ value: "hue", label: "Huế" }, { value: "dn", label: "Đà Nẵng" }] }
const start = async (over: Partial<typeof fields> & { required?: boolean } = {}, attributes = "") => {
  const shown = show(imports, `<form><ww-select [(value)]="value" [(open)]="open" ${attributes}>${list}</ww-select><button type="reset">Reset</button></form>`, { ...fields, ...over })
  await wait(10)
  shown.draw()
  return shown
}
const opened = async (over: Partial<typeof fields> = {}, attributes = "", how = "Enter") => {
  const shown = await start(over, attributes)
  slot("select-trigger").focus()
  key(slot("select-trigger"), how)
  shown.draw()
  await wait(10)
  return shown
}

describe("Select", () => {
  test("a closed Select shows the words of its value, not the value", async () => {
    await start({ value: "hue" })
    expect(slot("select-value").textContent).toBe("Huế")
    expect(document.querySelector("[role=option]")).toBeNull()
  })

  test("the words follow an option that changes", async () => {
    const { state, draw, fixture } = await start({ value: "hue" })
    state.cities = [{ value: "hue", label: "Hue" }]
    fixture.changeDetectorRef.markForCheck()
    draw()
    await wait(10)
    draw()
    expect(slot("select-value").textContent).toBe("Hue")
  })

  test.each(["Enter", " ", "ArrowDown", "ArrowUp"])("%o opens it on the chosen option, or the first", async (name) => {
    const chosen = await opened({ value: "dn" }, "", name)
    expect(focused()).toBe("Đà Nẵng")
    expect(document.activeElement?.getAttribute("aria-selected")).toBe("true")
    expect(slot("select-trigger").getAttribute("aria-controls")).toBe(slot("select-content").id)
    expect(chosen.host.getAttribute("aria-hidden")).toBe("true")
    chosen.destroy()
    await opened({}, "", name)
    expect(focused()).toBe("Hà Nội")
  })

  test("arrow keys, Home and End skip what is disabled and stop at the ends; Tab does nothing", async () => {
    await opened()
    const press = (name: string) => key(document.activeElement as HTMLElement, name)
    press("ArrowUp")
    expect(focused()).toBe("Hà Nội")
    press("ArrowDown")
    expect(focused()).toBe("Huế")
    press("End")
    press("ArrowDown")
    expect(focused()).toBe("Đà Nẵng")
    expect(press("Tab")).toBe(false)
    press("Home")
    expect(focused()).toBe("Hà Nội")
  })

  test("Enter picks the option, closes the list and gives focus back; Escape leaves the value", async () => {
    const { state, draw } = await opened()
    key(document.activeElement as HTMLElement, "ArrowDown")
    key(document.activeElement as HTMLElement, "Enter")
    draw()
    await wait(10)
    expect([state.value, state.open]).toEqual(["hue", false])
    expect(slot("select-content")).toBeNull()
    expect(document.activeElement).toBe(slot("select-trigger"))
    expect(slot("select-value").textContent).toBe("Huế")
    key(slot("select-trigger"), "Enter")
    draw()
    await wait(10)
    key(document.activeElement as HTMLElement, "ArrowDown")
    key(document.activeElement as HTMLElement, "Escape")
    expect([state.value, state.open]).toEqual(["hue", false])
  })

  test("a press opens it and stays open when it is let go in place", async () => {
    const { state, draw } = await start()
    slot("select-trigger").dispatchEvent(pointer("pointerdown"))
    draw()
    await wait(10)
    expect(state.open).toBe(true)
    option("Hà Nội").dispatchEvent(pointer("pointerup"))
    expect([state.value, state.open]).toEqual([undefined, true])
    option("Huế").dispatchEvent(pointer("pointerdown"))
    option("Huế").dispatchEvent(pointer("pointerup"))
    expect([state.value, state.open]).toEqual(["hue", false])
  })

  test("a press dragged from the trigger to an option picks it; let go elsewhere, it closes", async () => {
    const press = async (target: () => HTMLElement) => {
      const { state, draw, destroy } = await start()
      slot("select-trigger").dispatchEvent(pointer("pointerdown"))
      draw()
      await wait(10)
      target().dispatchEvent(pointer("pointerup", { clientX: 40, clientY: 40 }))
      const after = [state.value, state.open]
      destroy()
      return after
    }
    expect(await press(() => option("Huế"))).toEqual(["hue", false])
    expect(await press(() => document.body)).toEqual([undefined, false])
  })

  test("a finger opens it and picks with a tap", async () => {
    const { state, draw } = await start()
    const tap = (element: HTMLElement) => {
      element.dispatchEvent(pointer("pointerdown", {}, "touch"))
      expect(state.open).toBe(element !== slot("select-trigger"))
      element.dispatchEvent(pointer("pointerup", {}, "touch"))
      element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }))
    }
    tap(slot("select-trigger"))
    draw()
    await wait(10)
    tap(option("Đà Nẵng"))
    expect([state.value, state.open]).toEqual(["dn", false])
  })

  test("a disabled option cannot be picked, and a disabled Select does not open", async () => {
    const { state, destroy } = await opened()
    option("Hải Phòng").dispatchEvent(pointer("pointerup"))
    expect([state.value, state.open]).toEqual([undefined, true])
    destroy()
    const off = await start({}, "disabled")
    slot("select-trigger").dispatchEvent(pointer("pointerdown"))
    expect(off.state.open).toBe(false)
    expect((slot("select-trigger") as HTMLButtonElement).disabled).toBe(true)
  })

  test("typing picks an option while it is closed, and moves to one while it is open", async () => {
    const { state, draw } = await start()
    key(slot("select-trigger"), "h")
    expect(state.value).toBe("hn")
    key(slot("select-trigger"), "h")
    expect(state.value).toBe("hue")
    await wait(1010)
    for (const letter of "hà n") key(slot("select-trigger"), letter)
    expect([state.value, state.open]).toEqual(["hn", false])
    await wait(1010)
    key(slot("select-trigger"), "Enter")
    draw()
    await wait(10)
    key(document.activeElement as HTMLElement, "đ")
    expect(focused()).toBe("Đà Nẵng")
    expect(state.value).toBe("hn")
  })
})

describe("Select in a form", () => {
  const data = (host: HTMLElement) => new FormData(host.querySelector("form")!).get("city")

  test("it sends its value, counts as empty without one, and tells the form about a pick", async () => {
    const { host, state, draw } = await opened({}, `name="city" required`)
    const heard: string[] = []
    for (const type of ["input", "change"]) host.querySelector("form")!.addEventListener(type, () => heard.push(type))
    expect(data(host)).toBe("")
    expect(host.querySelector("form")!.checkValidity()).toBe(false)
    key(document.activeElement as HTMLElement, "Enter")
    draw()
    await wait(10)
    expect(state.value).toBe("hn")
    expect(data(host)).toBe("hn")
    expect(host.querySelector("form")!.checkValidity()).toBe(true)
    expect(heard).toEqual(["input", "change"])
  })

  test("a reset puts it back to what it started with", async () => {
    const { host, state, draw } = await start({ value: "hue" }, `name="city"`)
    key(slot("select-trigger"), "đ")
    draw()
    expect([state.value, data(host)]).toEqual(["dn", "dn"])
    host.querySelector<HTMLButtonElement>("[type=reset]")!.click()
    draw()
    expect([state.value, data(host)]).toEqual(["hue", "hue"])
    expect(slot("select-value").textContent).toBe("Huế")
  })

  test("the browser can fill it in", async () => {
    const { host, state } = await start({}, `name="city"`)
    const native = host.querySelector("select")!
    native.value = "dn"
    native.dispatchEvent(new Event("change", { bubbles: true }))
    expect(state.value).toBe("dn")
  })
})
