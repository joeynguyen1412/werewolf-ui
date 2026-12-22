import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva, type VariantProps } from "class-variance-authority"

export { default as Kbd } from "./Kbd.svelte"
export { default as KbdGroup } from "./KbdGroup.svelte"

export const kbdVariants = cva(
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap align-middle rounded-inner border border-border bg-background-raised shadow-low px-xs font-sans text-xs font-medium leading-none text-text-secondary",
  {
    variants: {
      size: {
        sm: "h-inline-xs min-w-inline-xs",
        md: "h-inline-sm min-w-inline-sm",
      },
    },
    defaultVariants: { size: "md" },
  }
)
export const kbdGroupClassName = "inline-flex items-center gap-xs"

export type KbdProps = {
  size?: NonNullable<VariantProps<typeof kbdVariants>["size"]>
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLElement>, "class" | "children">

export type KbdGroupProps = { class?: ClassValue; children?: Snippet } & Omit<HTMLAttributes<HTMLSpanElement>, "class" | "children">
