"use client"

import * as React from "react"
import * as TogglePrimitive from "@radix-ui/react-toggle"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { composeRefs, useAgentPressable } from "@/registry/werewolf/lib/agent-control"

const toggleVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "rounded-element border border-transparent font-sans font-medium tracking-body text-text-secondary [&_svg]:text-icon-secondary",
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    "transition-control duration-fast ease-standard",
    "motion-safe:active:scale-pressed outline-hidden focus-visible:focus-ring",
    "hover:overlay-hover hover:text-text-primary active:overlay-pressed",
    "data-[state=on]:surface-seat data-[state=on]:text-text-primary data-[state=on]:[&_svg]:text-icon-accent",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:bg-none disabled:shadow-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    // Selected styles are more specific than disabled alone, so selected disabled items bind the disabled pair too.
    "data-[state=on]:disabled:bg-background-disabled data-[state=on]:disabled:bg-none data-[state=on]:disabled:shadow-none data-[state=on]:disabled:text-text-disabled data-[state=on]:disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline: "border-border bg-background-surface shadow-panel",
      },
      // Same steps as Button: text 14px in sm, md and lg, 16px in xl; icons 16px up to lg, 20px in xl.
      size: {
        sm: "h-element-sm gap-xs px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        md: "h-element-md gap-sm px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        lg: "h-element-lg gap-sm px-lg text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        xl: "h-element-xl gap-sm px-xl text-md [&_svg:not([class*='size-'])]:size-icon-lg",
      },
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
    },
    defaultVariants: { variant: "default", size: "md", iconOnly: false },
  }
)

type ToggleStyleProps = Omit<VariantProps<typeof toggleVariants>, "iconOnly">
type ToggleIconProps =
  | { iconOnly?: false }
  | {
      iconOnly: true
      "aria-label": string
    }
type ToggleProps = Omit<React.ComponentProps<typeof TogglePrimitive.Root>, "asChild"> & ToggleStyleProps & ToggleIconProps

function Toggle({ className, variant = "default", size = "md", iconOnly = false, type = "button", ref, ...props }: ToggleProps) {
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  const setRefs = React.useMemo(() => composeRefs(buttonRef, ref), [ref])
  useAgentPressable(buttonRef)
  return (
    <TogglePrimitive.Root
      ref={setRefs}
      data-slot="toggle"
      data-variant={variant}
      data-size={size}
      data-icon-only={iconOnly || undefined}
      type={type}
      className={cn(toggleVariants({ variant, size, iconOnly }), className)}
      {...props}
    />
  )
}

export { Toggle, toggleVariants, type ToggleProps, type ToggleStyleProps, type ToggleIconProps }
