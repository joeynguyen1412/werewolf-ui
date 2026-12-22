import type { Snippet } from "svelte"
import type { ClassValue, HTMLButtonAttributes } from "svelte/elements"
import { cva, type VariantProps } from "class-variance-authority"

export { default as Toggle } from "./Toggle.svelte"

export const toggleVariants = cva(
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

export type ToggleProps = {
  variant?: NonNullable<VariantProps<typeof toggleVariants>["variant"]>
  size?: NonNullable<VariantProps<typeof toggleVariants>["size"]>
  /** Square, holding only an icon. Give it an aria-label. */
  iconOnly?: boolean
  /** Initial state when nothing binds pressed. */
  defaultPressed?: boolean
  disabled?: boolean
  type?: "button" | "submit" | "reset"
  class?: ClassValue
  /** On or off: bind it with bind:pressed. */
  pressed?: boolean
  onPressedChange?: (pressed: boolean) => void
  children?: Snippet
} & Omit<HTMLButtonAttributes, "class" | "children" | "type" | "disabled">
