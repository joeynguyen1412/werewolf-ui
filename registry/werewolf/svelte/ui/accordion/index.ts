import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes, HTMLButtonAttributes } from "svelte/elements"

export { default as Accordion } from "./Accordion.svelte"
export { default as AccordionItem } from "./AccordionItem.svelte"
export { default as AccordionTrigger } from "./AccordionTrigger.svelte"
export { default as AccordionContent } from "./AccordionContent.svelte"

// Token bindings mirror components/accordion.spec.json. Sections that open in place: a row per section with its title
// and a caret that turns, a divider under each section.
export const accordionClassName = "flex w-full flex-col"

export const accordionItemClassName = "border-b border-border"

export const accordionTriggerClassName = [
  "flex min-h-(--size-element-md) flex-1 items-center justify-between gap-sm py-md text-start",
  "rounded-inner font-sans text-sm font-medium text-text-primary",
  "outline-hidden hover:underline focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled",
  // The caret: 16px, secondary, half a turn when open, only when the user allows motion.
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary disabled:[&_svg]:text-icon-disabled",
  "[&_svg]:transition-none [&_svg]:motion-safe:transition-transform [&_svg]:duration-medium [&_svg]:ease-standard data-[state=open]:[&_svg]:rotate-180",
].join(" ")

// Opens by growing from no height to its own, and fading in, only when the user allows motion; without it, it only
// fades. It closes the same way in reverse (ease-exit). The height needs a browser that can animate to and from auto;
// elsewhere it opens in one step, and on close it fades, then folds in one step.
export const accordionContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "starting:opacity-0 motion-safe:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

// The padding sits inside the part that grows, so nothing shows while it starts from no height.
export const accordionBodyClassName = "pb-md"

export type HeadingLevel = 2 | 3 | 4

// What the parts of an Accordion share: which sections are open, the level of the heading around each trigger (set
// once on Accordion so it fits the page's outline), and each section's own state.
export const accordionKey = Symbol("werewolf-accordion")
export type AccordionContext = {
  readonly headingLevel: HeadingLevel
  readonly orientation: "vertical" | "horizontal"
  readonly disabled: boolean
  isOpen(value: string): boolean
  toggle(value: string): void
}
export const accordionItemKey = Symbol("werewolf-accordion-item")
export type AccordionItemContext = {
  readonly value: string
  readonly open: boolean
  readonly disabled: boolean
  readonly triggerId: string
  readonly contentId: string
}

export type AccordionProps = {
  /** single opens one section at a time and can close it again by default (collapsible); multiple opens any. */
  type?: "single" | "multiple"
  /** The open section (single) or sections (multiple): bind it with bind:value. */
  value?: string | string[]
  defaultValue?: string | string[]
  onValueChange?: (value: string | string[]) => void
  /** single only: whether the open section closes on a second press. */
  collapsible?: boolean
  disabled?: boolean
  /** The level of the heading that holds each trigger: 3 under a page's h2 sections. */
  headingLevel?: HeadingLevel
  dir?: "ltr" | "rtl"
  orientation?: "vertical" | "horizontal"
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "dir">

export type AccordionItemProps = {
  value: string
  disabled?: boolean
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children">

export type AccordionTriggerProps = { class?: ClassValue; children?: Snippet } & Omit<HTMLButtonAttributes, "class" | "children">

export type AccordionContentProps = { class?: ClassValue; children?: Snippet; id?: string }
