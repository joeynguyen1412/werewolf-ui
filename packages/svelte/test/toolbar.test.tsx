import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Button as RButton } from "@/registry/werewolf/ui/button"
import * as RG from "@/registry/werewolf/ui/toggle-group"
import * as RT from "@/registry/werewolf/ui/toolbar"
import { compositeStep } from "@/registry/werewolf/svelte/lib/composite-focus.svelte"
import { expectClientParity, mountSvelte, sv, ui } from "./helpers/parity"

// Which control holds the Tab stop is set once mounted, and dir is each group primitive's own.
const IGNORE = /^(?:tabindex|dir|data-active)$/
const parts = [ui("toolbar", "Toolbar", "ToolbarGroup", "ToolbarSeparator"), ui("toggle-group", "ToggleGroup", "ToggleGroupItem"), ui("button", "Button")]

describe("Toolbar", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(orientation, async () => {
      await expectClientParity(
        <RT.Toolbar aria-label="Formatting" orientation={orientation}>
          <RT.ToolbarGroup aria-label="Style">
            <RG.ToggleGroup type="multiple" aria-label="Text style">
              <RG.ToggleGroupItem value="bold" aria-label="Bold">B</RG.ToggleGroupItem>
              <RG.ToggleGroupItem value="italic" aria-label="Italic">I</RG.ToggleGroupItem>
            </RG.ToggleGroup>
          </RT.ToolbarGroup>
          <RT.ToolbarSeparator />
          <RButton variant="ghost">Share</RButton>
        </RT.Toolbar>,
        sv(
          parts,
          `<Toolbar aria-label="Formatting" orientation="${orientation}">
  <ToolbarGroup aria-label="Style"><ToggleGroup type="multiple" aria-label="Text style"><ToggleGroupItem value="bold" aria-label="Bold">B</ToggleGroupItem><ToggleGroupItem value="italic" aria-label="Italic">I</ToggleGroupItem></ToggleGroup></ToolbarGroup>
  <ToolbarSeparator />
  <Button variant="ghost">Share</Button>
</Toolbar>`,
        ),
        { ignore: IGNORE },
      )
    })

  test("one Tab stop, and the arrow keys move through every control", async () => {
    const { host, destroy } = await mountSvelte(
      sv(parts, `<Toolbar aria-label="Formatting"><ToggleGroup type="multiple" aria-label="Text style"><ToggleGroupItem value="bold" aria-label="Bold">B</ToggleGroupItem><ToggleGroupItem value="italic" aria-label="Italic">I</ToggleGroupItem></ToggleGroup><Button>Share</Button></Toolbar>`),
    )
    flushSync()
    const buttons = [...host.querySelectorAll("button")]
    const key = (button: HTMLElement, name: string) => button.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
    expect(buttons.map((b) => b.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"])
    buttons[0].focus()
    key(buttons[0], "ArrowRight")
    key(buttons[1], "ArrowRight")
    expect(document.activeElement).toBe(buttons[2])
    expect(buttons.map((b) => b.getAttribute("tabindex"))).toEqual(["-1", "-1", "0"])
    key(buttons[2], "Home")
    expect(document.activeElement).toBe(buttons[0])
    destroy()
  })

  test("the step rule follows the writing direction and wraps", () => {
    const options = { orientation: "horizontal" as const, loop: true, dir: "rtl" as const }
    expect(compositeStep(0, 3, "ArrowLeft", options)).toBe(1)
    expect(compositeStep(0, 3, "ArrowRight", options)).toBe(2)
    expect(compositeStep(2, 3, "ArrowLeft", { ...options, loop: false })).toBe(2)
    expect(compositeStep(1, 3, "ArrowDown", options)).toBeNull()
  })
})
