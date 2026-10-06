// @vitest-environment jsdom
// Markup and token bindings, then opening and closing in jsdom. Checklist: WAI-ARIA APG accordion pattern.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/accordion.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  type AccordionProps,
  accordionBodyClassName,
  accordionContentClassName,
  accordionItemClassName,
  accordionTriggerClassName,
} from "@/registry/werewolf/ui/accordion"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const accordionSpec = spec as ComponentSpec

function Faq(props: Partial<AccordionProps>) {
  return (
    <Accordion {...(props as AccordionProps)}>
      <AccordionItem value="refunds">
        <AccordionTrigger>Can I get a refund?</AccordionTrigger>
        <AccordionContent>Yes, within 14 days.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="seats">
        <AccordionTrigger>Can I add more people later?</AccordionTrigger>
        <AccordionContent>At any time from Billing.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="sms" disabled>
        <AccordionTrigger>Text messages</AccordionTrigger>
        <AccordionContent>Not on your plan.</AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

describe("Accordion markup", () => {
  test("each title is a button in an h3, with a decorative caret", () => {
    const out = renderToStaticMarkup(<Faq />)
    expect(out.match(/<h3 data-slot="accordion-heading"[^>]*><button[^>]* aria-expanded="false"/g)).toHaveLength(3)
    expect(out).toMatch(/<svg[^>]* aria-hidden="true"/)
  })

  test("headingLevel sets the level of every title", () => {
    const out = renderToStaticMarkup(<Faq headingLevel={2} />)
    expect(out.match(/<h2 data-slot="accordion-heading"/g)).toHaveLength(3)
    expect(out).not.toContain("<h3")
  })

  test("the open section starts open with its content in a region", () => {
    const out = renderToStaticMarkup(<Faq defaultValue="refunds" />)
    expect(out).toMatch(/aria-expanded="true"[^>]*>Can I get a refund\?/)
    expect(out).toMatch(/<div[^>]* role="region"[^>]*>.*Yes, within 14 days\./)
  })
})

describe("Accordion in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const triggers = () => [...container.querySelectorAll('[data-slot="accordion-trigger"]')] as HTMLButtonElement[]
  const expanded = () => triggers().map((t) => t.getAttribute("aria-expanded"))

  test("single opens one section at a time, and a second press closes it (collapsible by default)", async () => {
    await act(async () => root.render(<Faq />))
    await act(async () => triggers()[0].click())
    expect(expanded()).toEqual(["true", "false", "false"])
    await act(async () => triggers()[1].click())
    expect(expanded()).toEqual(["false", "true", "false"])
    await act(async () => triggers()[1].click())
    expect(expanded()).toEqual(["false", "false", "false"])
  })

  test("multiple keeps every section the user opened", async () => {
    await act(async () => root.render(<Faq type="multiple" />))
    await act(async () => triggers()[0].click())
    await act(async () => triggers()[1].click())
    expect(expanded()).toEqual(["true", "true", "false"])
  })

  test("a disabled section can't be opened", async () => {
    await act(async () => root.render(<Faq />))
    expect(triggers()[2].disabled).toBe(true)
    await act(async () => triggers()[2].click())
    expect(expanded()[2]).toBe("false")
  })
})

describe("Accordion classes", () => {
  test("it opens with a grow and fade only when motion is allowed, and the caret turns only then", () => {
    const content = accordionContentClassName.split(" ")
    expect(content).toEqual(expect.arrayContaining(["starting:opacity-0", "motion-safe:starting:h-0", "duration-medium", "ease-enter"]))
    expect(accordionTriggerClassName.split(" ")).toEqual(expect.arrayContaining(["[&_svg]:motion-safe:transition-transform", "data-[state=open]:[&_svg]:rotate-180"]))
  })

  test("the padding sits inside the part that grows", () => {
    expect(accordionContentClassName.split(" ").filter((c) => /^p[tbxy]?-/.test(c))).toEqual([])
    expect(accordionBodyClassName).toBe("pb-md")
  })
})

describe("Accordion matches components/accordion.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const trigger = new Set(accordionTriggerClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      item: new Set(accordionItemClassName.split(" ")),
      trigger,
      icon: trigger,
      content: new Set(accordionContentClassName.split(" ")),
      body: new Set(accordionBodyClassName.split(" ")),
    }
    const missing = bindingsFor(accordionSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})
