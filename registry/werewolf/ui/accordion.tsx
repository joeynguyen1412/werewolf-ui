"use client"

import * as React from "react"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { IconChevronDown } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { accessibleName, isControlDisabled, labelledName, pressElement, useAgentControl } from "@/registry/werewolf/lib/agent-control"

// Token bindings mirror components/accordion.spec.json. Sections that open in place: a row per section with its title
// and a caret that turns, a divider under each section.
const accordionClassName = "flex w-full flex-col"

const accordionItemClassName = "border-b border-border"

const accordionTriggerClassName = [
  "flex min-h-(--size-element-md) flex-1 items-center justify-between gap-sm py-md text-start",
  "rounded-inner font-sans text-sm font-medium text-text-primary",
  "outline-hidden hover:underline focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled",
  // The caret: 16px, secondary, half a turn when open, only when the user allows motion.
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary disabled:[&_svg]:text-icon-disabled",
  "[&_svg]:motion-safe:transition-transform [&_svg]:duration-medium [&_svg]:ease-standard data-[state=open]:[&_svg]:rotate-180",
].join(" ")

// Opens by growing from no height to its own, and fading in, only when the user allows motion; without it, it only
// fades. It closes the same way in reverse (ease-exit). The height needs a browser that can animate to and from auto;
// elsewhere it opens in one step, and on close it fades, then folds in one step.
const accordionContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

// The padding sits inside the part that grows, so nothing shows while it starts from no height.
const accordionBodyClassName = "pb-md"

type HeadingLevel = 2 | 3 | 4

// The level of the heading around each trigger, set once on Accordion so it fits the page's outline.
const HeadingLevelContext = React.createContext<HeadingLevel>(3)

type Own = {
  /** The level of the heading that holds each trigger: 3 under a page's h2 sections. */
  headingLevel?: HeadingLevel
}

type AccordionProps =
  | (Omit<AccordionPrimitive.AccordionSingleProps, "type"> & Own & { type?: "single" })
  | (Omit<AccordionPrimitive.AccordionMultipleProps, "type"> & Own & { type: "multiple" })

/**
 * Registers an Accordion by its root: which sections are open, and expand, collapse and toggle actions that press a
 * section's trigger. A section is named by its AccordionItem value or by its trigger's label.
 */
function useAgentAccordion(ref: React.RefObject<HTMLDivElement | null>, type: "single" | "multiple") {
  const sections = () => {
    const root = ref.current
    if (!root) return []
    return [...root.querySelectorAll<HTMLElement>('[data-slot="accordion-item"]')]
      .filter((item) => item.closest('[data-slot="accordion"]') === root)
      .map((item) => {
        const trigger = [...item.querySelectorAll<HTMLElement>('[data-slot="accordion-trigger"]')].find(
          (candidate) => candidate.closest('[data-slot="accordion-item"]') === item
        )
        return { item, trigger, value: item.getAttribute("data-value") ?? "", open: item.getAttribute("data-state") === "open" }
      })
  }
  const section = (value: unknown) => {
    const target = sections().find((entry) => entry.value === String(value) || (entry.trigger && accessibleName(entry.trigger) === String(value)))
    if (!target?.trigger) throw new Error(`No section ${String(value)}.`)
    if (isControlDisabled(target.trigger)) throw new Error(`${String(value)} is disabled.`)
    return target as typeof target & { trigger: HTMLElement }
  }
  useAgentControl({
    kind: "accordion",
    name: () => (ref.current ? labelledName(ref.current) : "") || "accordion",
    element: () => ref.current,
    state: () => {
      const list = sections()
      const open = list.filter((entry) => entry.open).map((entry) => entry.value)
      return {
        type,
        value: type === "single" ? (open[0] ?? null) : open,
        items: list.map((entry) => ({
          value: entry.value,
          label: entry.trigger ? accessibleName(entry.trigger) : "",
          open: entry.open,
          disabled: entry.trigger ? isControlDisabled(entry.trigger) : true,
        })),
      }
    },
    actions: {
      expand: ({ value }) => {
        const target = section(value)
        if (!target.open) pressElement(target.trigger)
      },
      collapse: ({ value }) => {
        const target = section(value)
        if (target.open) pressElement(target.trigger)
      },
      toggle: ({ value }) => pressElement(section(value).trigger),
    },
  })
}

// single opens one section at a time and, unlike the primitive, can close it again by default (collapsible).
function Accordion(props: AccordionProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  useAgentAccordion(rootRef, props.type === "multiple" ? "multiple" : "single")
  if (props.type === "multiple") {
    const { className, headingLevel = 3, ...rest } = props
    return (
      <HeadingLevelContext.Provider value={headingLevel}>
        <AccordionPrimitive.Root ref={rootRef} data-slot="accordion" {...rest} type="multiple" className={cn(accordionClassName, className)} />
      </HeadingLevelContext.Provider>
    )
  }
  const { className, headingLevel = 3, collapsible = true, ...rest } = props
  return (
    <HeadingLevelContext.Provider value={headingLevel}>
      <AccordionPrimitive.Root
        ref={rootRef}
        data-slot="accordion"
        {...rest}
        type="single"
        collapsible={collapsible}
        className={cn(accordionClassName, className)}
      />
    </HeadingLevelContext.Provider>
  )
}

function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item data-slot="accordion-item" data-value={props.value} className={cn(accordionItemClassName, className)} {...props} />
  )
}

function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  const Heading = `h${React.useContext(HeadingLevelContext)}` as const
  return (
    <AccordionPrimitive.Header asChild>
      <Heading data-slot="accordion-heading" className="flex">
        <AccordionPrimitive.Trigger data-slot="accordion-trigger" className={cn(accordionTriggerClassName, className)} {...props}>
          {children}
          <IconChevronDown size={16} aria-hidden="true" />
        </AccordionPrimitive.Trigger>
      </Heading>
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content data-slot="accordion-content" className={accordionContentClassName} {...props}>
      <div className={cn(accordionBodyClassName, className)}>{children}</div>
    </AccordionPrimitive.Content>
  )
}

export {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  accordionBodyClassName,
  accordionClassName,
  accordionContentClassName,
  accordionItemClassName,
  accordionTriggerClassName,
  type AccordionProps,
}
