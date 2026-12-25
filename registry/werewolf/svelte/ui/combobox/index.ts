import type { Snippet } from "svelte"
import type { ClassValue, HTMLInputAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"
import { selectContentClassName, selectItemClassName } from "@/registry/werewolf/svelte/ui/select"

export { default as Combobox } from "./Combobox.svelte"
export { default as ComboboxItem } from "./ComboboxItem.svelte"
export { default as ComboboxGroup } from "./ComboboxGroup.svelte"
export { snippetText } from "./measure.svelte"
export { orderedParts } from "@/registry/werewolf/svelte/lib/ordered-parts.svelte"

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

export type ComboboxOption = { value: string; label?: Snippet; text: string; disabled: boolean; group?: string }

// ComboboxItem and ComboboxGroup only describe the options: Combobox draws them in its list. Keep them inside Combobox,
// in the order the list shows them. The item's content is what the option shows.
export type ComboboxItemProps = {
  value: string
  /** The text typing matches and the field shows once picked, when the option's content is not plain text. Server-rendered markup shows the picked option's text only from this. */
  textValue?: string
  disabled?: boolean
  children?: Snippet
}

export type ComboboxGroupProps = {
  /** The heading over the group's options. */
  heading: string
  children?: Snippet
}

export type ComboboxProps = Omit<HTMLInputAttributes, "value" | "size" | "class" | "children" | "disabled" | "name"> & {
  /** The picked value: bind it with bind:value, or pass it with onValueChange. */
  value?: string
  /** The value picked on first render, when you don't control it. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Whether the list is open: bind it with bind:open. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** What the list says when the text matches no option: "No country found." */
  emptyText: string
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  invalid?: boolean
  size?: "sm" | "md" | "lg" | "xl"
  name?: string
  disabled?: boolean
  class?: ClassValue
  /** ComboboxItem and ComboboxGroup parts. */
  children?: Snippet
}

export type ComboboxContext = { register: (option: () => ComboboxOption, marker: () => Element | undefined) => () => void }
export const comboboxKey = Symbol("Combobox")
export type ComboboxGroupContext = { readonly heading: string }
export const comboboxGroupKey = Symbol("ComboboxGroup")
