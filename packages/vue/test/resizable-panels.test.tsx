import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import { ResizableHandle as RHandle, ResizablePanel as RPanel, ResizablePanelGroup as RGroup } from "@/registry/werewolf/ui/resizable-panels"
import { ResizableHandle as VHandle, ResizablePanel as VPanel, ResizablePanelGroup as VGroup } from "@/registry/werewolf/vue/ui/resizable-panels"
import { expectParity } from "./helpers/parity"

describe("ResizablePanels", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(orientation, async () => {
      await expectParity(
        <RGroup orientation={orientation}>
          <RPanel defaultSize={25} minSize={20}>Nav</RPanel>
          <RHandle label="Resize nav" withHandle />
          <RPanel>Main</RPanel>
          <RHandle label="Resize main" />
          <RPanel maxSize={30}>Aside</RPanel>
        </RGroup>,
        VGroup,
        { orientation },
        {
          default: () => [
            h(VPanel, { defaultSize: 25, minSize: 20 }, () => "Nav"),
            h(VHandle, { label: "Resize nav", withHandle: true }),
            h(VPanel, null, () => "Main"),
            h(VHandle, { label: "Resize main" }),
            h(VPanel, { maxSize: 30 }, () => "Aside"),
          ],
        },
      )
    })

  test("arrow keys, Home and End move a handle within its limits and emit the layout", async () => {
    const wrapper = mount(VGroup, {
      slots: {
        default: () => [h(VPanel, { defaultSize: 30 }, () => "A"), h(VHandle, { label: "Resize" }), h(VPanel, null, () => "B")],
      },
    })
    const handle = wrapper.find('[data-slot="resizable-handle"]')
    await handle.trigger("keydown", { key: "ArrowRight" })
    expect(handle.attributes("aria-valuenow")).toBe("35")
    expect(wrapper.emitted("layout")?.at(-1)).toEqual([[35, 65]])
    await handle.trigger("keydown", { key: "Home" })
    expect(handle.attributes("aria-valuenow")).toBe("10")
    await handle.trigger("keydown", { key: "End" })
    expect(handle.attributes("aria-valuenow")).toBe("90")
    expect(wrapper.findAll('[data-slot="resizable-panel"]')[1].attributes("style")).toContain("flex-grow: 10")
  })
})
