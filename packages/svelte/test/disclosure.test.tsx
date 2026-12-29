import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RA from "@/registry/werewolf/ui/accordion"
import * as RC from "@/registry/werewolf/ui/collapsible"
import * as RS from "@/registry/werewolf/ui/scroll-area"
import { Avatar as ReactAvatar } from "@/registry/werewolf/ui/avatar"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

describe("Accordion", () => {
  const imp = ui("accordion", "Accordion", "AccordionItem", "AccordionTrigger", "AccordionContent")
  for (const type of ["single", "multiple"] as const)
    for (const headingLevel of [2, 3] as const)
      test(`${type}, h${headingLevel}`, async () => {
        const items = (
          <>
            <RA.AccordionItem value="a"><RA.AccordionTrigger>Shipping</RA.AccordionTrigger><RA.AccordionContent>Two days.</RA.AccordionContent></RA.AccordionItem>
            <RA.AccordionItem value="b" disabled><RA.AccordionTrigger>Returns</RA.AccordionTrigger><RA.AccordionContent>Thirty days.</RA.AccordionContent></RA.AccordionItem>
          </>
        )
        await expectParity(
          type === "single" ? (
            <RA.Accordion type="single" defaultValue="a" headingLevel={headingLevel}>{items}</RA.Accordion>
          ) : (
            <RA.Accordion type="multiple" defaultValue={["a"]} headingLevel={headingLevel}>{items}</RA.Accordion>
          ),
          sv(imp, `<Accordion type="${type}" defaultValue={${type === "single" ? '"a"' : '["a"]'}} headingLevel={${headingLevel}}>
  <AccordionItem value="a"><AccordionTrigger>Shipping</AccordionTrigger><AccordionContent>Two days.</AccordionContent></AccordionItem>
  <AccordionItem value="b" disabled><AccordionTrigger>Returns</AccordionTrigger><AccordionContent>Thirty days.</AccordionContent></AccordionItem>
</Accordion>`),
          { ignore: /^style$/ },
        )
      })
  test("a press opens a section, and the arrow keys move between triggers", async () => {
    const { host, destroy } = await mountSvelte(
      sv(imp, `<Accordion bind:value>
  <AccordionItem value="a"><AccordionTrigger>Shipping</AccordionTrigger><AccordionContent>Two days.</AccordionContent></AccordionItem>
  <AccordionItem value="b"><AccordionTrigger>Returns</AccordionTrigger><AccordionContent>Thirty days.</AccordionContent></AccordionItem>
</Accordion><output>{value}</output>`, `let value = $state<string | string[] | undefined>()`),
    )
    const triggers = host.querySelectorAll<HTMLButtonElement>('[data-slot="accordion-trigger"]')
    triggers[0].click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("a")
    expect(host.querySelector('[data-slot="accordion-item"]')!.getAttribute("data-state")).toBe("open")
    triggers[0].focus()
    triggers[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
    expect(document.activeElement).toBe(triggers[1])
    triggers[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
    expect(document.activeElement).toBe(triggers[0])
    destroy()
  })
})

describe("Collapsible", () => {
  const imp = ui("collapsible", "Collapsible", "CollapsibleTrigger", "CollapsibleContent")
  for (const open of [true, false])
    for (const disabled of [false, true])
      test(`${open ? "open" : "closed"}${disabled ? ", disabled" : ""}`, async () => {
        await expectParity(
          <RC.Collapsible defaultOpen={open} disabled={disabled}>
            <RC.CollapsibleTrigger>Details</RC.CollapsibleTrigger>
            <RC.CollapsibleContent>More text.</RC.CollapsibleContent>
          </RC.Collapsible>,
          sv(imp, `<Collapsible defaultOpen={${open}} disabled={${disabled}}>
  <CollapsibleTrigger>Details</CollapsibleTrigger>
  <CollapsibleContent>More text.</CollapsibleContent>
</Collapsible>`),
          { ignore: /^aria-controls$/ },
        )
      })
  test("a press opens it", async () => {
    const { host, destroy } = await mountSvelte(
      sv(imp, `<Collapsible bind:open><CollapsibleTrigger>Details</CollapsibleTrigger><CollapsibleContent>More text.</CollapsibleContent></Collapsible><output>{open}</output>`, `let open = $state(false)`),
    )
    expect(host.querySelector('[data-slot="collapsible-content"]')).toBeNull()
    host.querySelector<HTMLButtonElement>('[data-slot="collapsible-trigger"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("true")
    expect(host.querySelector('[data-slot="collapsible-body"]')!.textContent).toBe("More text.")
    destroy()
  })
})

describe("Avatar", () => {
  const imp = ui("avatar", "Avatar")
  for (const variant of ["soft", "solid"] as const)
    for (const size of ["xs", "sm", "md", "lg", "xl"] as const)
      test(`${variant} ${size}`, async () => {
        await expectParity(<ReactAvatar variant={variant} size={size} alt="Ada Lovelace" name="Ada Lovelace" />, sv(imp, `<Avatar variant="${variant}" size="${size}" alt="Ada Lovelace" name="Ada Lovelace" />`))
      })
  test.each([
    [{ alt: "Ada", color: "teal", shape: "square" }, `alt="Ada" color="teal" shape="square"`],
    [{ alt: "Ada", status: "online" }, `alt="Ada" status="online"`],
    [{ alt: "", status: "away", statusLabel: "Vắng mặt" }, `alt="" status="away" statusLabel="Vắng mặt"`],
    [{ alt: "" }, `alt=""`],
  ] as const)("%o", async (reactProps, attrs) => {
    await expectParity(<ReactAvatar {...(reactProps as unknown as { alt: string })}>AL</ReactAvatar>, sv(imp, `<Avatar ${attrs}>AL</Avatar>`))
  })
  test("keeps the photo out until it loads, with the initials showing", async () => {
    const { host, destroy } = await mountSvelte(sv(imp, `<Avatar alt="Ada" src="/ada.png" class="ring-2">AL</Avatar>`))
    const root = host.querySelector<HTMLElement>('[data-slot="avatar"]')!
    expect(root.className).toContain("ring-2")
    expect(root.querySelector('[data-slot="avatar-image"]')).toBeNull()
    expect(root.querySelector('[data-slot="avatar-fallback"]')!.textContent!.trim()).toBe("AL")
    destroy()
  })
})

describe("ScrollArea", () => {
  for (const orientation of ["vertical", "horizontal", "both"] as const)
    for (const type of ["auto", "always"] as const)
      test(`${orientation}, ${type}`, async () => {
        await expectParity(
          <RS.ScrollArea orientation={orientation} type={type} label="Messages" className="h-40">Rows</RS.ScrollArea>,
          sv(ui("scroll-area", "ScrollArea"), `<ScrollArea orientation="${orientation}" type="${type}" label="Messages" class="h-40">Rows</ScrollArea>`),
        )
      })
  test("scroll-area.chaining: contains overscroll on the viewport by default", async () => {
    const mounted = await mountSvelte(sv(ui("scroll-area", "ScrollArea"), `<ScrollArea label="Log">Rows</ScrollArea>`))
    flushSync()
    expect(mounted.host.querySelector('[data-slot="scroll-area-viewport"]')!.classList.contains("overscroll-contain")).toBe(true)
    mounted.destroy()
  })
  test("takes focus itself only while it holds no control", async () => {
    const empty = await mountSvelte(sv(ui("scroll-area", "ScrollArea"), `<ScrollArea label="Log">Rows</ScrollArea>`))
    flushSync()
    expect(empty.host.querySelector('[data-slot="scroll-area-viewport"]')!.getAttribute("tabindex")).toBe("0")
    empty.destroy()
    const withButton = await mountSvelte(sv(ui("scroll-area", "ScrollArea"), `<ScrollArea label="Log"><button>Retry</button></ScrollArea>`))
    flushSync()
    expect(withButton.host.querySelector('[data-slot="scroll-area-viewport"]')!.getAttribute("tabindex")).toBeNull()
    withButton.destroy()
  })
})
