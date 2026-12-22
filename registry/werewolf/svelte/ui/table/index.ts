import type { Snippet } from "svelte"
import type { AriaAttributes, ClassValue, HTMLAttributes, HTMLTdAttributes, HTMLThAttributes, HTMLTableAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"
import IconArrowsUpDown from "@tabler/icons-svelte-runes/icons/arrows-up-down"
import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"
import IconChevronUp from "@tabler/icons-svelte-runes/icons/chevron-up"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Table } from "./Table.svelte"
export { default as TableHeader } from "./TableHeader.svelte"
export { default as TableBody } from "./TableBody.svelte"
export { default as TableFooter } from "./TableFooter.svelte"
export { default as TableRow } from "./TableRow.svelte"
export { default as TableHead } from "./TableHead.svelte"
export { default as TableCell } from "./TableCell.svelte"
export { default as TableCaption } from "./TableCaption.svelte"
export { default as TableEmpty } from "./TableEmpty.svelte"
export { default as TableToolbar } from "./TableToolbar.svelte"
export { default as TableActions } from "./TableActions.svelte"
export { default as TableSelection } from "./TableSelection.svelte"
export { default as TableSelectAll } from "./TableSelectAll.svelte"
export { default as TableRowSelect } from "./TableRowSelect.svelte"
export { default as TableSelectionBar } from "./TableSelectionBar.svelte"

// Token bindings mirror components/table.spec.json. Rows of data edge to edge: a divider under each row, secondary
// header text, the neutral hover overlay on body rows. No outer border or corners; put it on a surface that has them.
export const tableContainerClassName = "relative w-full overflow-x-auto"
// pending: the next page, sort or filter is still loading. The rows on screen stay (never blanked) and dim to
// opacity-pending with duration-medium; the container is marked aria-busy and a polite status next to it says pendingLabel.
export const tableContainerPendingClassName = "data-pending:[&_tbody]:opacity-pending"
export const tablePendingStatusClassName = "sr-only"

export const tableClassName = "w-full caption-bottom border-collapse font-sans text-sm text-text-primary"

// Header rows don't highlight on hover; the last body row needs no divider under it.
export const tableHeaderClassName = "[&_tr]:hover:bg-none"
// The body fades to and from its pending dim (Table pending), with no fade under reduced motion.
export const tableBodyClassName = "[&_tr:last-child]:border-b-0 transition-opacity duration-medium ease-standard motion-reduce:transition-none"
export const tableFooterClassName = "border-t border-border bg-background-sunken font-medium [&_tr]:border-b-0 [&_tr]:hover:bg-none"

// Not transition-colors: a row can hold controls, and it would fade their focus ring in from the text color. A
// selected row takes the muted accent, with its own strong text color: set by the selected prop, or by a checked
// TableRowSelect inside it. A row that is a ContextMenuTrigger keeps the hover tint while its menu is open, so the
// row the menu acts on stays marked, and draws its focus ring inside its own edges, where the scroll container can't
// clip it, with no gap band around it.
export const tableRowClassName = [
  "border-b border-border transition-control duration-fast ease-standard hover:overlay-hover aria-expanded:overlay-hover",
  "focus-visible:[outline-offset:calc(-1*var(--outline-width-focus-ring))] focus-visible:[--werewolf-focus-gap:0_0_transparent]",
  "data-selected:bg-accent-muted data-selected:text-text-on-muted",
  "has-[[data-slot=table-row-select][aria-checked=true]]:bg-accent-muted has-[[data-slot=table-row-select][aria-checked=true]]:text-text-on-muted",
].join(" ")

export const tableCaptionClassName = "mt-md text-sm text-text-secondary"

// Numbers end-aligned in mono with tabular figures, so digits line up down a column. fit shrinks a column to its
// content: a checkbox, a row's actions.
export const tableCellCva = cva("align-middle", {
  variants: {
    align: {
      start: "text-start",
      center: "text-center",
      end: "text-end",
    },
    numeric: {
      true: "font-mono text-end tabular-nums",
      false: "",
    },
    fit: {
      true: "w-px whitespace-nowrap",
      false: "",
    },
  },
  defaultVariants: {
    align: "start",
    numeric: false,
    fit: false,
  },
})

export const tableHeadClassName = "h-element-md px-md text-sm font-medium whitespace-nowrap text-text-secondary"
export const tableDataClassName = "px-md py-sm"

export const tableHeadVariants = (...args: Parameters<typeof tableCellCva>) => cn(tableCellCva(...args), tableHeadClassName)
export const tableCellVariants = (...args: Parameters<typeof tableCellCva>) => cn(tableCellCva(...args), tableDataClassName)

// A sortable header is a button with the header's text and a caret, pulled into the cell's padding so the label
// stays where it was. Hover shows primary text; the 24px hit area keeps it a target.
export const tableSortButtonClassName = [
  "relative -mx-xs inline-flex items-center gap-xs rounded-inner px-xs",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-[color] duration-fast ease-standard",
  "outline-hidden hover:text-text-primary focus-visible:focus-ring",
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary",
].join(" ")

// The bars above and below a table: search, filters and actions on top; the count and Pagination under it.
export const tableToolbarClassName = "flex flex-wrap items-center gap-sm"
export const tableActionsClassName = "ms-auto flex flex-wrap items-center gap-sm"

// One full-width row when there is nothing to show.
export const tableEmptyClassName = "px-md py-2xl text-center text-sm text-text-secondary"

export const SORT_ICONS = { ascending: IconChevronUp, descending: IconChevronDown, none: IconArrowsUpDown } as const

export type SortDirection = "ascending" | "descending" | "none"

type Part<T> = Omit<T, "class" | "children"> & { class?: ClassValue; children?: Snippet }

export type CellProps = {
  align?: "start" | "center" | "end"
  numeric?: boolean
  fit?: boolean
}

export type TableProps = Part<HTMLTableAttributes> & {
  /** The next page, sort or filter is still loading: the rows dim and the table is marked busy instead of going blank. */
  pending?: boolean
  pendingLabel?: string
}

export type TableRowProps = Part<HTMLAttributes<HTMLTableRowElement>> & {
  /** Picked with the row's Checkbox: the muted accent fill. The Checkbox says so to screen readers. */
  selected?: boolean
}

export type TableHeadProps = Part<HTMLThAttributes> &
  CellProps & {
    /** How the column is sorted. Sets aria-sort and picks the caret. */
    sortDirection?: SortDirection
    /** Makes the header a button that sorts the column. */
    onSort?: () => void
  }

export type TableCellProps = Part<HTMLTdAttributes> & CellProps

export type TableEmptyProps = Part<HTMLTdAttributes> & {
  /** How many columns the table has, so the row spans them all. */
  colspan: number
}

export type TablePartProps = Part<HTMLAttributes<HTMLElement>>

// Token bindings mirror the selection parts of components/table.spec.json. Picking rows of a Table: TableSelection
// holds the picked values, each TableRowSelect registers its row's value and label, TableSelectAll follows them, and
// TableSelectionBar counts and names them.
export const tableSelectionClassName = "flex w-full flex-col gap-md"

// A page surface like Card: border, no shadow. One step less padding top and bottom (DESIGN.md 15, rule 7).
export const tableSelectionBarClassName =
  "flex flex-wrap items-center gap-md rounded-container border border-border bg-background-surface [--ring-offset-color:var(--color-background-surface)] px-lg py-md font-sans shadow-panel"
// The bar opens its own space and gives it back, above or below the table.
export const tableSelectionRevealClassName = "not-first:-mt-md not-first:*:pt-md first:-mb-md first:*:pb-md"
// The count and names keep at least 16rem; on a narrow screen the buttons wrap under them instead of squeezing them.
export const tableSelectionSummaryClassName = "flex min-w-0 grow basis-64 flex-col gap-xs"
export const tableSelectionCountClassName = "text-sm font-medium text-text-primary"
// The names stay on one line: the list truncates, the count after it never does.
export const tableSelectionNamesClassName = "flex min-w-0 gap-xs text-sm text-text-secondary"
export const tableSelectionActionsClassName = "ms-auto flex flex-wrap items-center gap-sm"

export const tableSelectionCountText = (picked: number, total: number) =>
  `${picked} of ${total} ${total === 1 ? "row" : "rows"} selected`

export type TableSelectionContext = {
  readonly value: string[]
  setValue: (next: string[]) => void
  /** Rows on screen, in the order they registered: value -> label. */
  readonly rows: Map<string, string>
  register: (value: string, label: string) => () => void
  selectAll: HTMLElement | null
}

export const tableSelectionKey = Symbol("table-selection")

export type TableSelectionProps = Part<HTMLAttributes<HTMLDivElement>> & {
  /** Values of the picked rows: bind them with bind:value, or pass them with onValueChange. */
  value?: string[]
  /** Values of the rows picked on first render, when you don't control them. */
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}

// The ARIA attributes a select checkbox passes to its Checkbox, as React's take React.AriaAttributes.
type CheckboxAria = { [K in keyof AriaAttributes]?: Exclude<AriaAttributes[K], null> }

export type TableSelectCheckboxProps = CheckboxAria & {
  disabled?: boolean
  class?: ClassValue
}

export type TableRowSelectProps = TableSelectCheckboxProps & {
  /** The row's id; it is what TableSelection's value holds. */
  value: string
  /** The row's name, shown in TableSelectionBar. Also names the checkbox: "Select <label>". */
  label: string
}

export type TableSelectionBarProps = {
  /** How many names show before the rest becomes "+N". */
  max?: number
  class?: ClassValue
  /** The app's actions on the picked rows, between Select all and Clear selection. */
  children?: Snippet
}
