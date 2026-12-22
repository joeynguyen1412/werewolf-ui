"use client"

import * as React from "react"
import { flushSync } from "react-dom"

import { cn } from "@/registry/werewolf/lib/utils"
import { Reveal } from "@/registry/werewolf/lib/reveal"
import { Button } from "@/registry/werewolf/ui/button"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"

// Token bindings mirror the selection parts of components/table.spec.json. Picking rows of a Table: TableSelection
// holds the picked values, each TableRowSelect registers its row's value and label, TableSelectAll follows them, and
// TableSelectionBar counts and names them. A client file of its own, so Table stays usable in Server Components.
const tableSelectionClassName = "flex w-full flex-col gap-md"

// A page surface like Card: border, no shadow. One step less padding top and bottom (DESIGN.md 15, rule 7).
const tableSelectionBarClassName =
  "flex flex-wrap items-center gap-md rounded-container border border-border bg-background-surface [--ring-offset-color:var(--color-background-surface)] px-lg py-md font-sans shadow-panel"
// The bar opens its own space and gives it back, above or below the table.
const tableSelectionRevealClassName = "not-first:-mt-md not-first:*:pt-md first:-mb-md first:*:pb-md"
// The count and names keep at least 16rem; on a narrow screen the buttons wrap under them instead of squeezing them.
const tableSelectionSummaryClassName = "flex min-w-0 grow basis-64 flex-col gap-xs"
const tableSelectionCountClassName = "text-sm font-medium text-text-primary"
// The names stay on one line: the list truncates, the count after it never does.
const tableSelectionNamesClassName = "flex min-w-0 gap-xs text-sm text-text-secondary"
const tableSelectionActionsClassName = "ms-auto flex flex-wrap items-center gap-sm"

type TableSelectionContextValue = {
  value: string[]
  setValue: (next: string[]) => void
  /** Rows on screen, in the order they registered: value -> label. */
  rows: Map<string, string>
  register: (value: string, label: string) => () => void
  selectAllRef: React.RefObject<HTMLButtonElement | null>
}

const TableSelectionContext = React.createContext<TableSelectionContextValue | null>(null)

function useSelectionContext(part: string) {
  const selection = React.useContext(TableSelectionContext)
  if (!selection) throw new Error(`${part} must be inside a TableSelection`)
  return selection
}

const rowsLabel = (total: number) => (total === 1 ? "row" : "rows")
const countText = (picked: number, total: number) => `${picked} of ${total} ${rowsLabel(total)} selected`

type TableSelectionProps = Omit<React.ComponentProps<"div">, "defaultValue"> & {
  /** Values of the rows picked on first render, when you don't control them. */
  defaultValue?: string[]
  /** Values of the picked rows, when you control them. Pair it with onValueChange. */
  value?: string[]
  onValueChange?: (value: string[]) => void
}

function TableSelection({ defaultValue = [], value: valueProp, onValueChange, className, children, ...props }: TableSelectionProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const controlled = valueProp !== undefined
  const setValue = React.useCallback(
    (next: string[]) => {
      if (!controlled) setUncontrolled(next)
      onValueChange?.(next)
    },
    [controlled, onValueChange]
  )

  const [rows, setRows] = React.useState<Map<string, string>>(() => new Map())
  const register = React.useCallback((rowValue: string, label: string) => {
    setRows((current) => new Map(current).set(rowValue, label))
    return () =>
      setRows((current) => {
        const next = new Map(current)
        next.delete(rowValue)
        return next
      })
  }, [])

  const selectAllRef = React.useRef<HTMLButtonElement | null>(null)
  const context = React.useMemo<TableSelectionContextValue>(
    () => ({ value, setValue, rows, register, selectAllRef }),
    [value, setValue, rows, register]
  )

  return (
    <TableSelectionContext.Provider value={context}>
      <div data-slot="table-selection" className={cn(tableSelectionClassName, className)} {...props}>
        {children}
        {/* Persistent, so a count that changes is read out; a region that mounts with its text often is not. */}
        <p role="status" className="sr-only">
          {value.length > 0 && rows.size > 0 ? countText(value.length, rows.size) : ""}
        </p>
      </div>
    </TableSelectionContext.Provider>
  )
}

type SelectCheckboxProps = React.AriaAttributes & {
  disabled?: boolean
  className?: string
}

// Every row on screen picked: on. Some: partly on. A press on partly on picks the rest, a press on on clears them.
function TableSelectAll({
  "aria-label": ariaLabel = "Select all rows",
  disabled,
  className,
  ...aria
}: SelectCheckboxProps) {
  const { value, setValue, rows, selectAllRef } = useSelectionContext("TableSelectAll")
  const onScreen = [...rows.keys()]
  const picked = onScreen.filter((v) => value.includes(v)).length
  const checked = onScreen.length > 0 && picked === onScreen.length ? true : picked > 0 ? "indeterminate" : false
  return (
    <Checkbox
      {...aria}
      ref={selectAllRef}
      data-slot="table-select-all"
      aria-label={ariaLabel}
      checked={checked}
      disabled={disabled || onScreen.length === 0}
      onCheckedChange={() =>
        setValue(checked === true ? value.filter((v) => !rows.has(v)) : [...value, ...onScreen.filter((v) => !value.includes(v))])
      }
      className={className}
    />
  )
}

type TableRowSelectProps = SelectCheckboxProps & {
  /** The row's id; it is what TableSelection's value holds. */
  value: string
  /** The row's name, shown in TableSelectionBar. Also names the checkbox: "Select <label>". */
  label: string
}

// The row's checkbox. Its row takes the muted accent through :has() on TableRow, so TableRow needs no prop.
function TableRowSelect({
  value: rowValue,
  label,
  "aria-label": ariaLabel,
  disabled,
  className,
  ...aria
}: TableRowSelectProps) {
  const { value, setValue, register } = useSelectionContext("TableRowSelect")
  React.useLayoutEffect(() => register(rowValue, label), [register, rowValue, label])
  const checked = value.includes(rowValue)
  return (
    <Checkbox
      {...aria}
      data-slot="table-row-select"
      aria-label={ariaLabel ?? `Select ${label}`}
      checked={checked}
      disabled={disabled}
      onCheckedChange={(next) => setValue(next === true ? [...value, rowValue] : value.filter((v) => v !== rowValue))}
      className={className}
    />
  )
}

type TableSelectionBarProps = React.ComponentProps<"div"> & {
  /** How many names show before the rest becomes "+N". */
  max?: number
}

// Shows only while a row is picked: the count, the names in the order they were picked, then Select all, the app's
// actions (children) and Clear selection. Focus moves before a button it pressed goes away.
function TableSelectionBar({ max = 3, className, children, ...props }: TableSelectionBarProps) {
  const { value, setValue, rows, selectAllRef } = useSelectionContext("TableSelectionBar")
  const clearRef = React.useRef<HTMLButtonElement | null>(null)
  // Rows register once they mount, so the server and the first render show no bar.
  if (rows.size === 0) return null

  const names = value.flatMap((v) => (rows.has(v) ? [rows.get(v)!] : []))
  const shown = names.slice(0, max)
  const more = value.length - shown.length
  const onScreen = [...rows.keys()]
  const allPicked = onScreen.every((v) => value.includes(v))

  const selectAll = () => {
    flushSync(() => setValue([...value, ...onScreen.filter((v) => !value.includes(v))]))
    clearRef.current?.focus()
  }
  const clear = () => {
    flushSync(() => setValue([]))
    selectAllRef.current?.focus()
  }

  return (
    <Reveal open={value.length > 0} className={tableSelectionRevealClassName}>
      <div data-slot="table-selection-bar" className={cn(tableSelectionBarClassName, className)} {...props}>
        <div className={tableSelectionSummaryClassName}>
          <p className={tableSelectionCountClassName}>{countText(value.length, rows.size)}</p>
          <p data-slot="table-selection-names" className={tableSelectionNamesClassName}>
            <span data-slot="table-selection-list" className="truncate">
              {shown.join(", ")}
            </span>
            {more > 0 && (
              <span data-slot="table-selection-more" className="shrink-0">
                +{more}
                <span className="sr-only"> more</span>
              </span>
            )}
          </p>
        </div>
        <div className={tableSelectionActionsClassName}>
          {!allPicked && (
            <Button variant="ghost" size="sm" onClick={selectAll}>
              Select all
            </Button>
          )}
          {children}
          <Button ref={clearRef} variant="ghost" size="sm" onClick={clear}>
            Clear selection
          </Button>
        </div>
      </div>
    </Reveal>
  )
}

export {
  TableSelection,
  TableSelectAll,
  TableRowSelect,
  TableSelectionBar,
  tableSelectionClassName,
  tableSelectionBarClassName,
  tableSelectionSummaryClassName,
  tableSelectionCountClassName,
  tableSelectionNamesClassName,
  tableSelectionActionsClassName,
  type TableSelectionProps,
  type TableRowSelectProps,
  type TableSelectionBarProps,
}
