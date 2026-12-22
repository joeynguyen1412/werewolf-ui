import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as HoverCard } from "./HoverCard.svelte"
export { default as HoverCardTrigger } from "./HoverCardTrigger.svelte"
export { default as HoverCardContent } from "./HoverCardContent.svelte"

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
  /** The element the card is placed against and gives focus back to. */
  readonly trigger: HTMLElement | null
  setTrigger: (element: HTMLElement | null) => void
  scheduleOpen: () => void
  scheduleClose: () => void
  clearTimer: () => void
  markTouch: () => void
  wasRecentlyTouched: () => boolean
  setOpen: (open: boolean) => void
  /** Escape closes the card and sends focus back to the trigger once it has closed. */
  restoreFocus: boolean
}

/** Context key for HoverCardContext. */
export const hoverCardKey = Symbol("hover-card")

export interface HoverCardProps {
  /** Controls the card with bind:open; leave it out and the card keeps its own state from defaultOpen. */
  open?: boolean
  /** Initial open state. */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Milliseconds before the card opens. */
  openDelay?: number
  /** Milliseconds before the card closes. */
  closeDelay?: number
  children?: Snippet
}

/** child puts the trigger's behavior on your own link: spread the props it gets. */
export interface HoverCardTriggerProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  child?: Snippet<[{ props: Record<string, unknown> }]>
  children?: Snippet
}

export interface HoverCardContentProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "role" | "tabindex"> {
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  sideOffset?: number
  collisionPadding?: number
  role?: HTMLAttributes<HTMLDivElement>["role"]
  tabindex?: number
  class?: ClassValue
  children?: Snippet
}
