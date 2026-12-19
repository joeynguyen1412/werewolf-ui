import type { HTMLAttributes } from "vue"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Separator } from "./Separator.vue"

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

export const separatorVariants = (...args: Parameters<typeof separatorCva>) => cn(separatorCva(...args))

// With a label: a row with a line on each side of a short secondary text, such as "or" between two ways to sign in.
export const separatorWrapperClassName = "flex w-full items-center gap-md"
export const separatorLineClassName = "flex-1 border-t border-border"
export const separatorLabelClassName = "shrink-0 whitespace-nowrap font-sans text-sm text-text-secondary"

export type SeparatorProps = {
  orientation?: "horizontal" | "vertical"
  /** Hides the line from screen readers. Set false only when it splits two groups a reader should hear as separate. */
  decorative?: boolean
  /** A word or two in the middle of a horizontal line: "or". The `label` slot takes richer content. */
  label?: string
  class?: HTMLAttributes["class"]
}
