"use client"

import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/popover.spec.json. A panel the user acts in, anchored to its trigger, on the same
// raised surface as Tooltip and Select's list: border, raised fill, shadow-med. Container corners, since it holds
// controls. Never wider than the screen minus spacing-sm on each side, the same margin it keeps from the edges.
const popoverContentClassName = [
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
const POPOVER_SIDE_OFFSET = 4
const POPOVER_COLLISION_PADDING = 8

const PopoverContext = React.createContext<{ modal: boolean; trigger: HTMLElement | null } | null>(null)

function Popover({ modal = false, ...props }: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  const ctx = React.useRef({ modal, trigger: null as HTMLElement | null }).current
  ctx.modal = modal
  return (
    <PopoverContext.Provider value={ctx}>
      <PopoverPrimitive.Root data-slot="popover" modal={modal} {...props} />
    </PopoverContext.Provider>
  )
}

function PopoverTrigger({ ref, ...props }: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  const ctx = React.useContext(PopoverContext)
  return (
    <PopoverPrimitive.Trigger
      ref={(node) => {
        if (ctx) ctx.trigger = node
        if (typeof ref === "function") ref(node)
        else if (ref) ref.current = node
      }}
      data-slot="popover-trigger"
      {...props}
    />
  )
}

// Positions the panel against another element than the trigger, such as a whole input group.
function PopoverAnchor({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />
}

// A Done or Cancel button inside the panel; focus goes back to the trigger.
function PopoverClose({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Close>) {
  return <PopoverPrimitive.Close data-slot="popover-close" {...props} />
}

function PopoverContent({
  className,
  side = "bottom",
  align = "center",
  sideOffset = POPOVER_SIDE_OFFSET,
  collisionPadding = POPOVER_COLLISION_PADDING,
  onPointerDownOutside,
  onInteractOutside,
  ref,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  const ctx = React.useContext(PopoverContext)
  const setRef = (node: HTMLDivElement | null) => {
    if (typeof ref === "function") ref(node)
    else if (ref) ref.current = node
    // Modal sets pointer-events: none on body, so keep the trigger clickable to toggle the panel directly.
    if (ctx?.modal && ctx.trigger) ctx.trigger.style.pointerEvents = node ? "auto" : ""
  }
  const isTrigger = (e: { target: EventTarget | null }) => Boolean(ctx?.modal && ctx.trigger?.contains(e.target as Node))

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={setRef}
        data-slot="popover-content"
        side={side}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(popoverContentClassName, className)}
        {...props}
        onPointerDownOutside={(e) => (isTrigger(e) ? e.preventDefault() : onPointerDownOutside?.(e))}
        onInteractOutside={(e) => (isTrigger(e) ? e.preventDefault() : onInteractOutside?.(e))}
      />
    </PopoverPrimitive.Portal>
  )
}

export { Popover, PopoverAnchor, PopoverClose, PopoverContent, PopoverTrigger, popoverContentClassName }
