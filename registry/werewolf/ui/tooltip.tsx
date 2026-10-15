"use client"

import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/tooltip.spec.json. A short text hint for the element it wraps, on the inverse
// surface: light on a dark page, dark on a light one, so it reads as a passing hint, not as a menu or a card. The fill
// already stands apart from the page, so the border is transparent; it still shows in forced-colors mode, which drops
// the fill and the shadow. Text only; anything a user acts on belongs in a Popover.
const tooltipContentClassName = [
  "z-tooltip max-w-panel-sm",
  "rounded-element border border-transparent bg-background-inverse px-sm py-xs shadow-med",
  "font-sans text-sm text-text-inverse",
  // Fades in on open (duration-fast). It closes at once, which suits a passing hint. Inside a TooltipGroup, a tooltip
  // that opens right after another one shows at once, with no fade.
  "transition-[opacity] duration-fast ease-enter starting:opacity-0 data-[state=instant-open]:transition-none",
].join(" ")

// spacing-xs (4px) between the trigger and the tooltip. The primitive places the tooltip in px, so it takes a number.
const TOOLTIP_SIDE_OFFSET = 4

// How long the pointer rests on a trigger before its tooltip shows, in ms.
const TOOLTIP_DELAY = 200

// True inside a TooltipGroup: a tooltip there shares the group's timing instead of keeping its own.
const TooltipGroupContext = React.createContext(false)

type TooltipGroupProps = {
  children: React.ReactNode
  /** How long the pointer rests on the first trigger before its tooltip shows, in ms. */
  delayDuration?: number
  /** How long after a tooltip closes the next one still opens at once, in ms. */
  skipDelayDuration?: number
}

/**
 * Tooltips that sit together, such as the buttons of a toolbar or the items of an icon rail. Once one has shown, moving
 * to the next opens it at once, with no delay and no fade. Wrap the toolbar, or the whole app.
 */
function TooltipGroup({ children, delayDuration = TOOLTIP_DELAY, skipDelayDuration = 300 }: TooltipGroupProps) {
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration} skipDelayDuration={skipDelayDuration}>
      <TooltipGroupContext.Provider value={true}>{children}</TooltipGroupContext.Provider>
    </TooltipPrimitive.Provider>
  )
}

type TooltipProps = {
  /** The hint: a few words, plain text. */
  content: React.ReactNode
  /** The element the tooltip describes. It must take focus (a button or a link), so keyboard users get the hint too. */
  children: React.ReactElement
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  /** Space between the trigger and the tooltip, in px. */
  sideOffset?: number
  /** How long the pointer rests on the trigger before the tooltip shows, in ms. Inside a TooltipGroup, the group's. */
  delayDuration?: number
  disabled?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
}

function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  sideOffset = TOOLTIP_SIDE_OFFSET,
  delayDuration,
  disabled = false,
  open,
  defaultOpen,
  onOpenChange,
  className,
}: TooltipProps) {
  const grouped = React.useContext(TooltipGroupContext)
  if (disabled) return children
  const tooltip = (
    <TooltipPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} delayDuration={delayDuration}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          data-slot="tooltip"
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={TOOLTIP_SIDE_OFFSET}
          className={cn(tooltipContentClassName, className)}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
  // On its own, a tooltip keeps its own timing.
  return grouped ? tooltip : <TooltipPrimitive.Provider delayDuration={delayDuration ?? TOOLTIP_DELAY}>{tooltip}</TooltipPrimitive.Provider>
}

export { Tooltip, TooltipGroup, tooltipContentClassName, type TooltipGroupProps, type TooltipProps }
