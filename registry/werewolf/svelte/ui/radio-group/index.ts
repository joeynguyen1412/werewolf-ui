import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes, HTMLButtonAttributes } from "svelte/elements"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as RadioGroup } from "./RadioGroup.svelte"
export { default as RadioGroupItem } from "./RadioGroupItem.svelte"

// Token bindings mirror components/radio-group.spec.json. One choice out of a few, each a 16px circle. The group is
// one tab stop and arrow keys move the choice.
export const radioGroupCva = cva("min-w-0", {
  variants: {
    orientation: {
      // Options with a description need more room between them than label to description (gap-xs).
      vertical: "flex flex-col gap-md",
      horizontal: "flex flex-row flex-wrap gap-x-lg gap-y-md",
    },
    variant: {
      default: "",
      // Grouped sculpted obsidian/ceramic container: unselected rows stay open with no border; only the checked row fills with surface-picked.
      card: "gap-2xs rounded-shell border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] p-sm shadow-panel",
    },
  },
  defaultVariants: {
    orientation: "vertical",
    variant: "default",
  },
})

export const radioGroupVariants = (...args: Parameters<typeof radioGroupCva>) => cn(radioGroupCva(...args))

// A hollow ring (border-control, 3:1 on every background) with a lit dot when picked. Disabled rings and dots take the
// disabled pair, the dot through currentColor.
export const radioGroupItemClassName = [
  "relative inline-flex size-6 shrink-0 items-center justify-center",
  "rounded-full border border-border-control bg-transparent",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
  "aria-invalid:border-border-danger aria-checked:border-border-control",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:text-icon-disabled",
  "aria-checked:disabled:bg-background-disabled",
].join(" ")

// The dot scales in on the tactile curve and fades out when another item takes over.
export const radioGroupIndicatorClassName = [
  "block size-2.5 rounded-full bg-accent-hot glow-accent",
  "transition-[opacity,scale] duration-tactile ease-tactile not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:scale-50",
  "data-[state=unchecked]:animate-exit-fade",
  "data-disabled:bg-current data-disabled:shadow-none",
].join(" ")

// Unselected rows sit borderless and flush inside the grouped RadioGroup panel; only the picked row fills, with surface-picked.
export const radioGroupCardClassName = [
  "relative min-w-0 rounded-[calc(var(--radius-shell)-var(--spacing-sm)-var(--border-width))] border border-transparent bg-transparent p-md",
  "transition-control duration-fast ease-standard hover:overlay-hover",
  "[&_label]:cursor-pointer [&_label]:after:absolute [&_label]:after:inset-0",
  "has-aria-checked:surface-picked",
  "has-disabled:pointer-events-none",
  "in-data-[orientation=horizontal]:flex-1",
].join(" ")

export type RadioGroupVariant = NonNullable<VariantProps<typeof radioGroupCva>["variant"]>

// A disabled group dims every option's label, not only the circles. The variant tells each option whether to draw itself
// as a card.
export const radioGroupKey = Symbol("werewolf-radio-group")
export type RadioGroupEntry = { readonly value: string; readonly disabled: boolean }
export type RadioGroupContext = {
  readonly disabled: boolean
  readonly variant: RadioGroupVariant
  readonly value: string | undefined
  readonly required: boolean
  readonly name: string | undefined
  readonly orientation: "horizontal" | "vertical"
  /** The value the group started with, which a form reset goes back to. */
  readonly initialValue: string
  select(value: string): void
  /** Adds an option to the group; returns what takes it out again. */
  register(item: RadioGroupEntry): () => void
  /** One option takes the Tab key: the picked one, or the first that is not disabled while none is. */
  isTabStop(item: RadioGroupEntry): boolean
}

// A group must be named, by the visible heading over it (aria-labelledby) or by its own text (aria-label).
export type RadioGroupProps = {
  /** The picked value: bind it with bind:value. */
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  orientation?: NonNullable<VariantProps<typeof radioGroupCva>["orientation"]>
  variant?: RadioGroupVariant
  disabled?: boolean
  required?: boolean
  name?: string
  loop?: boolean
  dir?: "ltr" | "rtl"
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "dir">

export type RadioGroupItemProps = {
  value: string
  /** The visible name, after the circle. A press on it picks this option. A snippet takes richer content. */
  label?: string | Snippet
  /** A second line under the label, linked to the option with aria-describedby. Only with a label. */
  description?: string | Snippet
  disabled?: boolean
  id?: string
  "aria-describedby"?: string
  class?: ClassValue
} & Omit<HTMLButtonAttributes, "class" | "children" | "value" | "disabled" | "id">
