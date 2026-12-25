import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes, HTMLLiAttributes } from "svelte/elements"

export { default as SortableList } from "./SortableList.svelte"
export { default as SortableListItem } from "./SortableListItem.svelte"

export type SortableListLabels = {
  /** Name of an item's handle. Default "Move {label}". */
  handle?: string
  /** How to move with the keyboard, read when a handle takes focus. */
  instructions?: string
  pickedUp?: string
  moved?: string
  dropped?: string
  canceled?: string
}

export type SortableListSize = "sm" | "md"

// Token bindings mirror components/sortable-list.spec.json. A column of surface rows with a grip handle at the start.
// The row being moved lifts: raised fill, ring and shadow. The others slide out of its way while a pointer drags it.
export const sortableListRootClassName = "flex min-w-0 flex-col font-sans"
// No text selection while a row is dragged across the others.
export const sortableListListClassName = "isolate flex list-none flex-col gap-xs p-0 data-sorting:select-none"
export const sortableListItemClassName = [
  "relative flex items-center rounded-container border border-transparent bg-background-surface shadow-panel text-sm text-text-primary",
  "transition-control duration-fast ease-standard",
  // While a pointer drags, the other rows slide by the dragged row's height. Off at rest, so a drop that reorders the
  // rows never animates them back from where they slid. Off on the dragged row itself: it sits under the finger with no
  // lag, and only its lift (fill and shadow) fades, through transition-control.
  "motion-safe:in-data-sorting:not-data-dragging:transition-[translate,box-shadow,background-color] motion-safe:in-data-sorting:not-data-dragging:duration-medium",
  // z-sticky lifts the moving row over its neighbors inside the list's own stacking context (isolate).
  // After a drop the row glides the rest of the way into its slot, still above its neighbors.
  "motion-safe:data-settling:transition-[translate,box-shadow,background-color] data-settling:z-sticky",
  "data-dragging:z-sticky data-dragging:border-transparent data-dragging:bg-background-raised data-dragging:shadow-med data-dragging:ring-1 data-dragging:ring-border",
].join(" ")
export const sortableListItemSizeClassNames: Record<SortableListSize, string> = {
  sm: "min-h-(--size-element-md) gap-xs px-sm py-xs",
  md: "min-h-(--size-element-xl) gap-sm px-md py-sm",
}
// A 24px grip with the neutral overlays, extended to size-target-min on touch. touch-none keeps a drag from scrolling.
export const sortableListHandleClassName = [
  "relative inline-flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-inner [&_svg]:text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard outline-hidden",
  "hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "data-dragging:cursor-grabbing data-dragging:[&_svg]:text-icon-primary",
  "disabled:cursor-default disabled:[&_svg]:text-icon-disabled",
].join(" ")
export const sortableListContentClassName = "flex min-w-0 flex-1 items-center gap-sm"

export const defaultSortableListLabels: Required<SortableListLabels> = {
  handle: "Move {label}",
  instructions: "Press Space or Enter to pick up. Use the arrow keys to move, Space or Enter to drop, Escape to cancel.",
  pickedUp: "Picked up {label}. Position {position} of {total}.",
  moved: "{label} moved to position {position} of {total}.",
  dropped: "Dropped {label} at position {position} of {total}.",
  canceled: "Move canceled. {label} is back at position {position} of {total}.",
}

export const fillSortableListLabel = (template: string, words: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => (key in words ? String(words[key]) : match))

/** Moves one value to a new index. */
export function moveValue(order: readonly string[], from: number, to: number): string[] {
  const next = [...order]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** The saved order, with values that have no item left out and new items appended in written order. */
export function resolveOrder(saved: readonly string[], present: readonly string[]): string[] {
  const known = new Set(present)
  const kept = saved.filter((value) => known.has(value))
  const placed = new Set(kept)
  return [...kept, ...present.filter((value) => !placed.has(value))]
}

/** Puts one row back after the row it followed in origin, and leaves the others as they are now. */
export function putBack(order: readonly string[], origin: readonly string[], value: string): string[] {
  const next = order.filter((entry) => entry !== value)
  const before = origin.slice(0, origin.indexOf(value)).reverse().find((entry) => next.includes(entry))
  // No such row: indexOf gives -1, and the row goes first.
  next.splice(next.indexOf(before!) + 1, 0, value)
  return next
}

/** The slot a dragged item lands on, from the items' middles along the axis. */
export function sortableReorderTarget(centers: readonly number[], from: number, center: number): number {
  let to = 0
  centers.forEach((itemCenter, index) => {
    if ((index < from && itemCenter < center) || (index > from && itemCenter <= center)) to += 1
  })
  return to
}

export type SortableDrag = { from: number; to: number; delta: number }

/** How far the item at `index` slides while another one is dragged. */
export function sortableReorderOffset(drag: SortableDrag | null, index: number, shift: number): number {
  if (!drag) return 0
  if (index === drag.from) return drag.delta
  if (drag.from < drag.to && index > drag.from && index <= drag.to) return -shift
  if (drag.to < drag.from && index >= drag.to && index < drag.from) return shift
  return 0
}

/** One item as SortableList draws it. */
export type SortableListEntry = {
  value: string
  label: string
  disabled?: boolean
  class?: ClassValue
  attributes: Omit<HTMLLiAttributes, "class" | "children">
  children?: Snippet
}

export type SortableListContext = {
  /** Adds an item, placed where its marker stands in the page; the returned function takes it out. */
  register: (entry: () => SortableListEntry, marker: () => Element | undefined) => () => void
}

export const sortableListKey = Symbol("sortable-list")

// Each SortableListItem inside is one row. Other attributes go on the outer box.
export type SortableListProps = Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & {
  /** Names the list for screen readers: "Dashboard widgets". */
  label: string
  /** Item values in their order, with bind:value. Items not named here follow, in the order they are written. */
  value?: string[]
  /** The order at first, when nothing binds value. */
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  size?: SortableListSize
  disabled?: boolean
  labels?: SortableListLabels
  class?: ClassValue
  children?: Snippet
}

// Other attributes go on the row.
export type SortableListItemProps = Omit<HTMLLiAttributes, "class" | "children"> & {
  value: string
  /** The item's name in the handle and in what screen readers hear while it moves. children takes richer content. */
  label: string
  disabled?: boolean
  class?: ClassValue
  children?: Snippet
}
