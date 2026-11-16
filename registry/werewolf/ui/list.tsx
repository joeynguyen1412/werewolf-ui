"use client"

import * as React from "react"
import { IconChevronRight } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Checkbox } from "@/registry/werewolf/ui/checkbox"
import { Separator } from "@/registry/werewolf/ui/separator"

// Token bindings mirror components/list.spec.json. A ul of rows: grouped is one Card box with a Separator line between
// rows, cards is one Card box per row with spacing-sm between them. A row is at least size-target-min tall and grows
// with its second line, so it never has a fixed height.
export const listRootClassName = "flex min-w-0 list-none flex-col p-0 font-sans"
const listVariantClassNames = {
  grouped: "rounded-container border border-border bg-background-surface",
  cards: "gap-sm",
} as const
const listCardRowClassName = "rounded-container border border-border bg-background-surface"
// In a grouped list the first and last rows follow the card's corners, one border width inside them.
const listGroupedEdgeClassName =
  "first:rounded-t-[calc(var(--radius-container)-1px)] last:rounded-b-[calc(var(--radius-container)-1px)]"
export const listItemClassName = cn(
  "relative flex w-full min-w-0 min-h-(--size-target-min) items-center gap-md rounded-[inherit] px-lg py-sm text-start font-sans",
  "outline-hidden transition-control duration-fast ease-standard",
  "data-selected:bg-accent-muted"
)
const listItemInteractiveClassName = "cursor-pointer hover:overlay-hover active:overlay-pressed focus-visible:focus-ring"
export const listLeadingClassName = "flex shrink-0 items-center text-icon-secondary in-data-disabled:text-icon-disabled"
export const listMainClassName = "flex min-w-0 flex-1 flex-col"
export const listTitleClassName =
  "truncate text-sm font-medium text-text-primary in-data-selected:text-text-on-muted in-data-disabled:text-text-disabled"
export const listSupportingClassName = "truncate text-xs text-text-secondary in-data-disabled:text-text-disabled"
export const listTrailingClassName =
  "flex shrink-0 items-center gap-sm text-sm text-text-secondary in-data-disabled:text-text-disabled"
export const listChevronClassName = "shrink-0 text-icon-secondary in-data-disabled:text-icon-disabled rtl:-scale-x-100"

type ListVariant = keyof typeof listVariantClassNames

const ListContext = React.createContext<{ selectionMode: boolean }>({ selectionMode: false })

export type ListProps = React.ComponentPropsWithoutRef<"ul"> & {
  /** Names the list for screen readers: "Customers". */
  label: string
  /** grouped: one Card with a divider between rows. cards: one Card per row. */
  variant?: ListVariant
  /** Every row shows a checkbox named by its title. */
  selectionMode?: boolean
}

function List({ label, variant = "grouped", selectionMode = false, className, children, ...props }: ListProps) {
  const context = React.useMemo(() => ({ selectionMode }), [selectionMode])
  const rows = React.Children.toArray(children)
  return (
    <ListContext.Provider value={context}>
      <ul
        data-slot="list"
        data-variant={variant}
        aria-label={label}
        className={cn(listRootClassName, listVariantClassNames[variant], className)}
        {...props}
      >
        {rows.map((row, index) => (
          <li
            key={React.isValidElement(row) && row.key !== null ? row.key : index}
            data-slot="list-row"
            className={cn("flex min-w-0 flex-col", variant === "cards" ? listCardRowClassName : listGroupedEdgeClassName)}
          >
            {variant === "grouped" && index > 0 && <Separator />}
            {row}
          </li>
        ))}
      </ul>
    </ListContext.Provider>
  )
}

export type ListItemProps = Omit<React.ComponentPropsWithoutRef<"div">, "title" | "onClick"> & {
  /** An icon, an Avatar or another mark at the start. */
  leading?: React.ReactNode
  /** The main text: "Acme Inc". */
  title: React.ReactNode
  /** A second line under the title. */
  supporting?: React.ReactNode
  /** Content at the end: a figure, a Badge. */
  trailing?: React.ReactNode
  /** With it the row is a link. */
  href?: string
  /** With it, and no href, the row is a button. */
  onPress?: (event: React.MouseEvent<HTMLButtonElement>) => void
  /** In selection mode the checkbox is on. Otherwise the row is the current one. */
  selected?: boolean
  /** Called with the next value when the row is pressed in selection mode. */
  onSelectedChange?: (selected: boolean) => void
  disabled?: boolean
  /** Shows the chevron at the end, for a row that opens something. */
  chevron?: boolean
  /** Native only: swipe actions. Accepted so shared code type-checks, and not rendered on web. */
  leadingActions?: unknown
  trailingActions?: unknown
}

function ListItem({
  leading,
  title,
  supporting,
  trailing,
  href,
  onPress,
  selected = false,
  onSelectedChange,
  disabled = false,
  chevron = false,
  leadingActions: _leadingActions,
  trailingActions: _trailingActions,
  className,
  ...props
}: ListItemProps) {
  const { selectionMode } = React.useContext(ListContext)
  const titleId = React.useId()
  const interactive = !disabled && (selectionMode || href !== undefined || onPress !== undefined)
  const state = {
    "data-slot": "list-item",
    "data-selected": selected ? "" : undefined,
    "data-disabled": disabled ? "" : undefined,
    "aria-current": !selectionMode && selected ? ("true" as const) : undefined,
  }
  const classes = cn(listItemClassName, interactive && listItemInteractiveClassName, disabled && "cursor-not-allowed", className)

  const content = (
    <>
      {leading !== undefined && (
        <span data-slot="list-leading" className={listLeadingClassName}>
          {leading}
        </span>
      )}
      <span data-slot="list-main" className={listMainClassName}>
        <span id={titleId} data-slot="list-title" className={listTitleClassName}>
          {title}
        </span>
        {supporting !== undefined && (
          <span data-slot="list-supporting" className={listSupportingClassName}>
            {supporting}
          </span>
        )}
      </span>
      {trailing !== undefined && (
        <span data-slot="list-trailing" className={listTrailingClassName}>
          {trailing}
        </span>
      )}
      {chevron && !selectionMode && (
        <IconChevronRight data-slot="list-chevron" aria-hidden size={16} className={listChevronClassName} />
      )}
    </>
  )

  if (selectionMode) {
    return (
      <div
        {...props}
        {...state}
        onClick={() => !disabled && onSelectedChange?.(!selected)}
        className={classes}
      >
        <Checkbox
          checked={selected}
          disabled={disabled}
          aria-labelledby={titleId}
          // The box reports its own press through onCheckedChange, so the row must not toggle a second time.
          onClick={(event) => event.stopPropagation()}
          onCheckedChange={(checked) => onSelectedChange?.(checked === true)}
        />
        {content}
      </div>
    )
  }

  if (href !== undefined && !disabled) {
    return (
      <a {...(props as React.ComponentPropsWithoutRef<"a">)} {...state} href={href} className={classes}>
        {content}
      </a>
    )
  }

  if (onPress !== undefined && href === undefined) {
    return (
      <button
        {...(props as React.ComponentPropsWithoutRef<"button">)}
        {...state}
        type="button"
        disabled={disabled}
        onClick={onPress}
        className={classes}
      >
        {content}
      </button>
    )
  }

  return (
    <div {...props} {...state} aria-disabled={disabled || undefined} className={classes}>
      {content}
    </div>
  )
}

export { List, ListItem }
