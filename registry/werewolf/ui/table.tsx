import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
// The ssr entry needs no React context, so Table stays usable in Server Components (DESIGN.md 9.1).
import { IconChevronDown, IconArrowsUpDown, IconChevronUp } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { MarkSwap } from "@/registry/werewolf/lib/mark-swap"

// Token bindings mirror components/table.spec.json. Rows of data edge to edge: a divider under each row, secondary
// header text, the neutral hover overlay on body rows. No outer border or corners; put it on a surface that has them.
const tableContainerClassName = "relative w-full overflow-x-auto"
// pending: the next page, sort or filter is still loading. The rows on screen stay (never blanked) and dim to
// opacity-pending with duration-medium; the container is marked aria-busy and a polite status next to it says pendingLabel.
const tableContainerPendingClassName = "data-pending:[&_tbody]:opacity-pending"
const tablePendingStatusClassName = "sr-only"

const tableClassName = "w-full caption-bottom border-collapse font-sans text-sm text-text-primary"

// Header rows don't highlight on hover; the last body row needs no divider under it.
const tableHeaderClassName = "[&_tr]:hover:bg-none"
// The body fades to and from its pending dim (Table pending), with no fade under reduced motion.
const tableBodyClassName = "[&_tr:last-child]:border-b-0 transition-opacity duration-medium ease-standard motion-reduce:transition-none"
const tableFooterClassName = "border-t border-border bg-background-sunken font-medium [&_tr]:border-b-0 [&_tr]:hover:bg-none"

// Not transition-colors: a row can hold controls, and it would fade their focus ring in from the text color. A
// selected row takes the muted accent, with its own strong text color: set by the selected prop, or by a checked
// TableRowSelect inside it. A row that is a ContextMenuTrigger keeps the hover tint while its menu is open, so the
// row the menu acts on stays marked, and draws its focus ring inside its own edges, where the scroll container can't
// clip it, with no gap band around it.
const tableRowClassName = [
  "border-b border-border transition-control duration-fast ease-standard hover:overlay-hover aria-expanded:overlay-hover",
  "focus-visible:[outline-offset:calc(-1*var(--outline-width-focus-ring))] focus-visible:[--werewolf-focus-gap:0_0_transparent]",
  "data-selected:bg-accent-muted data-selected:text-text-on-muted",
  "has-[[data-slot=table-row-select][aria-checked=true]]:bg-accent-muted has-[[data-slot=table-row-select][aria-checked=true]]:text-text-on-muted",
].join(" ")

const tableCaptionClassName = "mt-md text-sm text-text-secondary"

// Numbers end-aligned in mono with tabular figures, so digits line up down a column. fit shrinks a column to its
// content: a checkbox, a row's actions.
const tableCellCva = cva("align-middle", {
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

const tableHeadClassName = "h-element-md px-md text-sm font-medium whitespace-nowrap text-text-secondary"
const tableDataClassName = "px-md py-sm"

const tableHeadVariants = (...args: Parameters<typeof tableCellCva>) => cn(tableCellCva(...args), tableHeadClassName)
const tableCellVariants = (...args: Parameters<typeof tableCellCva>) => cn(tableCellCva(...args), tableDataClassName)

// A sortable header is a button with the header's text and a caret, pulled into the cell's padding so the label
// stays where it was. Hover shows primary text; the 24px hit area keeps it a target.
const tableSortButtonClassName = [
  "relative -mx-xs inline-flex items-center gap-xs rounded-inner px-xs",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-[color] duration-fast ease-standard",
  "outline-hidden hover:text-text-primary focus-visible:focus-ring",
  "[&_svg]:shrink-0 [&_svg]:text-icon-secondary",
].join(" ")

// The bars above and below a table: search, filters and actions on top; the count and Pagination under it.
const tableToolbarClassName = "flex flex-wrap items-center gap-sm"
const tableActionsClassName = "ms-auto flex flex-wrap items-center gap-sm"

// One full-width row when there is nothing to show.
const tableEmptyClassName = "px-md py-2xl text-center text-sm text-text-secondary"

type CellProps = VariantProps<typeof tableCellCva>

// A wide table scrolls sideways inside its container instead of widening the page.
type TableProps = React.ComponentProps<"table"> & {
  /**
   * The next page, sort or filter is still loading. Change it in a transition (useTransition) so the current rows
   * stay, and pass its isPending here: the rows dim and the table is marked busy instead of going blank.
   */
  pending?: boolean
  pendingLabel?: string
}

function Table({ className, pending = false, pendingLabel = "Loading", ...props }: TableProps) {
  return (
    <>
      {/* Outside the table: some screen readers hold back what changes inside an aria-busy region. */}
      {/* Always there, empty until pending, so screen readers are already listening when the label arrives. */}
      <span data-slot="table-pending-status" role="status" aria-live="polite" className={tablePendingStatusClassName}>
        {pending ? pendingLabel : null}
      </span>
      <div
        data-slot="table-container"
        data-pending={pending || undefined}
        aria-busy={pending || undefined}
        className={cn(tableContainerClassName, tableContainerPendingClassName)}
      >
        <table data-slot="table" className={cn(tableClassName, className)} {...props} />
      </div>
    </>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={cn(tableHeaderClassName, className)} {...props} />
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={cn(tableBodyClassName, className)} {...props} />
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return <tfoot data-slot="table-footer" className={cn(tableFooterClassName, className)} {...props} />
}

type TableRowProps = React.ComponentProps<"tr"> & {
  /** Picked with the row's Checkbox: the muted accent fill. The Checkbox says so to screen readers. */
  selected?: boolean
}

function TableRow({ className, selected = false, ...props }: TableRowProps) {
  return <tr data-slot="table-row" data-selected={selected ? "" : undefined} className={cn(tableRowClassName, className)} {...props} />
}

type SortDirection = "ascending" | "descending" | "none"

type TableHeadProps = React.ComponentProps<"th"> &
  CellProps & {
    /** How the column is sorted. Sets aria-sort and picks the caret. */
    sortDirection?: SortDirection
    /** Makes the header a button that sorts by the column. */
    onSort?: () => void
  }

const SORT_ICONS = { ascending: IconChevronUp, descending: IconChevronDown, none: IconArrowsUpDown } as const

// Column headers default to scope="col", so screen readers read them with each cell. aria-sort only on the column
// the table is sorted by.
function TableHead({ className, align, numeric, fit, scope = "col", sortDirection, onSort, children, ...props }: TableHeadProps) {
  const IconArrowsSort = SORT_ICONS[sortDirection ?? "none"]
  return (
    <th
      data-slot="table-head"
      scope={scope}
      aria-sort={sortDirection && sortDirection !== "none" ? sortDirection : undefined}
      className={cn(tableHeadVariants({ align, numeric, fit }), className)}
      {...props}
    >
      {onSort ? (
        <button type="button" data-slot="table-sort" onClick={onSort} className={tableSortButtonClassName}>
          {children}
          <MarkSwap mark={sortDirection ?? "none"}>
            <IconArrowsSort size={16} aria-hidden="true" />
          </MarkSwap>
        </button>
      ) : (
        children
      )}
    </th>
  )
}

function TableCell({ className, align, numeric, fit, ...props }: React.ComponentProps<"td"> & CellProps) {
  return <td data-slot="table-cell" className={cn(tableCellVariants({ align, numeric, fit }), className)} {...props} />
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn(tableCaptionClassName, className)} {...props} />
}

type TableEmptyProps = Omit<React.ComponentProps<"td">, "colSpan"> & {
  /** How many columns the table has, so the row spans them all. */
  colSpan: number
}

// Goes in TableBody in place of the rows: "No members match your search."
function TableEmpty({ className, colSpan, ...props }: TableEmptyProps) {
  return (
    <tr data-slot="table-empty">
      <td colSpan={colSpan} className={cn(tableEmptyClassName, className)} {...props} />
    </tr>
  )
}

function TableToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="table-toolbar" className={cn(tableToolbarClassName, className)} {...props} />
}

// The end of a toolbar: buttons that act on the table, or Pagination.
function TableActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="table-actions" className={cn(tableActionsClassName, className)} {...props} />
}

export {
  Table,
  TableActions,
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  tableActionsClassName,
  tableBodyClassName,
  tableCaptionClassName,
  tableCellVariants,
  tableClassName,
  tableEmptyClassName,
  tableFooterClassName,
  tableHeadVariants,
  tableRowClassName,
  tableSortButtonClassName,
  tableToolbarClassName,
  tableContainerPendingClassName,
  type SortDirection,
  type TableProps,
  type TableHeadProps,
  type TableRowProps,
}
