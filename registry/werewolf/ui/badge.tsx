import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/badge.spec.json. Soft fills only; never a hue solid with text.
// Status variants (danger, success, warning) for state; hues for categories. Icon 12px regular, before the label.
const badgeVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap",
    "rounded-element border border-transparent font-sans text-xs font-medium",
    "gap-xs px-sm py-xs",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3",
  ],
  {
    variants: {
      variant: {
        default: "bg-background-gray text-text-gray [&_svg]:text-text-gray",
        accent: "bg-accent-muted text-text-on-muted [&_svg]:text-text-on-muted",
        // Soft danger, like Button destructive-soft. A badge is a status, not an action: never bg-danger + text-on-danger.
        danger: "bg-background-danger text-text-danger [&_svg]:text-text-danger",
        success: "bg-background-success text-text-success [&_svg]:text-text-success",
        warning: "bg-background-warning text-text-warning [&_svg]:text-text-warning",
        red: "bg-background-red text-text-red [&_svg]:text-text-red",
        orange: "bg-background-orange text-text-orange [&_svg]:text-text-orange",
        yellow: "bg-background-yellow text-text-yellow [&_svg]:text-text-yellow",
        green: "bg-background-green text-text-green [&_svg]:text-text-green",
        teal: "bg-background-teal text-text-teal [&_svg]:text-text-teal",
        blue: "bg-background-blue text-text-blue [&_svg]:text-text-blue",
        purple: "bg-background-purple text-text-purple [&_svg]:text-text-purple",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants, type BadgeProps }
