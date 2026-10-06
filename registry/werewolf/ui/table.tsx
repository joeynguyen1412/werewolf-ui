import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/table.spec.json. Rows of data edge to edge: a divider under each row, secondary
// header text, the neutral hover overlay on body rows. No outer border or corners; put it on a surface that has them.
const tableContainerClassName = "relative w-full overflow-x-auto"

const tableClassName = "w-full caption-bottom border-collapse font-sans text-md text-text-primary"

// Header rows don't highlight on hover; the last body row needs no divider under it.
const tableHeaderClassName = "[&_tr]:hover:bg-none"
const tableBodyClassName = "[&_tr:last-child]:border-b-0"
const tableFooterClassName = "border-t border-border bg-background-sunken font-medium [&_tr]:border-b-0 [&_tr]:hover:bg-none"

// Not transition-colors: a row can hold controls, and it would fade their focus ring in from the text color.
const tableRowClassName = "border-b border-border transition-[background-color] duration-fast ease-standard hover:overlay-hover"

const tableCaptionClassName = "mt-md text-sm text-text-secondary"

// Numbers end-aligned in mono with tabular figures, so digits line up down a column.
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
  },
  defaultVariants: {
    align: "start",
    numeric: false,
  },
})

const tableHeadClassName = "h-element-md px-md text-sm font-medium whitespace-nowrap text-text-secondary"
const tableDataClassName = "px-md py-sm"

const tableHeadVariants = (...args: Parameters<typeof tableCellCva>) => cn(tableCellCva(...args), tableHeadClassName)
const tableCellVariants = (...args: Parameters<typeof tableCellCva>) => cn(tableCellCva(...args), tableDataClassName)

type CellProps = VariantProps<typeof tableCellCva>

// A wide table scrolls sideways inside its container instead of widening the page.
function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className={tableContainerClassName}>
      <table data-slot="table" className={cn(tableClassName, className)} {...props} />
    </div>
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

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr data-slot="table-row" className={cn(tableRowClassName, className)} {...props} />
}

// Column headers default to scope="col", so screen readers read them with each cell.
function TableHead({ className, align, numeric, scope = "col", ...props }: React.ComponentProps<"th"> & CellProps) {
  return <th data-slot="table-head" scope={scope} className={cn(tableHeadVariants({ align, numeric }), className)} {...props} />
}

function TableCell({ className, align, numeric, ...props }: React.ComponentProps<"td"> & CellProps) {
  return <td data-slot="table-cell" className={cn(tableCellVariants({ align, numeric }), className)} {...props} />
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return <caption data-slot="table-caption" className={cn(tableCaptionClassName, className)} {...props} />
}

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  tableCaptionClassName,
  tableCellVariants,
  tableClassName,
  tableFooterClassName,
  tableHeadVariants,
  tableRowClassName,
}
