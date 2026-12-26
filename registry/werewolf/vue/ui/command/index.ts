import type { HTMLAttributes, InjectionKey, VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
} from "@/registry/werewolf/lib/field-surface"
import { comboboxItemClassName } from "@/registry/werewolf/vue/ui/combobox"
import { selectSeparatorClassName } from "@/registry/werewolf/vue/ui/select"

export { default as Command } from "./Command.vue"
export { default as CommandDialog } from "./CommandDialog.vue"
export { default as CommandGroup } from "./CommandGroup.vue"
export { default as CommandItem } from "./CommandItem.vue"
export { default as CommandSeparator } from "./CommandSeparator.vue"
export { default as CommandShortcut } from "./CommandShortcut.vue"

export const commandClassName = "flex w-full flex-col gap-sm rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary"
export const commandInputClassName = [
  "h-element-md w-full rounded-element px-md text-input text-text-primary transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  fieldSurfaceClassName,
  "placeholder:text-text-secondary outline-hidden",
  fieldHoverClassName,
  fieldFocusClassName,
].join(" ")
export const commandItemClassName = cn(comboboxItemClassName, "justify-start [&_svg]:shrink-0 [&_svg]:text-icon-primary data-disabled:[&_svg]:text-icon-disabled")
export const commandShortcutClassName = "ms-auto shrink-0"
export const commandSeparatorClassName = cn(selectSeparatorClassName, "mx-0")
export const commandDialogMotionClassName = "transition-none data-[state=closed]:animate-none"
// A long list mounts only its rows in and near view. Each row sits at its offset over a spacer as tall as the list.
export const commandVirtualRowClassName = "absolute inset-x-0"
export const commandVirtualSeparatorClassName = "py-xs"

/** Above this many matching options the list renders only the rows in and near view. At or below it, every row renders. */
export const COMMAND_VIRTUAL_THRESHOLD = 100
// Estimated row heights in px, replaced once a row is measured: option, group heading, separator line with its spacing.
export const COMMAND_ROW_ESTIMATE = { option: 32, label: 28, separator: 9 } as const
// The list's tallest size (18rem), used as the viewport before the list is measured, on the server and in tests.
export const COMMAND_LIST_VIEWPORT = 288

export type CommandProps = {
  /** Names the search field and the list of results. */
  label: string
  placeholder?: string
  emptyText?: string
  /** The search, with v-model:search. Left out, the palette keeps its own. */
  search?: string
  defaultSearch?: string
  /** Arrow keys wrap from the last option to the first. Default true. */
  loop?: boolean
  class?: HTMLAttributes["class"]
}

export type CommandItemProps = {
  value: string
  /** The text the search matches, when the label slot is not plain text. */
  textValue?: string
  /** More words the search matches. */
  keywords?: string[]
  /** The keyboard shortcut at the end, or the shortcut slot. */
  shortcut?: string
  disabled?: boolean
}

export type CommandGroupProps = { heading: string }

export type CommandDialogProps = {
  title: string
  description?: string
  open?: boolean
  defaultOpen?: boolean
  modal?: boolean
}

export type Option = {
  value: string
  text: string
  keywords?: string[]
  disabled: boolean
  label: () => unknown
  leadingIcon?: () => unknown
  shortcut?: () => unknown
  shortcutText?: string
  onSelect?: (value: string) => void
}

export type Entry =
  | { kind: "item"; option: Option }
  | { kind: "group"; heading: string; options: Option[] }
  | { kind: "separator" }

export type VNodeReader = (node: VNode) => unknown

/** Set by CommandDialog: choosing an option closes the dialog. */
export const commandDialogKey: InjectionKey<() => void> = Symbol("CommandDialog")

export function optionsIn(entries: Entry[]): Option[] {
  return entries.flatMap((entry) => (entry.kind === "item" ? [entry.option] : entry.kind === "group" ? entry.options : []))
}

// What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
const fold = (text: string) => text.toLocaleLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize()

function matches(option: Option, query: string) {
  return [option.text, ...(option.keywords ?? [])].some((text) => fold(text).includes(query))
}

/** The entries that match the search, with separators only between visible entries. */
export function filterEntries(entries: Entry[], search: string): Entry[] {
  const query = fold(search.trim())
  const visible = entries.flatMap((entry): Entry[] => {
    if (entry.kind === "separator") return [entry]
    if (entry.kind === "item") return matches(entry.option, query) ? [entry] : []
    const options = entry.options.filter((option) => matches(option, query))
    return options.length ? [{ ...entry, options }] : []
  })
  return visible.filter((entry, index) => {
    if (entry.kind !== "separator") return true
    return index > 0 && visible[index - 1].kind !== "separator" && visible.slice(index + 1).some((next) => next.kind !== "separator")
  })
}

export function optionId(listId: string, value: string) {
  return `${listId}_${value.split("").map((character) => character.charCodeAt(0).toString(16)).join("_")}`
}

// A grouped row knows its group: the entry index, and the row index of the group's heading.
export type RowGroup = { entry: number; heading: string; labelRow: number }

export type Row =
  | { kind: "option"; key: string; option: Option; posinset: number; group?: RowGroup }
  | { kind: "label"; key: string; group: RowGroup }
  | { kind: "separator"; key: string }

/** The entries as one flat run of rows: a group becomes its heading followed by its options. */
export function rowsOf(entries: Entry[]): Row[] {
  let posinset = 0
  const rows: Row[] = []
  const option = (option: Option, group?: RowGroup) => rows.push({ kind: "option", key: `option ${option.value}`, option, posinset: ++posinset, group })
  entries.forEach((entry, index) => {
    if (entry.kind === "item") option(entry.option)
    else if (entry.kind === "separator") rows.push({ kind: "separator", key: `separator ${index}` })
    else {
      const group = { entry: index, heading: entry.heading, labelRow: rows.length }
      rows.push({ kind: "label", key: `label ${index} ${entry.heading}`, group })
      for (const item of entry.options) option(item, group)
    }
  })
  return rows
}

export type VirtualLayout = { starts: number[]; sizes: number[]; total: number }

/** Where each row starts and how tall it is, plus the full height, from measured and estimated sizes. */
export function virtualLayout(count: number, sizeOf: (index: number) => number): VirtualLayout {
  const starts = new Array<number>(count)
  const sizes = new Array<number>(count)
  let cursor = 0
  for (let index = 0; index < count; index += 1) {
    const size = Math.max(sizeOf(index), 0)
    starts[index] = cursor
    sizes[index] = size
    cursor += size
  }
  return { starts, sizes, total: cursor }
}

/** The first and last row that overlap `offset..offset+viewport`, widened by `overscan` rows on each side. */
export function visibleRange(layout: VirtualLayout, offset: number, viewport: number, overscan = 0): { start: number; end: number } | null {
  const count = layout.starts.length
  if (count === 0) return null
  let low = 0
  let high = count - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (layout.starts[middle] + layout.sizes[middle] <= offset) low = middle + 1
    else high = middle
  }
  let last = low
  while (last < count - 1 && layout.starts[last + 1] < offset + viewport) last += 1
  return { start: Math.max(low - overscan, 0), end: Math.min(last + overscan, count - 1) }
}
