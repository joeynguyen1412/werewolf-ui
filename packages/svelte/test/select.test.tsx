import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"
import { IconWorld as RWorld } from "@tabler/icons-react"

import * as RS from "@/registry/werewolf/ui/select"
import { expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

// The two primitives write the trigger's own bookkeeping (dir, the listbox it controls, autocomplete, the popup it
// opens) differently. Svelte's also keeps the option's value and label on the option, and reads them back for the keyboard.
const IGNORE = /^(?:dir|aria-controls|aria-autocomplete|aria-haspopup|data-state|tabindex|style|data-aria-hidden|aria-hidden|data-dismissable-layer|aria-labelledby|data-side|data-align|data-highlighted|data-value|data-label)$/

// jsdom lays nothing out, so the lists' scrolling calls get no-ops.
Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false

const options = ["Hà Nội", "Đà Nẵng", "Huế"]
const parts = [ui("select", "Select", "SelectTrigger", "SelectValue", "SelectContent", "SelectItem", "SelectGroup", "SelectLabel", "SelectSeparator"), `import IconWorld from "@tabler/icons-svelte-runes/icons/world"`]
const items = options.map((o) => `<SelectItem value="${o}">${o}</SelectItem>`).join("")

describe("Select trigger", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    for (const variant of ["placeholder", "value", "icon", "invalid", "disabled"] as const)
      test(`${size}, ${variant}`, async () => {
        const value = variant === "value" ? "Huế" : undefined
        await (value ? expectClientParity : expectParity)(
          <RS.Select value={value} disabled={variant === "disabled"}>
            <RS.SelectTrigger size={size} invalid={variant === "invalid"} aria-label="City" leadingIcon={variant === "icon" ? <RWorld /> : undefined}>
              <RS.SelectValue placeholder="Pick a city" />
            </RS.SelectTrigger>
            <RS.SelectContent>{options.map((o) => <RS.SelectItem key={o} value={o}>{o}</RS.SelectItem>)}</RS.SelectContent>
          </RS.Select>,
          sv(
            parts,
            `<Select ${value ? `value="${value}"` : ""} disabled={${variant === "disabled"}}>
  <SelectTrigger size="${size}" invalid={${variant === "invalid"}} aria-label="City">${variant === "icon" ? "{#snippet leadingIcon()}<IconWorld />{/snippet}" : ""}<SelectValue placeholder="Pick a city" /></SelectTrigger>
  <SelectContent>${items}</SelectContent>
</Select>`,
          ),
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
      sv(
        parts,
        `<Select open defaultValue="Huế">
  <SelectTrigger aria-label="City"><SelectValue /></SelectTrigger>
  <SelectContent class="max-h-80">
    <SelectGroup><SelectLabel>North</SelectLabel><SelectItem value="Hà Nội">Hà Nội</SelectItem></SelectGroup>
    <SelectSeparator />
    <SelectGroup><SelectLabel>Central</SelectLabel><SelectItem value="Huế">Huế</SelectItem><SelectItem value="Đà Nẵng" disabled>Đà Nẵng</SelectItem></SelectGroup>
  </SelectContent>
</Select>`,
      ),
      { ignore: IGNORE },
    )
  })
})

describe("Select choice", () => {
  test("a press on an option sets the value and shows its words", async () => {
    const { destroy } = await mountSvelte(sv(parts, `<Select open bind:value><SelectTrigger aria-label="City"><SelectValue /></SelectTrigger><SelectContent>${items}</SelectContent></Select><output>{value}</output>`, "let value = $state<string | undefined>()"))
    await new Promise((resolve) => setTimeout(resolve, 20))
    const item = [...document.querySelectorAll<HTMLElement>('[data-slot="select-item"]')].find((el) => el.textContent?.trim() === "Huế")!
    // jsdom has no PointerEvent; a bubbling MouseEvent with pointerType stands in for it. The list picks on pointerup.
    for (const type of ["pointerdown", "pointerup"]) item.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true }), { pointerType: "mouse" }))
    flushSync()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(document.querySelector("output")!.textContent).toBe("Huế")
    expect(document.querySelector('[data-slot="select-value"]')!.textContent).toBe("Huế")
    destroy()
  })
})
