import type { HTMLAttributes, InjectionKey } from "vue"

export { default as HoverCard } from "./HoverCard.vue"
export { default as HoverCardTrigger } from "./HoverCardTrigger.vue"
export { default as HoverCardContent } from "./HoverCardContent.vue"

// A focus that follows a touch this soon is the tap's own focus, so it does not open the card a second time.
export const HOVER_CARD_TOUCH_FOCUS_WINDOW = 800

export const hoverCardContentClassName = [
  "z-popover w-panel-sm max-w-[calc(100vw-2*var(--spacing-sm))]",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] px-lg py-md shadow-med",
  "font-sans text-md text-text-primary outline-hidden",
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

export type HoverCardContext = {
  setTrigger: (element: HTMLElement | null) => void
  focusTrigger: () => void
  scheduleOpen: () => void
  scheduleClose: () => void
  clearTimer: () => void
  markTouch: () => void
  wasRecentlyTouched: () => boolean
  setOpen: (open: boolean) => void
  /** Escape closes the card and sends focus back to the trigger once it has closed. */
  restoreFocus: { value: boolean }
}

export const hoverCardKey: InjectionKey<HoverCardContext> = Symbol("hover-card")

export interface HoverCardProps {
  /** Controlled open state, with v-model:open. */
  open?: boolean
  /** Initial open state. */
  defaultOpen?: boolean
  /** Milliseconds before the card opens. */
  openDelay?: number
  /** Milliseconds before the card closes. */
  closeDelay?: number
}

export interface HoverCardTriggerProps {
  asChild?: boolean
}

export interface HoverCardContentProps {
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  sideOffset?: number
  collisionPadding?: number
  role?: string
  tabindex?: number | string
  class?: HTMLAttributes["class"]
}
