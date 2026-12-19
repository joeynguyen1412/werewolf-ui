import type { HTMLAttributes } from "vue"

export { default as Popover } from "./Popover.vue"
export { default as PopoverTrigger } from "./PopoverTrigger.vue"
export { default as PopoverAnchor } from "./PopoverAnchor.vue"
export { default as PopoverClose } from "./PopoverClose.vue"
export { default as PopoverContent } from "./PopoverContent.vue"

// Token bindings mirror components/popover.spec.json. A panel the user acts in, anchored to its trigger, on the same
// raised surface as Tooltip and Select's list: border, raised fill, shadow-med. Container corners, since it holds
// controls. Never wider than the screen minus spacing-sm on each side, the same margin it keeps from the edges.
export const popoverContentClassName = [
  "z-popover w-panel-popover max-w-[calc(100vw-2*var(--spacing-sm))]",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] px-lg py-md shadow-med",
  "font-sans text-sm text-text-primary",
  "outline-hidden",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. It leaves the same way,
  // faster (duration-fast, ease-exit). It grows from the edge that faces the trigger.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

// spacing-xs (4px) between the trigger and the panel, and spacing-sm (8px) from the edge of the screen. The primitive
// places the panel in px, so it takes numbers.
export const POPOVER_SIDE_OFFSET = 4
export const POPOVER_COLLISION_PADDING = 8

export type PopoverContentProps = {
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  /** Space between the trigger and the panel, in px. */
  sideOffset?: number
  /** Space the panel keeps from the edges of the screen, in px. */
  collisionPadding?: number
  class?: HTMLAttributes["class"]
}
