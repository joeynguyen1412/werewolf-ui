import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Spinner } from "./Spinner.svelte"

// Token bindings mirror components/spinner.spec.json. An arc that turns while work runs, in an icon color, with its
// name in visually hidden text. It holds still under prefers-reduced-motion; the name still says what is happening.
const spinnerCva = cva("inline-flex shrink-0 items-center justify-center", {
  variants: {
    tone: {
      secondary: "text-icon-secondary",
      accent: "text-icon-accent",
      // No color of its own: it takes the text color around it, such as a label on any Button variant.
      current: "",
    },
    size: {
      sm: "h-icon-md w-icon-md",
      md: "h-icon-lg w-icon-lg",
      lg: "size-6",
    },
  },
  defaultVariants: {
    tone: "secondary",
    size: "md",
  },
})

export const spinnerVariants = (...args: Parameters<typeof spinnerCva>) => cn(spinnerCva(...args))

// 16px with sm and md controls, 20px in lg ones and navigation, 24px on its own in a loading region.
export const SPINNER_ICON_SIZE = { sm: 16, md: 20, lg: 24 } as const

export type SpinnerProps = {
  tone?: NonNullable<VariantProps<typeof spinnerCva>["tone"]>
  size?: NonNullable<VariantProps<typeof spinnerCva>["size"]>
  /** What is loading, read by screen readers and never shown: "Loading comments". */
  label?: string
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLSpanElement>, "class" | "children">
