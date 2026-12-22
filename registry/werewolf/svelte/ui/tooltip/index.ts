import type { Snippet } from "svelte"
import type { ClassValue } from "svelte/elements"

export { default as Tooltip } from "./Tooltip.svelte"
export { default as TooltipGroup } from "./TooltipGroup.svelte"

// Token bindings mirror components/tooltip.spec.json. A short text hint for the element it wraps, on the inverse
// surface: light on a dark page, dark on a light one, so it reads as a passing hint, not as a menu or a card. The fill
// already stands apart from the page, so the border is transparent; it still shows in forced-colors mode, which drops
// the fill and the shadow. Text only; anything a user acts on belongs in a Popover.
export const tooltipContentClassName = [
  "z-tooltip max-w-panel-sm",
  "rounded-element border border-transparent bg-background-inverse px-sm py-xs shadow-med",
  "font-sans text-sm text-text-inverse",
  // Fades in on open (duration-fast). It closes at once, which suits a passing hint. Inside a TooltipGroup, a tooltip
  // that opens right after another one shows at once, with no fade.
  "transition-[opacity] duration-fast ease-enter starting:opacity-0 data-[state=instant-open]:transition-none",
].join(" ")

// spacing-xs (4px) between the trigger and the tooltip. The primitive places the tooltip in px, so it takes a number.
export const TOOLTIP_SIDE_OFFSET = 4

// How long the pointer rests on a trigger before its tooltip shows, in ms.
export const TOOLTIP_DELAY = 200

// True inside a TooltipGroup: a tooltip there shares the group's timing instead of keeping its own.
export const tooltipGroupKey = Symbol("werewolf-tooltip-group")

export type TooltipGroupProps = {
  /** How long the pointer rests on the first trigger before its tooltip shows, in ms. */
  delayDuration?: number
  /** How long after a tooltip closes the next one still opens at once, in ms. */
  skipDelayDuration?: number
  children?: Snippet
}

export type TooltipProps = {
  /** The hint: a few words, plain text. A snippet takes richer content. */
  content?: string | Snippet
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  /** Space between the trigger and the tooltip, in px. */
  sideOffset?: number
  /** How long the pointer rests on the trigger before the tooltip shows, in ms. Inside a TooltipGroup, the group's. */
  delayDuration?: number
  disabled?: boolean
  /** Controls the tooltip from outside: bind it with bind:open. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  class?: ClassValue
  /**
   * The element the tooltip describes, with the trigger's attributes and handlers to spread on it. It must take focus (a
   * button or a link), so keyboard users get the hint too.
   */
  child: Snippet<[{ props: Record<string, unknown> }]>
}
