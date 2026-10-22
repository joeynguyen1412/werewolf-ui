"use client"

import * as React from "react"
import { IconSearch, IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { Input } from "@/registry/werewolf/ui/input"

type FilterBarSize = "sm" | "md" | "lg"

export type FilterBarProps = Omit<React.ComponentPropsWithoutRef<"div">, "role"> & {
  /** Names the search landmark: "Filter orders". */
  label: string
  size?: FilterBarSize
  /** How many filters are set. Above zero, with onClear, the bar shows the clear button. */
  activeCount?: number
  onClear?: () => void
  /** Text of the clear button. Default "Clear filters". */
  clearLabel?: string
  /** The number of results, such as "24 orders". Announced politely when it changes. */
  resultText?: React.ReactNode
}

export type FilterBarSearchProps = Omit<React.ComponentProps<typeof Input>, "type" | "size" | "leadingIcon"> & {
  /** Names the field: "Search orders". The placeholder is not a name. */
  label: string
}

// Token bindings mirror components/filter-bar.spec.json. One wrapping row: the search field grows, the filters keep
// their own width, and the clear button and the result count sit at the end.
export const filterBarRootClassName = "flex min-w-0 flex-wrap items-center gap-sm font-sans"
export const filterBarSearchClassName = "min-w-48 flex-1 sm:max-w-80"
// The clear button fades in when the first filter is set. The fade sits on a wrapper, so the button keeps its own
// transition for hover and press.
export const filterBarClearClassName = "flex transition-[opacity] duration-fast ease-standard starting:opacity-0"
export const filterBarResultClassName = "ms-auto text-sm text-text-secondary tabular-nums"

const FilterBarSizeContext = React.createContext<FilterBarSize>("md")

function FilterBar({
  label,
  size = "md",
  activeCount = 0,
  onClear,
  clearLabel = "Clear filters",
  resultText,
  className,
  children,
  ...props
}: FilterBarProps) {
  const showClear = activeCount > 0 && onClear !== undefined
  return (
    <FilterBarSizeContext.Provider value={size}>
      <div role="search" aria-label={label} data-slot="filter-bar" data-size={size} className={cn(filterBarRootClassName, className)} {...props}>
        {children}
        {showClear && (
          <span data-slot="filter-bar-clear" className={filterBarClearClassName}>
            <Button variant="ghost" size={size} onClick={onClear}>
              <IconX size={16} aria-hidden="true" />
              {clearLabel}
            </Button>
          </span>
        )}
        {resultText !== undefined && (
          <p data-slot="filter-bar-result" role="status" className={filterBarResultClassName}>
            {resultText}
          </p>
        )}
      </div>
    </FilterBarSizeContext.Provider>
  )
}

function FilterBarSearch({ label, className, ...props }: FilterBarSearchProps) {
  const size = React.useContext(FilterBarSizeContext)
  return (
    <Input
      type="search"
      size={size}
      leadingIcon={<IconSearch size={16} />}
      className={cn(filterBarSearchClassName, className)}
      {...props}
      // label always names the field, even if aria-label is also passed.
      aria-label={label}
    />
  )
}

export { FilterBar, FilterBarSearch }
