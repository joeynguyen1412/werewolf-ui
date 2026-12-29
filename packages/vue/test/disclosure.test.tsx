import { describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { mount } from "@vue/test-utils"

import * as RA from "@/registry/werewolf/ui/accordion"
import * as RC from "@/registry/werewolf/ui/collapsible"
import * as RS from "@/registry/werewolf/ui/scroll-area"
import * as VA from "@/registry/werewolf/vue/ui/accordion"
import * as VC from "@/registry/werewolf/vue/ui/collapsible"
import * as VS from "@/registry/werewolf/vue/ui/scroll-area"
import { expectParity } from "./helpers/parity"

// The two primitives place the roving tab stop, dir and the trigger's id link differently, with no visible or spoken
// effect.
const IGNORE = /^(?:tabindex|dir|data-orientation|aria-controls|data-disabled)$/

describe("Accordion", () => {
  for (const type of ["single", "multiple"] as const)
    for (const headingLevel of [2, 3] as const)
      test(`${type}, h${headingLevel}`, async () => {
        const defaultValue = type === "single" ? "a" : ["a"]
        await expectParity(
          type === "single" ? (
            <RA.Accordion type="single" defaultValue="a" headingLevel={headingLevel}>
              <RA.AccordionItem value="a"><RA.AccordionTrigger>Shipping</RA.AccordionTrigger><RA.AccordionContent>Two days.</RA.AccordionContent></RA.AccordionItem>
              <RA.AccordionItem value="b" disabled><RA.AccordionTrigger>Returns</RA.AccordionTrigger><RA.AccordionContent>Thirty days.</RA.AccordionContent></RA.AccordionItem>
            </RA.Accordion>
          ) : (
            <RA.Accordion type="multiple" defaultValue={["a"]} headingLevel={headingLevel}>
              <RA.AccordionItem value="a"><RA.AccordionTrigger>Shipping</RA.AccordionTrigger><RA.AccordionContent>Two days.</RA.AccordionContent></RA.AccordionItem>
              <RA.AccordionItem value="b" disabled><RA.AccordionTrigger>Returns</RA.AccordionTrigger><RA.AccordionContent>Thirty days.</RA.AccordionContent></RA.AccordionItem>
            </RA.Accordion>
          ),
          VA.Accordion,
          { type, defaultValue, headingLevel },
          {
            default: () => [
              h(VA.AccordionItem, { value: "a" }, () => [h(VA.AccordionTrigger, null, () => "Shipping"), h(VA.AccordionContent, null, () => "Two days.")]),
              h(VA.AccordionItem, { value: "b", disabled: true }, () => [h(VA.AccordionTrigger, null, () => "Returns"), h(VA.AccordionContent, null, () => "Thirty days.")]),
            ],
          },
          { ignore: IGNORE },
        )
      })
  test("a press opens a section", async () => {
    const wrapper = mount(VA.Accordion, {
      slots: { default: () => [h(VA.AccordionItem, { value: "a" }, () => [h(VA.AccordionTrigger, null, () => "Shipping"), h(VA.AccordionContent, null, () => "Two days.")])] },
    })
    await wrapper.get('[data-slot="accordion-trigger"]').trigger("click")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["a"])
    expect(wrapper.get('[data-slot="accordion-item"]').attributes("data-state")).toBe("open")
  })
})

describe("Collapsible", () => {
  for (const open of [true, false])
    for (const disabled of [false, true])
      test(`${open ? "open" : "closed"}${disabled ? ", disabled" : ""}`, async () => {
        await expectParity(
          <RC.Collapsible defaultOpen={open} disabled={disabled}>
            <RC.CollapsibleTrigger>Details</RC.CollapsibleTrigger>
            <RC.CollapsibleContent>More text.</RC.CollapsibleContent>
          </RC.Collapsible>,
          VC.Collapsible,
          { defaultOpen: open, disabled },
          { default: () => [h(VC.CollapsibleTrigger, null, () => "Details"), h(VC.CollapsibleContent, null, () => "More text.")] },
          { ignore: /^(?:aria-controls)$/ },
        )
      })
  test("a press opens it", async () => {
    const wrapper = mount(VC.Collapsible, { slots: { default: () => [h(VC.CollapsibleTrigger, null, () => "Details"), h(VC.CollapsibleContent, null, () => "More text.")] } })
    expect(wrapper.find('[data-slot="collapsible-content"]').exists()).toBe(false)
    await wrapper.get('[data-slot="collapsible-trigger"]').trigger("click")
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([true])
    expect(wrapper.get('[data-slot="collapsible-body"]').text()).toBe("More text.")
  })
})

describe("ScrollArea", () => {
  for (const orientation of ["vertical", "horizontal", "both"] as const)
    for (const type of ["auto", "always"] as const)
      test(`${orientation}, ${type}`, async () => {
        await expectParity(
          <RS.ScrollArea orientation={orientation} type={type} label="Messages" className="h-40">Rows</RS.ScrollArea>,
          VS.ScrollArea,
          { orientation, type, label: "Messages", class: "h-40" },
          { default: () => "Rows" },
        )
      })
})

describe("ScrollArea focus", () => {
  test("scroll-area.chaining: contains overscroll on the viewport by default", () => {
    const wrapper = mount(VS.ScrollArea, { props: { label: "Log" }, slots: { default: () => "Rows" } })
    expect(wrapper.get('[data-slot="scroll-area-viewport"]').classes()).toContain("overscroll-contain")
    wrapper.unmount()
  })

  test("takes focus itself only while it holds no control", async () => {
    const empty = mount(VS.ScrollArea, { props: { label: "Log" }, slots: { default: () => "Rows" }, attachTo: document.body })
    await nextTick()
    expect(empty.get('[data-slot="scroll-area-viewport"]').attributes("tabindex")).toBe("0")
    empty.unmount()
    const withButton = mount(VS.ScrollArea, { props: { label: "Log" }, slots: { default: () => h("button", "Retry") }, attachTo: document.body })
    await nextTick()
    expect(withButton.get('[data-slot="scroll-area-viewport"]').attributes("tabindex")).toBeUndefined()
    withButton.unmount()
  })
})
