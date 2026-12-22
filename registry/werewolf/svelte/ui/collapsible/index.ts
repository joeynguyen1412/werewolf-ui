import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes, HTMLButtonAttributes } from "svelte/elements"

export { default as Collapsible } from "./Collapsible.svelte"
export { default as CollapsibleTrigger } from "./CollapsibleTrigger.svelte"
export { default as CollapsibleContent } from "./CollapsibleContent.svelte"

// Token bindings mirror components/collapsible.spec.json. Single disclosure section without Accordion's heading wrapper.
export const collapsibleClassName = "flex w-full flex-col"

export const collapsibleTriggerClassName = [
  "relative inline-flex w-fit items-center gap-xs rounded-element px-sm py-xs min-h-(--size-element-sm) text-start",
  "font-sans text-sm font-medium text-text-primary",
  // Transparent ::before keeps compact triggers at least size-target-min (44px on touch) without inflating visual height.
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control fades overlays and scale without fading the focus ring.
  "transition-control duration-fast ease-standard",
  "motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary disabled:[&_svg]:text-icon-disabled",
].join(" ")

// Height animates to and from auto where interpolate-size is supported; elsewhere it opens in one step and fades on exit.
export const collapsibleContentClassName = [
  "overflow-hidden font-sans text-sm text-text-secondary",
  "[interpolate-size:allow-keywords] transition-[height,opacity] duration-medium ease-enter",
  "not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:h-0",
  "data-[state=closed]:animate-exit-collapse",
].join(" ")

// Padding sits inside the animated container so nothing peeks out while height starts or ends at zero.
export const collapsibleBodyClassName = "py-sm"

// What the parts of a Collapsible share.
export const collapsibleKey = Symbol("werewolf-collapsible")
export type CollapsibleContext = { readonly open: boolean; readonly disabled: boolean; readonly contentId: string; toggle(): void }

export type CollapsibleProps = {
  /** Controls the section with bind:open; leave it out and the section keeps its own state from defaultOpen. */
  open?: boolean
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Prevents opening or closing the section. */
  disabled?: boolean
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children">

export type CollapsibleTriggerProps = {
  disabled?: boolean
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLButtonAttributes, "class" | "children" | "disabled">

export type CollapsibleContentProps = {
  /** Keeps the content on the page, hidden, while the section is closed. */
  forceMount?: boolean
  id?: string
  class?: ClassValue
  children?: Snippet
}
