import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes, HTMLButtonAttributes } from "svelte/elements"

import type { ToggleProps } from "@/registry/werewolf/svelte/ui/toggle"

export { default as ToggleGroup } from "./ToggleGroup.svelte"
export { default as ToggleGroupItem } from "./ToggleGroupItem.svelte"

// A single-choice group in the default variant is a segmented control: one seat slides to the item turned on, as in
// Tabs. Outline items each draw an opaque surface, which would hide a seat passing beneath them, so they keep their own
// seat, and so does a multiple-choice group, where several items can be on at once. A disabled item that is on keeps
// its own disabled fill.
export const toggleGroupIndicatorClassName =
  "pointer-events-none absolute top-0 left-0 rounded-element surface-seat transition-none motion-safe:transition-[translate,width,height] duration-seat ease-seat"
// Each item's 44px hit area is taller than the row. contain-layout keeps it out of the scroll height, so a group that
// scrolls sideways, or a box around one, never moves up and down under a finger.
export const toggleGroupItemClassName = "contain-layout"
export const toggleGroupSlidingItemClassName = "in-data-indicator:data-[state=on]:enabled:bg-none in-data-indicator:data-[state=on]:enabled:shadow-none"

export type ToggleStyle = {
  variant: NonNullable<ToggleProps["variant"]>
  size: NonNullable<ToggleProps["size"]>
  /** single groups are a radio group: each item is a radio, checked when on. */
  single: boolean
  isOn: (value: string) => boolean
}
export const toggleGroupKey = Symbol("werewolf-toggle-group")
export type ToggleGroupEntry = { readonly value: string; readonly disabled: boolean }
export type ToggleGroupContext = Readonly<ToggleStyle> & {
  readonly disabled: boolean
  readonly orientation: "horizontal" | "vertical"
  toggle(value: string): void
  /** Adds an item, in order, and returns a function that takes it out. */
  register(item: ToggleGroupEntry): () => void
  /** The item that holds the group's one Tab stop: the one last focused, else the first that is on, else the first. Never a disabled one. */
  isTabStop(item: ToggleGroupEntry): boolean
  /** False inside a Toolbar, which sets the tab stops itself. */
  readonly roving: boolean
  focused(value: string): void
}

// A group must be named, with aria-label or aria-labelledby.
export type ToggleGroupProps = {
  /** single: one item on at a time; multiple: any number. */
  type: "single" | "multiple"
  /** The item or items that are on, with bind:value: a string for single, an array for multiple. */
  value?: string | string[]
  defaultValue?: string | string[]
  onValueChange?: (value: string | string[]) => void
  variant?: ToggleProps["variant"]
  size?: ToggleProps["size"]
  orientation?: "horizontal" | "vertical"
  /** Arrow keys wrap from the last item to the first. */
  loop?: boolean
  disabled?: boolean
  dir?: "ltr" | "rtl"
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "dir">

export type ToggleGroupItemProps = {
  value: string
  variant?: ToggleProps["variant"]
  size?: ToggleProps["size"]
  /** Square, holding only an icon. Give it an aria-label. */
  iconOnly?: boolean
  disabled?: boolean
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLButtonAttributes, "class" | "children" | "value" | "disabled">
