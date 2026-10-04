import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/button.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "rounded-element border border-transparent font-sans font-medium",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,scale] duration-fast ease-standard",
    // Press feedback: shrink to scale-pressed, unless the user asked for reduced motion.
    "motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:bg-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "aria-disabled:pointer-events-none aria-disabled:border-transparent aria-disabled:bg-background-disabled aria-disabled:bg-none aria-disabled:text-text-disabled aria-disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      // Hover and pressed layer an overlay on the variant's own fill. Solids use the layer made for them:
      // the generic one barely shows on a near-white or near-black accent.
      variant: {
        solid: "bg-accent text-text-on-accent [&_svg]:text-icon-on-accent hover:overlay-hover-on-accent active:overlay-pressed-on-accent",
        secondary: "border-border bg-background-surface text-text-primary [&_svg]:text-icon-primary hover:overlay-hover active:overlay-pressed",
        // Soft: the red solid with its near-black label only reaches about 4.5:1. The soft pair holds 4.5:1 in every state.
        danger: "bg-background-danger text-text-danger [&_svg]:text-text-danger hover:overlay-hover active:overlay-pressed",
      },
      size: {
        sm: "h-element-sm gap-xs px-md text-sm",
        md: "h-element-md gap-sm px-lg text-md",
        lg: "h-element-lg gap-sm px-xl text-lg",
      },
    },
    defaultVariants: {
      variant: "solid",
      size: "md",
    },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }

function Button({ className, variant = "solid", size = "md", asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      // A plain <button> defaults to type="button" so it never submits a form by accident.
      type={asChild ? type : (type ?? "button")}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants, type ButtonProps }
