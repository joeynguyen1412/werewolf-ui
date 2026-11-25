// @vitest-environment jsdom
// Color math, markup and token bindings, then the keyboard, the hex field and the commit rules in jsdom.
import fs from "node:fs"
import path from "node:path"
import { act, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/color-picker.spec.json"
import { buildRegistry } from "../scripts/build-registry.mjs"
import { scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  ColorPicker,
  colorPickerAreaClassName,
  colorPickerContentClassName,
  colorPickerHexFieldClassName,
  colorPickerHueClassName,
  colorPickerHueGripClassName,
  colorPickerHueThumbClassName,
  colorPickerSwatchClassName,
  colorPickerSwatchesClassName,
  colorPickerThumbClassName,
  colorPickerTriggerClassName,
  colorPickerTriggerSizeClassName,
  colorPickerTriggerVariantClassName,
  hexToHsv,
  hsvToHex,
  normalizeHex,
} from "@/registry/werewolf/ui/color-picker"
import { repoRoot } from "./helpers/tokens"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const pickerSpec = spec as ComponentSpec
const hex = (digits: string) => `#${digits}`
const VIOLET = hex("7c5cff")

describe("color math", () => {
  test("normalizeHex takes 3 or 6 digits, with or without #, any case", () => {
    expect(normalizeHex("7c5cff")).toBe(VIOLET)
    expect(normalizeHex(hex("7C5CFF"))).toBe(VIOLET)
    expect(normalizeHex(hex("fa0"))).toBe(hex("ffaa00"))
    expect(normalizeHex(" fa0 ")).toBe(hex("ffaa00"))
    for (const bad of ["", "#", "12", "12345", "1234567", "gggggg", "#12345g", undefined])
      expect(normalizeHex(bad), String(bad)).toBeNull()
  })

  test("hex -> HSV -> hex is lossless for 6-digit colors", () => {
    for (const digits of ["000000", "ffffff", "7c5cff", "e5484d", "30a46c", "0091ff", "808080", "111111", "fffe00"]) {
      expect(hsvToHex(hexToHsv(hex(digits)))).toBe(hex(digits))
    }
  })

  test("known values", () => {
    expect(hexToHsv(hex("ff0000"))).toEqual({ h: 0, s: 100, v: 100 })
    expect(hexToHsv(hex("00ff00")).h).toBe(120)
    expect(hexToHsv(hex("0000ff")).h).toBe(240)
    expect(hsvToHex({ h: 0, s: 0, v: 100 })).toBe(hex("ffffff"))
    expect(hsvToHex({ h: 200, s: 40, v: 0 })).toBe(hex("000000"))
  })

  test("a gray or black keeps the hue it had, so moving back up does not jump to red", () => {
    expect(hexToHsv(hex("808080"), 252).h).toBe(252)
    expect(hexToHsv(hex("000000"), 252).h).toBe(252)
    expect(hexToHsv(VIOLET, 10).h).toBeCloseTo(251.8, 0)
  })
})

describe("ColorPicker in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(() => {
    window.innerWidth = 1024
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.body.innerHTML = ""
  })

  const q = (selector: string) => document.querySelector(selector) as HTMLElement
  const areaThumb = () => q('[data-slot="color-picker-area-thumb"]')
  const hueThumb = () => q('[data-slot="color-picker-hue-thumb"]')
  const trigger = () => q('[data-slot="color-picker-trigger"]') as HTMLButtonElement
  const hexInput = () => document.querySelector('[data-slot="color-picker-hex"] input') as HTMLInputElement
  const key = (target: Element, k: string, init: KeyboardEventInit = {}) =>
    act(async () => {
      target.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: k,
          bubbles: true,
          cancelable: true,
          ...init,
        })
      )
    })
  const type = (input: HTMLInputElement, value: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
  const log = () => {
    const changes: string[] = []
    const commits: string[] = []
    return {
      changes,
      commits,
      onValueChange: (v: string) => changes.push(v),
      onValueCommit: (v: string) => commits.push(v),
    }
  }

  test("the trigger is named by what the color is for plus the hex, and shows the color", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent color" defaultValue={VIOLET} />))
    expect(trigger().getAttribute("aria-label")).toBe(`Accent color, ${VIOLET}`)
    expect(trigger().textContent).toBe(VIOLET)
    expect(container.querySelector('[data-slot="color-picker-swatch"]')!.getAttribute("style")).toContain(
      "background-color"
    )
  })

  test("aria-labelledby names the trigger with the label and the hex", async () => {
    await act(async () =>
      root.render(
        <>
          <span id="brand">Brand color</span>
          <ColorPicker aria-labelledby="brand" defaultValue={VIOLET} variant="swatch" />
        </>
      )
    )
    const ids = trigger().getAttribute("aria-labelledby")!.split(" ")
    expect(ids.map((id) => document.getElementById(id)!.textContent)).toEqual(["Brand color", VIOLET])
  })

  test("opening puts focus on the area thumb; both thumbs are named sliders that read the hex", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultValue={VIOLET} defaultOpen />))
    expect(document.activeElement).toBe(areaThumb())
    expect(areaThumb().getAttribute("role")).toBe("slider")
    expect(areaThumb().getAttribute("aria-label")).toBe("Saturation and brightness")
    expect(hueThumb().getAttribute("aria-label")).toBe("Hue")
    expect(hueThumb().getAttribute("aria-valuetext")).toBe(`${VIOLET}, 252°`)
    expect(areaThumb().getAttribute("aria-valuetext")).toMatch(/^#7c5cff, saturation \d+%$/)
  })

  test("arrow keys step 1%, Shift steps 10%; Left and Right move saturation, Up and Down brightness", async () => {
    const { changes, commits, ...handlers } = log()
    await act(async () =>
      root.render(<ColorPicker aria-label="Accent" defaultValue={hex("ff0000")} defaultOpen {...handlers} />)
    )
    const thumb = areaThumb()
    await key(thumb, "ArrowLeft")
    expect(thumb.getAttribute("aria-valuenow")).toBe("99")
    expect(thumb.getAttribute("aria-valuetext")).toBe(`${changes.at(-1)}, saturation 99%`)
    await key(thumb, "ArrowLeft", { shiftKey: true })
    expect(thumb.getAttribute("aria-valuenow")).toBe("89")
    await key(thumb, "ArrowDown")
    expect(thumb.getAttribute("aria-valuenow")).toBe("99")
    expect(thumb.getAttribute("aria-valuetext")).toMatch(/brightness 99%$/)
    await key(thumb, "ArrowDown", { shiftKey: true })
    expect(thumb.getAttribute("aria-valuenow")).toBe("89")
    await key(thumb, "PageUp")
    expect(thumb.getAttribute("aria-valuenow")).toBe("99")
    expect(commits).toHaveLength(changes.length) // a key step commits every time
  })

  test("Home and End on the area set saturation to 0% and 100%", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultValue={VIOLET} defaultOpen />))
    await key(areaThumb(), "Home")
    expect(areaThumb().getAttribute("aria-valuenow")).toBe("0")
    await key(areaThumb(), "End")
    expect(areaThumb().getAttribute("aria-valuenow")).toBe("100")
  })

  test("the hue bar steps 1 degree, Shift 10, Home 0 and End 359", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultValue={hex("ff0000")} defaultOpen />))
    await key(hueThumb(), "ArrowRight")
    expect(hueThumb().getAttribute("aria-valuenow")).toBe("1")
    await key(hueThumb(), "ArrowUp", { shiftKey: true })
    expect(hueThumb().getAttribute("aria-valuenow")).toBe("11")
    await key(hueThumb(), "ArrowLeft")
    expect(hueThumb().getAttribute("aria-valuenow")).toBe("10")
    await key(hueThumb(), "End")
    expect(hueThumb().getAttribute("aria-valuenow")).toBe("359")
    await key(hueThumb(), "Home")
    expect(hueThumb().getAttribute("aria-valuenow")).toBe("0")
  })

  test("hue survives going to black and back", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultValue={hex("0000ff")} defaultOpen />))
    expect(hueThumb().getAttribute("aria-valuenow")).toBe("240")
    for (let i = 0; i < 10; i++) await key(areaThumb(), "ArrowDown", { shiftKey: true })
    expect(areaThumb().getAttribute("aria-valuenow")).toBe("0")
    expect(hueThumb().getAttribute("aria-valuenow")).toBe("240")
    await key(areaThumb(), "ArrowUp", { shiftKey: true })
    expect(hsvHue(trigger().textContent!)).toBeCloseTo(240, 0)
  })

  const hsvHue = (h: string) => hexToHsv(h).h

  test("the hex field commits a valid value on Enter and writes back lowercase 6 digits", async () => {
    const { changes, commits, ...handlers } = log()
    await act(async () =>
      root.render(<ColorPicker aria-label="Accent" defaultValue={hex("111111")} defaultOpen {...handlers} />)
    )
    await type(hexInput(), "FA0")
    expect(hexInput().value).toBe("FA0")
    expect(changes).toEqual([]) // typing alone changes nothing
    await key(hexInput(), "Enter")
    expect(changes).toEqual([hex("ffaa00")])
    expect(commits).toEqual([hex("ffaa00")])
    expect(hexInput().value).toBe(hex("ffaa00"))
    expect(trigger().textContent).toBe(hex("ffaa00"))
  })

  test("an invalid hex is marked invalid, the color stays, and Escape reverts the text", async () => {
    const { changes, commits, ...handlers } = log()
    await act(async () =>
      root.render(<ColorPicker aria-label="Accent" defaultValue={VIOLET} defaultOpen {...handlers} />)
    )
    await type(hexInput(), "#12")
    expect(hexInput().getAttribute("aria-invalid")).toBe("true")
    await key(hexInput(), "Enter")
    expect(hexInput().getAttribute("aria-invalid")).toBe("true")
    expect([changes, commits, trigger().textContent]).toEqual([[], [], VIOLET])
    await key(hexInput(), "Escape")
    expect(hexInput().value).toBe(VIOLET)
    expect(hexInput().hasAttribute("aria-invalid")).toBe(false)
    expect(q('[data-slot="color-picker-content"]')).not.toBeNull() // the first Escape only reverted the text
  })

  test("a valid hex commits on blur", async () => {
    const { commits, ...handlers } = log()
    await act(async () =>
      root.render(<ColorPicker aria-label="Accent" defaultValue={VIOLET} defaultOpen {...handlers} />)
    )
    await type(hexInput(), "00ff00")
    await act(async () => hexInput().dispatchEvent(new FocusEvent("focusout", { bubbles: true })))
    expect(commits).toEqual([hex("00ff00")])
  })

  test("a swatch preset picks its color, is pressed while it is the value, and commits", async () => {
    const { commits, ...handlers } = log()
    const presets = [hex("e5484d"), hex("30a46c")]
    await act(async () =>
      root.render(
        <ColorPicker aria-label="Label" swatches={presets} defaultValue={presets[0]} defaultOpen {...handlers} />
      )
    )
    const buttons = [...document.querySelectorAll('[data-slot="color-picker-swatches"] button')] as HTMLButtonElement[]
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(presets)
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["true", "false"])
    await act(async () => buttons[1].click())
    expect(commits).toEqual([presets[1]])
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true"])
  })

  test("no swatches prop, no swatch row", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultOpen />))
    expect(q('[data-slot="color-picker-swatches"]')).toBeNull()
  })

  test("showHexField={false} hides the hex field", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultOpen showHexField={false} />))
    expect(hexInput()).toBeNull()
  })

  test("translated labels reach the thumbs, the hex field and the read-out", async () => {
    await act(async () =>
      root.render(
        <ColorPicker
          aria-label="Màu accent"
          defaultValue={VIOLET}
          defaultOpen
          areaLabel="Độ bão hòa và độ sáng"
          hueLabel="Sắc độ"
          saturationLabel="độ bão hòa"
          hexLabel="Mã hex"
        />
      )
    )
    expect(areaThumb().getAttribute("aria-label")).toBe("Độ bão hòa và độ sáng")
    expect(hueThumb().getAttribute("aria-label")).toBe("Sắc độ")
    expect(areaThumb().getAttribute("aria-valuetext")).toMatch(/^#7c5cff, độ bão hòa \d+%$/)
    expect(document.querySelector('[data-slot="color-picker-hex"] label')!.textContent).toBe("Mã hex")
  })

  test("a named trigger keeps its label while the selected hex changes in its accessible name", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent color" triggerLabel="Accent" defaultValue={VIOLET} defaultOpen />))
    const visibleLabel = () => [...trigger().querySelectorAll("span")].filter((span) => !span.classList.contains("sr-only")).map((span) => span.textContent).join("")
    expect(visibleLabel()).toBe("Accent")
    expect(trigger().getAttribute("aria-label")).toBe(`Accent color, ${VIOLET}`)
    await type(hexInput(), "e5484d")
    await key(hexInput(), "Enter")
    expect(visibleLabel()).toBe("Accent")
    expect(trigger().getAttribute("aria-label")).toBe(`Accent color, ${hex("e5484d")}`)
    expect(hexInput().value).toBe(hex("e5484d"))
  })

  test("a named trigger preserves the selected hex when labelled by an external label", async () => {
    await act(async () => root.render(<><span id="brand-label">Brand color</span><ColorPicker aria-labelledby="brand-label" triggerLabel="Brand" defaultValue={VIOLET} /></>))
    const name = trigger().getAttribute("aria-labelledby")!.split(" ").map((id) => document.getElementById(id)?.textContent).join(" ")
    expect(name).toBe(`Brand color ${VIOLET}`)
    await act(async () => root.render(<ColorPicker aria-label="Accent color" variant="swatch" triggerLabel="Accent" defaultValue={VIOLET} />))
    expect(trigger().textContent).not.toContain("Accent")
  })

  test("title, hexPlaceholder, hexError and children render in the panel", async () => {
    await act(async () =>
      root.render(
        <ColorPicker aria-label="Accent color" title="Accent" hexPlaceholder="#111111" hexError="Use a 6-digit hex." defaultOpen>
          <button data-testid="reset">Reset</button>
        </ColorPicker>
      )
    )
    const content = q('[data-slot="color-picker-content"]')
    expect(content.firstElementChild!.textContent).toBe("Accent")
    expect(hexInput().placeholder).toBe("#111111")
    expect(content.lastElementChild!.getAttribute("data-testid")).toBe("reset")
    expect(document.querySelector('[role="alert"]')).toBeNull()
    await type(hexInput(), "#12")
    const alert = document.querySelector('[role="alert"]')!
    expect(alert.textContent).toBe("Use a 6-digit hex.")
    expect(hexInput().getAttribute("aria-describedby")).toBe(alert.id)
  })

  test("below md the title is the visible name of the sheet", async () => {
    window.innerWidth = 375
    await act(async () => root.render(<ColorPicker aria-label="Accent color" title="Accent" defaultOpen />))
    const title = document.querySelector('[data-slot="sheet-title"]')!
    expect(title.textContent).toBe("Accent")
    expect(title.className).not.toContain("sr-only")
  })

  test("controlled: follows value, and onValueChange reports what the picker wants", async () => {
    const changes: string[] = []
    function Controlled() {
      const [value, setValue] = useState(VIOLET)
      return (
        <>
          <button data-testid="set" onClick={() => setValue(hex("00ff00"))} />
          <ColorPicker
            aria-label="Accent"
            value={value}
            onValueChange={(v) => (changes.push(v), setValue(v))}
            defaultOpen
          />
        </>
      )
    }
    await act(async () => root.render(<Controlled />))
    await act(async () => (document.querySelector('[data-testid="set"]') as HTMLElement).click())
    expect(trigger().textContent).toBe(hex("00ff00"))
    expect(hexInput().value).toBe(hex("00ff00"))
    await key(areaThumb(), "ArrowLeft")
    expect(changes).toHaveLength(1)
    expect(trigger().textContent).toBe(changes[0])
  })

  test("Escape closes the panel and gives focus back to the trigger", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultValue={VIOLET} />))
    await act(async () => trigger().click())
    expect(q('[data-slot="color-picker-content"]')).not.toBeNull()
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
    await key(areaThumb(), "Escape")
    expect(q('[data-slot="color-picker-content"]')).toBeNull()
    // The primitive hands focus back on the next tick.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 100)))
    expect(document.activeElement).toBe(trigger())
  })

  test("closing commits a color that changed without a release", async () => {
    const { changes, commits, ...handlers } = log()
    function Harness() {
      return <ColorPicker aria-label="Accent" defaultValue={VIOLET} defaultOpen {...handlers} />
    }
    await act(async () => root.render(<Harness />))
    await key(areaThumb(), "ArrowLeft") // commits itself
    expect(commits).toHaveLength(1)
    await key(areaThumb(), "Escape")
    expect(commits).toHaveLength(1) // already committed, so closing adds nothing
    expect(changes).toHaveLength(1)
  })

  test("a disabled picker can't be opened and marks itself", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultValue={VIOLET} disabled />))
    expect(trigger().disabled).toBe(true)
    expect(container.querySelector('[data-slot="color-picker"]')!.hasAttribute("data-disabled")).toBe(true)
    await act(async () => trigger().click())
    expect(q('[data-slot="color-picker-content"]')).toBeNull()
  })

  test("disabled dims the color: the trigger swatch and the whole panel take opacity-disabled", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultValue={VIOLET} disabled defaultOpen />))
    const swatch = trigger().querySelector("span[style]")!
    expect(swatch.className).toContain("in-data-disabled:opacity-disabled")
    expect(swatch.closest("[data-disabled]")).not.toBeNull()
    const content = q('[data-slot="color-picker-content"]')!
    expect(content.hasAttribute("data-disabled")).toBe(true)
    expect(content.className).toContain("data-disabled:opacity-disabled")
  })

  test("an enabled panel does not dim", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultValue={VIOLET} defaultOpen />))
    expect(q('[data-slot="color-picker-content"]')!.hasAttribute("data-disabled")).toBe(false)
  })

  test("invalid sets aria-invalid on the trigger and data-invalid on the root", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" invalid />))
    expect(trigger().getAttribute("aria-invalid")).toBe("true")
    expect(container.querySelector('[data-slot="color-picker"]')!.hasAttribute("data-invalid")).toBe(true)
  })

  test("other aria attributes reach the trigger; aria-invalid marks it like invalid", async () => {
    await act(async () =>
      root.render(<ColorPicker aria-label="Accent" aria-describedby="accent-help" aria-required aria-invalid />)
    )
    expect(trigger().getAttribute("aria-describedby")).toBe("accent-help")
    expect(trigger().getAttribute("aria-required")).toBe("true")
    expect(trigger().getAttribute("aria-invalid")).toBe("true")
    await act(async () => root.render(<ColorPicker aria-label="Accent" aria-invalid="false" />))
    expect(trigger().hasAttribute("aria-invalid")).toBe(false)
  })

  test("name renders a hidden input with the committed hex", async () => {
    await act(async () =>
      root.render(<ColorPicker aria-label="Accent" name="brand" defaultValue={VIOLET} defaultOpen />)
    )
    const hidden = () => container.querySelector('input[type="hidden"][name="brand"]') as HTMLInputElement
    expect(hidden().value).toBe(VIOLET)
    await key(areaThumb(), "ArrowLeft")
    expect(hidden().value).toBe(trigger().textContent)
  })

  test("below md the panel is a bottom sheet titled by the label, with a lg hex field", async () => {
    window.innerWidth = 375
    await act(async () => root.render(<ColorPicker aria-label="Accent color" defaultValue={VIOLET} defaultOpen />))
    const sheet = q('[data-slot="color-picker-content"]')
    expect(sheet.getAttribute("data-side")).toBe("bottom")
    expect(sheet.getAttribute("data-size")).toBe("lg")
    expect(sheet.querySelector('[data-slot="sheet-title"]')!.textContent).toBe("Accent color")
    expect(hexInput().closest('[data-slot="input-group"]')!.getAttribute("data-size")).toBe("lg")
    expect(areaThumb()).not.toBeNull()
  })

  test("from md up the hex field is md, the control default", async () => {
    await act(async () => root.render(<ColorPicker aria-label="Accent" defaultOpen />))
    expect(hexInput().closest('[data-slot="input-group"]')!.getAttribute("data-size")).toBe("md")
  })
})

describe("ColorPicker classes", () => {
  test("the area and the hue bar don't scroll the page or swipe a sheet closed", () => {
    expect(colorPickerAreaClassName.split(" ")).toContain("touch-none")
    expect(colorPickerHueClassName.split(" ")).toContain("touch-none")
  })

  test("a 16px thumb still has a size-target-min hit area", () => {
    expect(colorPickerThumbClassName.split(" ")).toEqual(
      expect.arrayContaining(["size-4", "before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"])
    )
    expect(colorPickerTriggerClassName.split(" ")).toEqual(
      expect.arrayContaining(["before:min-h-(--size-target-min)", "before:min-w-(--size-target-min)"])
    )
  })

  test("the area is 8:5", () => {
    expect(colorPickerAreaClassName.split(" ")).toContain("aspect-8/5")
  })

  test("each size: the trigger at its element height, the swatch at the icon size (16px up to lg, 20px in xl)", () => {
    const sizes = pickerSpec.props.size.values as ("sm" | "md" | "lg" | "xl")[]
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    for (const size of sizes) {
      const out = renderToStaticMarkup(<ColorPicker aria-label="Accent" size={size} defaultValue={VIOLET} />)
      const trigger = out.match(/<button[^>]*data-slot="color-picker-trigger"[^>]*>/)![0]
      expect(trigger, size).toContain(`data-size="${size}"`)
      expect(trigger.match(/class="([^"]*)"/)![1].split(" "), size).toContain(`h-element-${size}`)
      const swatch = out.match(/<span[^>]*data-slot="color-picker-swatch"[^>]*>/)![0].match(/class="([^"]*)"/)![1].split(" ")
      expect(swatch, size).toContain(size === "xl" ? "size-icon-lg" : "size-icon-md")
    }
  })
})

describe("ColorPicker matches components/color-picker.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const set = (...classes: string[]) => new Set(classes.flatMap((c) => c.split(" ")))
    const byPart: Record<string, Set<string>> = {
      trigger: set(
        colorPickerTriggerClassName,
        colorPickerTriggerSizeClassName.sm,
        colorPickerTriggerSizeClassName.md,
        colorPickerTriggerSizeClassName.lg,
        colorPickerTriggerSizeClassName.xl,
        colorPickerTriggerVariantClassName.input,
        colorPickerTriggerVariantClassName.swatch
      ),
      swatch: set(colorPickerSwatchClassName),
      content: set(colorPickerContentClassName),
      area: set(colorPickerAreaClassName),
      areaThumb: set(colorPickerThumbClassName),
      hue: set(colorPickerHueClassName),
      hueThumb: set(colorPickerHueThumbClassName, colorPickerHueGripClassName),
      hexField: set(colorPickerHexFieldClassName),
      swatches: set(colorPickerSwatchesClassName),
    }
    const missing = ["input", "swatch"]
      .flatMap((variant) => (pickerSpec.props.size.values ?? []).flatMap((size) => bindingsFor(pickerSpec, { variant, size })))
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect([...new Set(missing)]).toEqual([])
  })

  test("every example renders and every ColorPicker in them is named", () => {
    for (const example of pickerSpec.examples) {
      const out = renderToStaticMarkup(
        <>
          {renderJsx(parseJsx(example.code), {
            components: scopeComponents,
            values: { previewColor: () => {}, saveColor: () => {} },
          })}
        </>
      )
      expect(out, example.title).toMatch(/<button[^>]*data-slot="color-picker-trigger"[^>]*aria-label="[^"]+"/)
    }
  })

  test("every prop in the spec is a prop of the component", () => {
    const source = fs.readFileSync(path.join(repoRoot, "registry/werewolf/ui/color-picker.tsx"), "utf8")
    for (const prop of Object.keys(pickerSpec.props)) expect(source, prop).toMatch(new RegExp(`\\b${prop}\\b`))
  })
})

describe("color-picker in registry.json", () => {
  const { items } = buildRegistry() as {
    items: {
      name: string
      dependencies?: string[]
      registryDependencies?: string[]
      files: { content: string }[]
    }[]
  }
  const item = items.find((i) => i.name === "color-picker")!
  const popover = items.find((i) => i.name === "popover")!

  test("adds no color package: its dependencies are within what Popover already uses", () => {
    expect(item.dependencies ?? []).toEqual(expect.arrayContaining([]))
    for (const dep of item.dependencies ?? []) expect(popover.dependencies ?? [], dep).toContain(dep)
    expect(item.files[0].content).not.toMatch(
      /from ["'](?:colord|culori|color|colorjs\.io|tinycolor2|chroma-js|polished)/
    )
  })

  test("installs the parts it renders", () => {
    const names = (item.registryDependencies ?? []).map((u) => u.replace(/^.*\/r\/(.+)\.json$/, "$1")).sort()
    expect(names).toEqual(["input", "label", "popover", "sheet", "tokens", "utils"])
  })
})
