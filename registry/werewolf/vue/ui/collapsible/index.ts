import type { HTMLAttributes } from "vue"

export { default as Collapsible } from "./Collapsible.vue"
export { default as CollapsibleTrigger } from "./CollapsibleTrigger.vue"
export { default as CollapsibleContent } from "./CollapsibleContent.vue"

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

export interface CollapsibleProps {
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean
  /** Prevents opening or closing the section. */
  disabled?: boolean
  class?: HTMLAttributes["class"]
}

export interface CollapsibleTriggerProps {
  disabled?: boolean
  class?: HTMLAttributes["class"]
}

export interface CollapsibleContentProps {
  /** Keep the content mounted in the DOM when closed. */
  forceMount?: boolean
  class?: HTMLAttributes["class"]
}
