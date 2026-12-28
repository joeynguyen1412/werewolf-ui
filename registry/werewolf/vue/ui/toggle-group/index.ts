import type { ComputedRef, HTMLAttributes, InjectionKey } from "vue"

import type { ToggleProps } from "@/registry/werewolf/vue/ui/toggle"

export { default as ToggleGroup } from "./ToggleGroup.vue"
export { default as ToggleGroupItem } from "./ToggleGroupItem.vue"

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

type ToggleStyle = {
  variant: NonNullable<ToggleProps["variant"]>
  size: NonNullable<ToggleProps["size"]>
  /** single groups are a radio group: each item is a radio, checked when on. */
  single: boolean
  isOn: (value: string) => boolean
}
export const toggleGroupKey: InjectionKey<ComputedRef<ToggleStyle>> = Symbol("werewolf-toggle-group")

// A group must be named, with aria-label or aria-labelledby.
export type ToggleGroupProps = {
  /** single: one item on at a time; multiple: any number. */
  type: "single" | "multiple"
  /** The item or items that are on, with v-model:value: a string for single, an array for multiple. */
  value?: string | string[]
  defaultValue?: string | string[]
  variant?: ToggleProps["variant"]
  size?: ToggleProps["size"]
  orientation?: "horizontal" | "vertical"
  /** Arrow keys wrap from the last item to the first. */
  loop?: boolean
  disabled?: boolean
  /** Text direction, inherited when omitted. */
  dir?: "ltr" | "rtl"
  class?: HTMLAttributes["class"]
}

export type ToggleGroupItemProps = {
  value: string
  variant?: ToggleProps["variant"]
  size?: ToggleProps["size"]
  /** Square, holding only an icon. Give it an aria-label. */
  iconOnly?: boolean
  disabled?: boolean
  class?: HTMLAttributes["class"]
}
