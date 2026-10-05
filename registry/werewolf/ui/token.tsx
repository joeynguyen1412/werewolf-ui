import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/token.spec.json. A pill that names a token (or any short machine
// value) on a soft hue pair. Height 24px: text-xs pinned to leading-4 (16px) plus py-xs, so a parent line height never stretches it. One optional leading element,
// always decorative: a 12px icon passed as a child, or a 12px color swatch from the `swatch` prop.
const tokenCva = cva(
  [
    "inline-flex shrink-0 items-center whitespace-nowrap align-middle",
    "rounded-full font-sans text-xs leading-4 font-medium",
    "gap-xs px-sm py-xs",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3",
  ],
  {
    variants: {
      color: {
        pink: "bg-background-pink text-text-pink [&_svg]:text-text-pink",
        red: "bg-background-red text-text-red [&_svg]:text-text-red",
        orange: "bg-background-orange text-text-orange [&_svg]:text-text-orange",
        yellow: "bg-background-yellow text-text-yellow [&_svg]:text-text-yellow",
        green: "bg-background-green text-text-green [&_svg]:text-text-green",
        teal: "bg-background-teal text-text-teal [&_svg]:text-text-teal",
        blue: "bg-background-blue text-text-blue [&_svg]:text-text-blue",
        purple: "bg-background-purple text-text-purple [&_svg]:text-text-purple",
        gray: "bg-background-gray text-text-gray [&_svg]:text-text-gray",
      },
    },
    defaultVariants: {
      color: "pink",
    },
  }
)

const tokenVariants = (...args: Parameters<typeof tokenCva>) => cn(tokenCva(...args))

// The swatch sits on the soft fill, so it gets a strong border to stay visible when its color is close to the fill.
const tokenSwatchClassName = "size-3 shrink-0 rounded-full border border-border-strong"

type TokenProps = Omit<React.ComponentProps<"span">, "color"> &
  VariantProps<typeof tokenCva> & {
    /** Any CSS color, usually var(--color-<token>) so it follows the active mode. */
    swatch?: string
  }

function Token({ className, color = "pink", swatch, children, ...props }: TokenProps) {
  return (
    <span data-slot="token" data-color={color} className={cn(tokenVariants({ color }), className)} {...props}>
      {swatch && (
        <span
          data-slot="token-swatch"
          aria-hidden="true"
          className={tokenSwatchClassName}
          style={{ backgroundColor: swatch }}
        />
      )}
      {children}
    </span>
  )
}

export { Token, tokenVariants, tokenSwatchClassName, type TokenProps }
