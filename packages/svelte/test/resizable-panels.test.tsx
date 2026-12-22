import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { ResizableHandle as RHandle, ResizablePanel as RPanel, ResizablePanelGroup as RGroup } from "@/registry/werewolf/ui/resizable-panels"
import { expectClientParity, mountSvelte, sv, svelteHtml, ui } from "./helpers/parity"

const parts = ui("resizable-panels", "ResizablePanelGroup", "ResizablePanel", "ResizableHandle")

describe("ResizablePanels", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(`${orientation}, once mounted`, async () => {
      // The panels and their ids are generated, so the ids a handle points at are compared by shape only.
      await expectClientParity(
        <RGroup orientation={orientation}>
          <RPanel defaultSize={25} minSize={20}>Nav</RPanel>
          <RHandle label="Resize nav" withHandle />
          <RPanel>Main</RPanel>
          <RHandle label="Resize main" />
          <RPanel maxSize={30}>Aside</RPanel>
        </RGroup>,
        sv(
          parts,
          `<ResizablePanelGroup {...p}>
  <ResizablePanel defaultSize={25} minSize={20}>Nav</ResizablePanel>
  <ResizableHandle label="Resize nav" withHandle />
  <ResizablePanel>Main</ResizablePanel>
  <ResizableHandle label="Resize main" />
  <ResizablePanel maxSize={30}>Aside</ResizablePanel>
</ResizablePanelGroup>`,
          "let p = $props()",
        ),
        { props: { orientation } },
      )
    })

  test("on the server every panel draws its share when each has a defaultSize", async () => {
    const html = await svelteHtml(sv(parts, `<ResizablePanelGroup><ResizablePanel defaultSize={30}>A</ResizablePanel><ResizableHandle label="R" /><ResizablePanel defaultSize={70}>B</ResizablePanel></ResizablePanelGroup>`))
    expect(html).toMatch(/flex-grow: 30/)
    expect(html).toMatch(/flex-grow: 70/)
  })

  test("arrow keys, Home and End move a handle within its limits and give the layout", async () => {
    const layouts: number[][] = []
    const { host, destroy } = await mountSvelte(
      sv(parts, `<ResizablePanelGroup onLayout={p.onLayout}><ResizablePanel defaultSize={30}>A</ResizablePanel><ResizableHandle label="Resize" /><ResizablePanel>B</ResizablePanel></ResizablePanelGroup>`, "let p = $props()"),
      { onLayout: (sizes: number[]) => layouts.push(sizes) },
    )
    const handle = host.querySelector<HTMLElement>('[data-slot="resizable-handle"]')!
    const key = (name: string) => {
      handle.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
      flushSync()
    }
    key("ArrowRight")
    expect(handle.getAttribute("aria-valuenow")).toBe("35")
    expect(layouts.at(-1)).toEqual([35, 65])
    key("Home")
    expect(handle.getAttribute("aria-valuenow")).toBe("10")
    key("End")
    expect(handle.getAttribute("aria-valuenow")).toBe("90")
    expect(host.querySelectorAll('[data-slot="resizable-panel"]')[1].getAttribute("style")).toContain("flex-grow: 10")
    destroy()
  })
})
