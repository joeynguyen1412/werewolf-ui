import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as List } from "./List.svelte"
export { default as ListItem } from "./ListItem.svelte"

// Token bindings mirror components/list.spec.json. A ul of rows: grouped is one Card box with a Separator line between
// rows, cards is one Card box per row with spacing-sm between them. A row is at least size-target-min tall and grows
// with its second line, so it never has a fixed height.
export const listRootClassName = "flex min-w-0 list-none flex-col p-0 font-sans"
export const listVariantClassNames = {
  grouped: "rounded-container border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] shadow-panel in-data-[slot=sheet-content]:border-border in-data-[slot=dialog-content]:border-border in-data-[slot=alert-dialog-content]:border-border",
  cards: "gap-sm",
} as const
export const listCardRowClassName =
  "rounded-container border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] shadow-panel in-data-[slot=sheet-content]:border-border in-data-[slot=dialog-content]:border-border in-data-[slot=alert-dialog-content]:border-border"
// In a grouped list the first and last rows follow the panel's concentric corners.
export const listGroupedEdgeClassName =
  "first:rounded-t-[calc(var(--radius-container)-1px)] last:rounded-b-[calc(var(--radius-container)-1px)]"
export const listItemClassName = cn(
  "relative flex w-full min-w-0 min-h-(--size-target-min) items-center gap-md rounded-[inherit] px-lg py-sm text-start font-sans tracking-body",
  "outline-hidden transition-control duration-fast ease-standard",
  "has-[[data-slot=list-supporting]]:py-md",
  "data-selected:surface-picked",
)
export const listItemInteractiveClassName = "cursor-pointer pointer-fine:hover:overlay-hover active:overlay-pressed focus-visible:focus-ring in-data-[variant=grouped]:focus-visible:-outline-offset-(--outline-width-focus-ring) in-data-[variant=grouped]:focus-visible:rounded-[calc(var(--radius-container)-1px)] in-data-[slot=list-swipe-container]:focus-visible:-outline-offset-(--outline-width-focus-ring)"
export const listLeadingClassName = "flex shrink-0 items-center text-icon-secondary in-data-disabled:text-icon-disabled"
export const listMainClassName = "flex min-w-0 flex-1 flex-col"
export const listTitleClassName = "truncate text-sm font-medium text-text-primary in-data-disabled:text-text-disabled"
export const listSupportingClassName = "truncate text-xs text-text-secondary in-data-disabled:text-text-disabled"
export const listTrailingClassName = "flex shrink-0 items-center gap-sm text-sm text-text-secondary in-data-disabled:text-text-disabled"
export const listChevronClassName = "shrink-0 text-icon-secondary in-data-disabled:text-icon-disabled rtl:-scale-x-100"
// A covered action bleeds through the edges of its row. Each side stays unpainted until the row has slid off it, then
// stays painted through the slide back. Opacity, not visibility, so that the actions stay focusable.
export const listSwipeActionsClassName =
  "absolute inset-y-0 flex items-stretch opacity-0 transition-[opacity] duration-0 delay-(--duration-fast) motion-reduce:delay-0"
export const listSwipeStartActionsClassName =
  "start-0 ltr:in-data-[swipe-exposed=left]:opacity-100 ltr:in-data-[swipe-exposed=left]:delay-0 rtl:in-data-[swipe-exposed=right]:opacity-100 rtl:in-data-[swipe-exposed=right]:delay-0"
export const listSwipeEndActionsClassName =
  "end-0 ltr:in-data-[swipe-exposed=right]:opacity-100 ltr:in-data-[swipe-exposed=right]:delay-0 rtl:in-data-[swipe-exposed=left]:opacity-100 rtl:in-data-[swipe-exposed=left]:delay-0"
export const listSwipeActionClassName =
  "flex min-w-(--size-target-min) flex-col items-center justify-center gap-2xs px-md text-xs font-medium outline-hidden focus-visible:focus-ring in-data-[slot=list-swipe-container]:focus-visible:-outline-offset-(--outline-width-focus-ring)"
export const listSwipeActionToneClassNames = { default: "bg-accent text-text-on-accent", danger: "bg-danger text-text-on-danger" } as const

export const LIST_SWIPE_ACTION_WIDTH = 76

export type ListVariant = keyof typeof listVariantClassNames

export type ListContext = {
  readonly selectionMode: boolean
  readonly variant: ListVariant
  /** A row joins with its element and learns whether it is the first, since the first row of a grouped list draws no line above it. */
  register: (element: () => Element | null) => { readonly first: boolean; unregister: () => void }
}
export const listKey = Symbol("list")

export type ListProps = {
  /** Names the list for screen readers: "Customers". */
  label: string
  /** grouped: one Card with a divider between rows. cards: one Card per row. */
  variant?: ListVariant
  /** Every row shows a checkbox named by its title. */
  selectionMode?: boolean
  class?: ClassValue
  /** ListItems. Each wraps itself in its list row. */
  children?: Snippet
} & Omit<HTMLAttributes<HTMLUListElement>, "class" | "children">

export type ListSwipeAction = {
  label: string
  /** An icon, as a snippet: {#snippet trash()}<IconTrash size={16} />{/snippet}. */
  icon?: Snippet
  tone?: "default" | "danger"
  onPress: () => void
}

export type ListItemProps = {
  /** An icon, an Avatar or another mark at the start. */
  leading?: Snippet
  /** The main text: "Acme Inc". */
  title: string | Snippet
  /** A second line under the title. */
  supporting?: string | Snippet
  /** Content at the end: a figure, a Badge. */
  trailing?: string | Snippet
  /** With it the row is a link. */
  href?: string
  /** With it, and no href, the row is a button. */
  onPress?: (event: MouseEvent) => void
  /** In selection mode the checkbox is on: bind it with bind:selected. Otherwise the row is the current one. */
  selected?: boolean
  onSelectedChange?: (selected: boolean) => void
  disabled?: boolean
  /** Shows the chevron at the end, for a row that opens something. */
  chevron?: boolean
  /** Swipe actions revealed by dragging toward the end. */
  leadingActions?: ListSwipeAction[]
  /** Swipe actions revealed by dragging toward the start. */
  trailingActions?: ListSwipeAction[]
  class?: ClassValue
} & Omit<HTMLAttributes<HTMLElement>, "title" | "class" | "children" | "onclick">
