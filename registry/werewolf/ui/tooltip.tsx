"use client"

import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/tooltip.spec.json. A short text hint for the element it wraps, on the inverse
// surface: light on a dark page, dark on a light one, so it reads as a passing hint, not as a menu or a card. The fill
// already stands apart from the page, so the border is transparent; it still shows in forced-colors mode, which drops
// the fill and the shadow. Text only; anything a user acts on belongs in a Popover.
const tooltipContentClassName = [
  "z-50 max-w-xs",
  "rounded-element border border-transparent bg-background-inverse px-sm py-xs shadow-med",
  "font-sans text-sm text-text-inverse",
  // Fades in on open. It closes at once, which suits a passing hint.
  "transition-[opacity] duration-medium ease-enter starting:opacity-0",
].join(" ")

// spacing-xs (4px) between the trigger and the tooltip. The primitive places the tooltip in px, so it takes a number.
const TOOLTIP_SIDE_OFFSET = 4

type TooltipProps = {
  /** The hint: a few words, plain text. */
  content: React.ReactNode
  /** The element the tooltip describes. It must take focus (a button or a link), so keyboard users get the hint too. */
  children: React.ReactElement
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  /** Space between the trigger and the tooltip, in px. */
  sideOffset?: number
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
  delayDuration = 200,
  disabled = false,
  open,
  defaultOpen,
  onOpenChange,
  className,
}: TooltipProps) {
  if (disabled) return children
  return (
    <TooltipPrimitive.Provider delayDuration={delayDuration}>
      <TooltipPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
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
    </TooltipPrimitive.Provider>
  )
}

export { Tooltip, tooltipContentClassName, type TooltipProps }
