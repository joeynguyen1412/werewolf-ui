import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/badge.spec.json. Soft fills or outline; never a hue solid.
// Status variants (destructive, success, warning, info) for state; hues for categories. Icon 12px regular, before the label.
const badgeCva = cva(
  [
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap",
    "rounded-element border border-transparent font-sans text-xs font-medium",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3",
  ],
  {
    variants: {
      variant: {
        default: "bg-background-gray text-text-gray [&_svg]:text-text-gray",
        accent: "bg-accent-muted text-text-on-muted [&_svg]:text-icon-accent",
        // Soft danger, like Button destructive-soft. Variant named like Button; tokens stay danger.
        // A badge is a status, not an action: never bg-danger + text-on-danger.
        destructive: "bg-background-danger text-text-danger [&_svg]:text-text-danger",
        success: "bg-background-success text-text-success [&_svg]:text-text-success",
        warning: "bg-background-warning text-text-warning [&_svg]:text-text-warning",
        info: "bg-background-info text-text-info [&_svg]:text-text-info",
        // Decorative outline: the text carries the meaning and a badge is not a control, so WCAG 1.4.11 does not apply.
        outline: "border-border bg-transparent text-text-primary [&_svg]:text-icon-primary",
        red: "bg-background-red text-text-red [&_svg]:text-text-red",
        orange: "bg-background-orange text-text-orange [&_svg]:text-text-orange",
        yellow: "bg-background-yellow text-text-yellow [&_svg]:text-text-yellow",
        green: "bg-background-green text-text-green [&_svg]:text-text-green",
        teal: "bg-background-teal text-text-teal [&_svg]:text-text-teal",
        blue: "bg-background-blue text-text-blue [&_svg]:text-text-blue",
        purple: "bg-background-purple text-text-purple [&_svg]:text-text-purple",
        // Every hue Token and Avatar have, so a category keeps its color across components.
        pink: "bg-background-pink text-text-pink [&_svg]:text-text-pink",
      },
      // Heights from the numeric size scale (no size token, like Avatar); the label centers in it, no block padding.
      // md is 24px. sm is 20px, like Token, for dense tables and a count inside a tab.
      size: {
        sm: "h-5 gap-xs px-xs",
        md: "h-6 gap-xs px-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
)

// Run through cn so outline's border-border replaces the base border-transparent even when badgeVariants is
// called on its own (for example to style a static span in a table cell). Badges are never links or buttons.
const badgeVariants = (...args: Parameters<typeof badgeCva>) => cn(badgeCva(...args))

// The status dot is the only solid in a badge: 6px, on the solid of the badge's hue. Decorative, so the label still
// carries the meaning and color is never the only cue.
const badgeDotColors = {
  default: "bg-gray",
  accent: "bg-accent",
  destructive: "bg-danger",
  success: "bg-success",
  warning: "bg-warning",
  info: "bg-info",
  outline: "bg-gray",
  red: "bg-red",
  orange: "bg-orange",
  yellow: "bg-yellow",
  green: "bg-green",
  teal: "bg-teal",
  blue: "bg-blue",
  purple: "bg-purple",
  pink: "bg-pink",
} as const

const badgeDotClassName = "size-1.5 shrink-0 rounded-full"

type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeCva> & {
    /** A leading status dot on the hue's solid. Decorative: hidden from screen readers. */
    dot?: boolean
  }

function Badge({ className, variant = "default", size = "md", dot = false, children, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      data-size={size}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    >
      {dot && (
        <span
          data-slot="badge-dot"
          aria-hidden="true"
          className={cn(badgeDotClassName, badgeDotColors[variant ?? "default"])}
        />
      )}
      {children}
    </span>
  )
}

export { Badge, badgeVariants, badgeDotClassName, type BadgeProps }
