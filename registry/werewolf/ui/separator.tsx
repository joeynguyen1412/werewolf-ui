import * as React from "react"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/separator.spec.json. A 1px line in the divider color: the top border when
// horizontal, the start border when vertical, so it follows the reading direction.
const separatorCva = cva("shrink-0 border-border", {
  variants: {
    orientation: {
      horizontal: "w-full border-t",
      // Stretches to the height of a flex row, whatever the row aligns its items to.
      vertical: "self-stretch border-s",
    },
  },
  defaultVariants: {
    orientation: "horizontal",
  },
})

const separatorVariants = (...args: Parameters<typeof separatorCva>) => cn(separatorCva(...args))

// With a label: a row with a line on each side of a short secondary text, such as "or" between two ways to sign in.
const separatorWrapperClassName = "flex w-full items-center gap-md"
const separatorLineClassName = "flex-1 border-t border-border"
const separatorLabelClassName = "shrink-0 whitespace-nowrap font-sans text-sm text-text-secondary"

// Only a horizontal line takes a label.
type SeparatorProps = Omit<React.ComponentProps<"div">, "role" | "children"> & {
  /** Hides the line from screen readers. Set false only when it splits two groups a reader should hear as separate. */
  decorative?: boolean
} & (
    | {
        orientation?: "horizontal"
        /** A word or two in the middle of the line: "or". */
        label?: React.ReactNode
      }
    | { orientation: "vertical"; label?: undefined }
  )

// A decorative line has no role. A semantic one is a separator; horizontal is its implicit orientation, so only a
// vertical one says which way it runs.
function Separator({ className, orientation = "horizontal", decorative = true, label, ...props }: SeparatorProps) {
  const semantics = {
    "data-slot": "separator",
    "data-orientation": orientation,
    role: decorative ? "none" : "separator",
    "aria-orientation": !decorative && orientation === "vertical" ? ("vertical" as const) : undefined,
  }
  if (label) {
    return (
      <div {...semantics} className={cn(separatorWrapperClassName, className)} {...props}>
        <span data-slot="separator-line" className={separatorLineClassName} />
        <span data-slot="separator-label" className={separatorLabelClassName}>
          {label}
        </span>
        <span data-slot="separator-line" className={separatorLineClassName} />
      </div>
    )
  }
  return <div {...semantics} className={cn(separatorVariants({ orientation }), className)} {...props} />
}

export {
  Separator,
  separatorVariants,
  separatorWrapperClassName,
  separatorLineClassName,
  separatorLabelClassName,
  type SeparatorProps,
}
