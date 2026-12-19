import { describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { mount } from "@vue/test-utils"

import * as RT from "@/registry/werewolf/ui/toolbar"
import * as RG from "@/registry/werewolf/ui/toggle-group"
import { Button as RButton } from "@/registry/werewolf/ui/button"
import * as VT from "@/registry/werewolf/vue/ui/toolbar"
import * as VG from "@/registry/werewolf/vue/ui/toggle-group"
import { Button as VButton } from "@/registry/werewolf/vue/ui/button"
import { compositeStep } from "@/registry/werewolf/vue/lib/composite-focus"
import { expectClientParity } from "./helpers/parity"

// Which control holds the Tab stop is set once mounted, and dir is each group primitive's own.
const IGNORE = /^(?:tabindex|dir|data-active)$/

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
        VT.Toolbar,
        { "aria-label": "Formatting", orientation },
        {
          default: () => [
            h(VT.ToolbarGroup, { "aria-label": "Style" }, () =>
              h(VG.ToggleGroup, { type: "multiple", "aria-label": "Text style" }, () => [
                h(VG.ToggleGroupItem, { value: "bold", "aria-label": "Bold" }, () => "B"),
                h(VG.ToggleGroupItem, { value: "italic", "aria-label": "Italic" }, () => "I"),
              ]),
            ),
            h(VT.ToolbarSeparator),
            h(VButton, { variant: "ghost" }, () => "Share"),
          ],
        },
        { ignore: IGNORE },
      )
    })

  test("one Tab stop, and the arrow keys move through every control", async () => {
    const wrapper = mount(VT.Toolbar, {
      props: { "aria-label": "Formatting" },
      slots: {
        default: () => [
          h(VG.ToggleGroup, { type: "multiple", "aria-label": "Text style" }, () => [
            h(VG.ToggleGroupItem, { value: "bold", "aria-label": "Bold" }, () => "B"),
            h(VG.ToggleGroupItem, { value: "italic", "aria-label": "Italic" }, () => "I"),
          ]),
          h(VButton, null, () => "Share"),
        ],
      },
      attachTo: document.body,
    })
    await nextTick()
    const buttons = wrapper.findAll("button")
    expect(buttons.map((b) => b.attributes("tabindex"))).toEqual(["0", "-1", "-1"])
    ;(buttons[0].element as HTMLElement).focus()
    await buttons[0].trigger("keydown", { key: "ArrowRight" })
    await buttons[1].trigger("keydown", { key: "ArrowRight" })
    expect(document.activeElement).toBe(buttons[2].element)
    expect(buttons.map((b) => b.attributes("tabindex"))).toEqual(["-1", "-1", "0"])
    await buttons[2].trigger("keydown", { key: "Home" })
    expect(document.activeElement).toBe(buttons[0].element)
    wrapper.unmount()
  })

  test("the step rule follows the writing direction and wraps", () => {
    const options = { orientation: "horizontal" as const, loop: true, dir: "rtl" as const }
    expect(compositeStep(0, 3, "ArrowLeft", options)).toBe(1)
    expect(compositeStep(0, 3, "ArrowRight", options)).toBe(2)
    expect(compositeStep(2, 3, "ArrowLeft", { ...options, loop: false })).toBe(2)
    expect(compositeStep(1, 3, "ArrowDown", options)).toBeNull()
  })
})
