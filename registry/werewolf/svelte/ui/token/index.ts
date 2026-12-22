import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Token } from "./Token.svelte"

// Token bindings mirror components/token.spec.json. A pill that names a token (or any short machine
// value) on a soft hue pair. Height size-inline-sm (20px), set explicitly so a parent line height never stretches it. One optional leading element,
// always decorative: a 12px icon passed as a child, a 12px color swatch from the `swatch` prop, or a 16px Avatar from
// the `avatar` prop.
export const tokenCva = cva(
  [
    "inline-flex shrink-0 items-center whitespace-nowrap align-middle",
    "rounded-full font-sans text-xs leading-none font-medium",
    "h-inline-sm gap-xs px-sm",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-icon-sm",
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

export const tokenVariants = (...args: Parameters<typeof tokenCva>) => cn(tokenCva(...args))

// disabled swaps the hue pair for the disabled tokens, so a locked value reads differently from one without onRemove.
export const tokenDisabledClassName = "bg-background-disabled text-text-disabled [&_svg]:text-icon-disabled"

// The swatch sits on the soft fill, so it gets a strong border to stay visible when its color is close to the fill.
export const tokenSwatchClassName = "size-3 shrink-0 rounded-full border border-border-strong"

// The avatar is drawn at 16px with 12px initials whatever size it was given, and pulled into the pill's padding
// (-my-xs, -ms-xs) like the remove button, so the token stays 20px tall. Hidden from screen readers: the label names
// the person.
export const tokenAvatarClassName =
  "-ms-xs inline-flex shrink-0 [&>[data-slot=avatar]]:size-4 [&>[data-slot=avatar]]:text-xs [&>[data-slot=avatar]]:leading-none"

// A 16px circle around the 12px X, pulled into the pill's padding (-my-xs, -me-xs) so the token stays 20px tall and
// both ends look even. The icon takes the pill's hue from the root. Hover and pressed layer the neutral overlays on
// the soft fill (it is not a solid).
export const tokenRemoveClassName = [
  "relative -me-xs inline-flex size-4 shrink-0 items-center justify-center rounded-full",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

export type TokenColor = "pink" | "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "gray"

export interface TokenProps extends Omit<HTMLAttributes<HTMLSpanElement>, "class" | "children" | "color"> {
  color?: TokenColor
  /** Any CSS color, usually var(--color-<token>) so it follows the active mode. */
  swatch?: string
  /** The value stays but can no longer be removed: hides the remove button and sets data-disabled. */
  disabled?: boolean
  /**
   * Shows a remove button after the label that calls onRemove, named with the value: "Remove spacing-md". A removable
   * token must name its remove button.
   */
  removeLabel?: string
  onRemove?: (event: MouseEvent) => void
  class?: ClassValue
  children?: Snippet
  /** A solid Avatar before the label, for a person or team, with alt="". */
  avatar?: Snippet
}
