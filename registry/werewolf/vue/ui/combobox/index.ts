import type { HTMLAttributes, VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { selectContentClassName, selectItemClassName } from "@/registry/werewolf/vue/ui/select"

export { default as Combobox } from "./Combobox.vue"
export { default as ComboboxItem } from "./ComboboxItem.vue"
export { default as ComboboxGroup } from "./ComboboxGroup.vue"

// Token bindings mirror components/combobox.spec.json. A text field with Input's box and a caret, over Select's list:
// typing filters the options, the arrow keys move through them and Enter picks one.
export const comboboxListClassName =
  "max-h-[min(18rem,calc(var(--combobox-available-height,18rem)-2*var(--spacing-xs)-2*var(--border-width)))] overflow-y-auto outline-hidden"
// Reserve the edge margin and field gap, then keep the options scrollable in that space.
export const comboboxContentClassName = cn(selectContentClassName, "max-h-(--combobox-available-height)")
export const comboboxItemClassName = cn(selectItemClassName, "data-disabled:pointer-events-none data-disabled:text-text-disabled")
// Shown when the text matches no option.
export const comboboxEmptyClassName = "px-sm py-sm text-sm text-text-secondary"

// spacing-xs (4px) between the field and the list, spacing-sm (8px) from the edge of the screen.
export const COMBOBOX_SIDE_OFFSET = 4
export const COMBOBOX_COLLISION_PADDING = 8

export type ComboboxOption = { value: string; label: VNode[]; text: string; disabled: boolean; group?: string }

// Combobox reads its items and groups from its default slot, so these only describe an option and draw nothing alone.
// Keep them direct children of Combobox or of a ComboboxGroup. The item's default slot is what the option shows.
export type ComboboxItemProps = {
  value: string
  /** The text typing matches and the field shows once picked, when the option's content is not plain text. */
  textValue?: string
  disabled?: boolean
}

export type ComboboxGroupProps = {
  /** The heading over the group's options. */
  heading: string
}

export type ComboboxProps = {
  /** The picked value, with v-model:value. */
  value?: string
  /** The value picked on first render, when you don't control it. */
  defaultValue?: string
  /** Whether the list is open, with v-model:open. */
  open?: boolean
  defaultOpen?: boolean
  /** What the list says when the text matches no option: "No country found." */
  emptyText: string
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  invalid?: boolean
  size?: "sm" | "md" | "lg" | "xl"
  name?: string
  disabled?: boolean
  class?: HTMLAttributes["class"]
}
