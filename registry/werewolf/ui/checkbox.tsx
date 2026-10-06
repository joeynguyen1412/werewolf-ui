"use client"

import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { CheckIcon, MinusIcon } from "@phosphor-icons/react"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/checkbox.spec.json. A 16px box: sunken with the control border when off, the
// accent with an on-accent check when on, a minus when partly on. Overlays layer on the fill, and a checked box takes
// the accent's own pair, so its states are joined with aria-checked (aria-checked:hover:) and outrank the plain ones.
const checkboxClassName = [
  "relative inline-flex size-4 shrink-0 items-center justify-center",
  "rounded-inner border border-border-control bg-background-sunken",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
  "transition-[background-color,border-color] duration-fast ease-standard",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
  "aria-invalid:border-border-danger",
  // On and partly on: the accent fill reaches the edge.
  "aria-checked:border-transparent aria-checked:bg-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
  "aria-[checked=mixed]:border-transparent aria-[checked=mixed]:bg-accent aria-[checked=mixed]:hover:overlay-hover-on-accent aria-[checked=mixed]:active:overlay-pressed-on-accent",
  "[&_svg]:pointer-events-none [&_svg]:text-icon-on-accent",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:[&_svg]:text-icon-disabled",
  "aria-checked:disabled:bg-background-disabled aria-[checked=mixed]:disabled:bg-background-disabled",
].join(" ")

type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root>

function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root data-slot="checkbox" className={cn(checkboxClassName, className)} {...props}>
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="flex items-center justify-center">
        {/* The indicator shows on and partly on; the box's data-state picks the glyph. Icons as in a 16px control. */}
        <CheckIcon size={16} weight="regular" className="in-data-[state=indeterminate]:hidden" />
        <MinusIcon size={16} weight="regular" className="hidden in-data-[state=indeterminate]:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox, checkboxClassName, type CheckboxProps }
