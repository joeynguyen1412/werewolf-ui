import { afterEach, describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import * as RC from "@/registry/werewolf/ui/color-picker"
import { expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const IGNORE = /^(?:style|tabindex|data-dismissable-layer|data-aria-hidden|aria-hidden|aria-controls|aria-haspopup|aria-expanded|data-state|data-side|data-align|dir|id)$/
const SWATCHES = ["#e11d48", "#2563eb", "#16a34a"]
const imports = ui("color-picker", "ColorPicker")
const picker = (attrs: string, content = "") => sv(imports, `<ColorPicker ${attrs}>${content}</ColorPicker>`)
const settle = async () => {
  flushSync()
  await tick()
  flushSync()
}

afterEach(() => {
  document.body.innerHTML = ""
})

describe("ColorPicker", () => {
  for (const variant of ["input", "swatch"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${variant} trigger, ${size}`, async () => {
        await expectParity(
          <RC.ColorPicker aria-label="Accent color" variant={variant} size={size} defaultValue="#3366FF" name="accent" />,
          picker(`aria-label="Accent color" variant="${variant}" size="${size}" defaultValue="#3366FF" name="accent"`),
          { ignore: IGNORE },
        )
      })
  test("trigger label, labelled by, invalid, disabled", async () => {
    await expectParity(
      <RC.ColorPicker aria-labelledby="brand" triggerLabel="Brand" invalid disabled />,
      picker(`aria-labelledby="brand" triggerLabel="Brand" invalid disabled`),
      { ignore: new RegExp(`${IGNORE.source}|^aria-labelledby$`) },
    )
  })
  test("inline panel", async () => {
    await expectParity(
      <RC.ColorPicker variant="inline" aria-label="Fill" title="Fill" defaultValue="#808080" swatches={SWATCHES} hexPlaceholder="#000000">
        <p>Reset</p>
      </RC.ColorPicker>,
      picker(`variant="inline" aria-label="Fill" title="Fill" defaultValue="#808080" swatches={${JSON.stringify(SWATCHES)}} hexPlaceholder="#000000"`, `<p>Reset</p>`),
      { ignore: IGNORE },
    )
  })
  test("open Popover", async () => {
    await expectClientParity(
      <RC.ColorPicker aria-label="Accent" defaultOpen defaultValue="#2563eb" swatches={SWATCHES} title="Accent" showHexField={false} />,
      picker(`aria-label="Accent" defaultOpen defaultValue="#2563eb" swatches={${JSON.stringify(SWATCHES)}} title="Accent" showHexField={false}`),
      // The panel's own primitive names it after the trigger in Svelte.
      { ignore: new RegExp(`${IGNORE.source}|^aria-labelledby$`) },
    )
  })
})

describe("ColorPicker behavior", () => {
  const thumbs = () => [...document.querySelectorAll<HTMLElement>('[role="slider"]')]
  const events = (changes: string[], commits: string[]) => ({ changes, commits })
  const handlers = `onValueChange={(v) => p.changes.push(v)} onValueCommit={(v) => p.commits.push(v)}`

  test("arrow keys move the area and the hue, and each step commits", async () => {
    const changes: string[] = []
    const commits: string[] = []
    const { destroy } = await mountSvelte(sv(imports, `<ColorPicker variant="inline" aria-label="Fill" defaultValue="#ff0000" ${handlers} />`, `let p = $props()`), events(changes, commits))
    const [area, hue] = thumbs()
    area.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
    flushSync()
    expect(changes.at(-1)).toBe("#fc0000")
    expect(commits.at(-1)).toBe("#fc0000")
    expect(area.getAttribute("aria-valuetext")).toBe("#fc0000, brightness 99%")
    hue.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }))
    flushSync()
    expect(hue.getAttribute("aria-valuenow")).toBe("359")
    destroy()
  })
  test("a typed hex applies on Enter, a bad one shows the error", async () => {
    const changes: string[] = []
    const commits: string[] = []
    const { destroy } = await mountSvelte(sv(imports, `<ColorPicker variant="inline" aria-label="Fill" hexError="Not a color" ${handlers} />`, `let p = $props()`), events(changes, commits))
    const input = document.querySelector<HTMLInputElement>('[data-slot="color-picker-hex"] input')!
    input.value = "zz"
    input.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    expect(document.querySelector('[role="alert"]')?.textContent).toBe("Not a color")
    input.value = "#0f0"
    input.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    await settle()
    expect(commits.at(-1)).toBe("#00ff00")
    expect(input.value).toBe("#00ff00")
    destroy()
  })
  test("a preset picks its color", async () => {
    const changes: string[] = []
    const { destroy } = await mountSvelte(sv(imports, `<ColorPicker variant="inline" aria-label="Fill" swatches={${JSON.stringify(SWATCHES)}} ${handlers} />`, `let p = $props()`), events(changes, []))
    document.querySelector<HTMLButtonElement>('[aria-label="#2563eb"]')!.click()
    flushSync()
    expect(changes.at(-1)).toBe("#2563eb")
    expect(document.querySelector('[aria-label="#2563eb"]')!.getAttribute("aria-pressed")).toBe("true")
    destroy()
  })
  test("follows bind:value", async () => {
    const { host, destroy } = await mountSvelte(sv(imports, `<ColorPicker aria-label="Fill" bind:value /><button id="set" onclick={() => (value = "#ABCDEF")}>Set</button>`, `let value = $state("#111111")`))
    host.querySelector<HTMLButtonElement>("#set")!.click()
    flushSync()
    expect(document.querySelector('[data-slot="color-picker-trigger"]')!.getAttribute("aria-label")).toBe("Fill, #abcdef")
    destroy()
  })
})
