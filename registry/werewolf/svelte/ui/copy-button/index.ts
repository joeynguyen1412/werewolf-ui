import type { ClassValue, HTMLButtonAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

export { default as CopyButton } from "./CopyButton.svelte"

// Token bindings mirror components/copy-button.spec.json. Ghost, secondary or soft button that copies a string to the
// clipboard, fades and shrinks IconCopy while IconCheck draws its stroke in place, and announces the copied state politely.
export const copyButtonVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "rounded-element border border-transparent font-sans font-medium",
    // Transparent ::before keeps compact controls at least size-target-min (44px on touch) without inflating visual size.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control fades hover/pressed overlays and scale without fading the focus ring.
    "transition-control duration-fast ease-standard",
    "motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
    "data-copied:[&_[data-slot=copy-button-check]]:text-text-success data-copied:hover:[&_[data-slot=copy-button-check]]:text-text-success",
  ],
  {
    variants: {
      variant: {
        ghost:
          "bg-transparent text-text-secondary [&_svg]:text-icon-secondary hover:overlay-hover hover:text-text-primary hover:[&_svg]:text-icon-primary active:overlay-pressed",
        secondary:
          "surface-seat text-text-primary [&_svg]:text-icon-secondary hover:overlay-hover active:overlay-pressed",
        soft: "bg-accent-muted text-text-on-muted [&_svg]:text-text-on-muted hover:overlay-hover active:overlay-pressed",
      },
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
    defaultVariants: {
      variant: "ghost",
      size: "md",
      iconOnly: true,
    },
  }
)

export const ICON_SIZE = { sm: 16, md: 16, lg: 16, xl: 20 } as const

export interface CopyButtonProps extends Omit<HTMLButtonAttributes, "class" | "children" | "type" | "disabled" | "value" | "aria-label"> {
  /** Plain text written to the clipboard when pressed. */
  value: string
  /** Idle label: used as aria-label when iconOnly, or shown beside the icon otherwise. Default "Copy". */
  label?: string
  /** Label shown and announced politely after copying. Default "Copied". */
  copiedLabel?: string
  /** Visual style of the button. Default "ghost". */
  variant?: "ghost" | "secondary" | "soft"
  /** Button size step. Default "md". */
  size?: "sm" | "md" | "lg" | "xl"
  /** Square icon-only button by default; pass false to show the text label beside the icon. */
  iconOnly?: boolean
  /** Duration in ms before returning from copied to idle. Default 2000. */
  timeout?: number
  disabled?: boolean
  type?: "button" | "submit" | "reset"
  "aria-label"?: string
  /** Called with the value once it is on the clipboard. */
  onCopy?: (value: string) => void
  class?: ClassValue
}
