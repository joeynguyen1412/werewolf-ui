import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
// The ssr entry needs no React context, so Spinner stays usable in Server Components (DESIGN.md 9.1).
import { IconLoadingSpinnerRing } from "@/registry/werewolf/lib/icons"

import { cn } from "@/registry/werewolf/lib/utils"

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
      sm: "size-4",
      md: "size-5",
      lg: "size-6",
    },
  },
  defaultVariants: {
    tone: "secondary",
    size: "md",
  },
})

const spinnerVariants = (...args: Parameters<typeof spinnerCva>) => cn(spinnerCva(...args))

// 16px with sm and md controls, 20px in lg ones and navigation, 24px on its own in a loading region.
const SPINNER_ICON_SIZE = { sm: 16, md: 20, lg: 24 } as const

type SpinnerProps = Omit<React.ComponentProps<"span">, "children"> &
  VariantProps<typeof spinnerCva> & {
    /** What is loading, read by screen readers and never shown: "Loading comments". */
    label?: string
  }

function Spinner({ className, tone = "secondary", size = "md", label = "Loading", ...props }: SpinnerProps) {
  const s = size ?? "md"
  return (
    <span
      role="status"
      data-slot="spinner"
      data-size={s}
      className={cn(spinnerVariants({ tone, size: s }), className)}
      {...props}
    >
      <IconLoadingSpinnerRing size={SPINNER_ICON_SIZE[s]} aria-hidden="true" className="motion-safe:animate-spin" />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export { Spinner, spinnerVariants, type SpinnerProps }
