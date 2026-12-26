import type { ClassValue, HTMLAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"
import type { Emoji, EmojiCategory } from "@/registry/werewolf/lib/emoji-data"

export { default as EmojiPicker } from "./EmojiPicker.svelte"
export type { Emoji, EmojiCategory }

export type EmojiPickerLabels = {
  /** Names the picker. Default "Emoji". */
  picker?: string
  /** Names the search field. Default "Search emoji". */
  search?: string
  /** The hint in the empty search field. Default "Search". */
  searchPlaceholder?: string
  /** Names the row of category buttons. Default "Emoji categories". */
  categories?: string
  /** The heading of the frequent section. Default "Frequently used". */
  frequent?: string
  /** The heading of the search results. Default "Results". */
  results?: string
  /** Shown when nothing matches the search. Default "No emoji found". */
  empty?: string
}

// Token bindings mirror components/emoji-picker.spec.json. A search field, a row of category buttons and a scrolling
// grid of emoji in sections, with a preview of the emoji under the pointer or the focus. One emoji is in the tab order;
// the arrow keys move through the grid. It has no frame of its own: put it in a Popover or a Card.
export const emojiPickerRootClassName = "flex w-72 max-w-full min-w-0 flex-col gap-sm font-sans"
export const emojiPickerNavClassName = "flex items-center justify-between gap-2xs"
export const emojiPickerCategoryClassName = cn(
  "relative inline-flex size-element-sm shrink-0 items-center justify-center rounded-element text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard hover:overlay-hover hover:text-icon-primary active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
  "data-current:bg-accent-muted data-current:text-icon-accent",
)
export const emojiPickerViewportClassName = "h-64 overflow-y-auto overscroll-contain rounded-container outline-hidden"
export const emojiPickerSectionClassName = "flex flex-col gap-xs pb-sm"
export const emojiPickerHeadingClassName = "text-xs font-medium text-text-secondary"
export const emojiPickerGridClassName = "grid"
// One emoji: the size of an md control, the glyph at the xl text size.
export const emojiPickerItemClassName = cn(
  "inline-flex size-element-md items-center justify-center rounded-element text-xl leading-none select-none",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
)
export const emojiPickerEmptyClassName = "flex h-full items-center justify-center text-sm text-text-secondary"
export const emojiPickerPreviewClassName = "flex h-element-md items-center gap-sm border-t border-border pt-sm text-sm text-text-secondary"

export const defaultEmojiPickerLabels: Required<EmojiPickerLabels> = {
  picker: "Emoji",
  search: "Search emoji",
  searchPlaceholder: "Search",
  categories: "Emoji categories",
  frequent: "Frequently used",
  results: "Results",
  empty: "No emoji found",
}

// What a search is matched on: no letter case and no Latin accents, and đ as d. Marks of other scripts still count.
export const normalizeEmojiQuery = (text: string) => text.toLowerCase().normalize("NFD").replace(/(\p{sc=Latn})[\u0300-\u036f]+/gu, "$1").replace(/đ/g, "d").normalize().trim()

export function emojiMatches(emoji: Emoji, query: string) {
  const words = [emoji.name, ...(emoji.keywords ?? [])].map(normalizeEmojiQuery)
  return query.split(/\s+/).every((part) => words.some((word) => word.split(" ").some((w) => w.startsWith(part))))
}

/** The emoji an arrow, Home or End key moves to in a grid of `columns`, or null for any other key. Stops at the edges. */
export function moveEmojiGridIndex(current: number, count: number, columns: number, key: string): number | null {
  if (count <= 0 || columns <= 0) return null
  if (key === "Home") return 0
  if (key === "End") return count - 1
  if (key === "ArrowRight") return Math.min(current + 1, count - 1)
  if (key === "ArrowLeft") return Math.max(current - 1, 0)
  const lastRowStart = Math.floor((count - 1) / columns) * columns
  if (key === "ArrowDown") return current + columns < count ? current + columns : current < lastRowStart ? count - 1 : current
  if (key === "ArrowUp") return current - columns >= 0 ? current - columns : current
  return null
}

export type EmojiPickerProps = {
  onEmojiSelect?: (emoji: string) => void
  /** Emoji the user picks most, shown first: ["👍", "❤️"]. Keep the list yourself, such as in local storage. */
  frequent?: readonly string[]
  /** The categories to show. Default: the built-in set of 536 emoji in eight categories. Pass your own for names in another language. */
  categories?: readonly EmojiCategory[]
  /** Emoji per row. */
  columns?: number
  /** Shows the emoji under the pointer or the focus, with its name, under the grid. */
  showPreview?: boolean
  /** Focuses the search field on mount, such as when the picker opens in a Popover. */
  autofocus?: boolean
  labels?: EmojiPickerLabels
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "autofocus">
