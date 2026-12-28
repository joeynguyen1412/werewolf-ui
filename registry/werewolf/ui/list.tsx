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
  grouped: "rounded-container border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] shadow-panel in-data-[slot=sheet-content]:border-border in-data-[slot=dialog-content]:border-border in-data-[slot=alert-dialog-content]:border-border",
  cards: "gap-sm",
} as const
const listCardRowClassName = "rounded-container border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] shadow-panel in-data-[slot=sheet-content]:border-border in-data-[slot=dialog-content]:border-border in-data-[slot=alert-dialog-content]:border-border"
// In a grouped list the first and last rows follow the panel's concentric corners.
const listGroupedEdgeClassName =
  "first:rounded-t-[calc(var(--radius-container)-1px)] last:rounded-b-[calc(var(--radius-container)-1px)]"
export const listItemClassName = cn(
  "relative flex w-full min-w-0 min-h-(--size-target-min) items-center gap-md rounded-[inherit] px-lg py-sm text-start font-sans tracking-body",
  "outline-hidden transition-control duration-fast ease-standard",
  "has-[[data-slot=list-supporting]]:py-md",
  "data-selected:surface-picked"
)
const listItemInteractiveClassName = "cursor-pointer pointer-fine:hover:overlay-hover active:overlay-pressed focus-visible:focus-ring in-data-[variant=grouped]:focus-visible:-outline-offset-(--outline-width-focus-ring) in-data-[variant=grouped]:focus-visible:rounded-[calc(var(--radius-container)-1px)] in-data-[slot=list-swipe-container]:focus-visible:-outline-offset-(--outline-width-focus-ring)"
export const listLeadingClassName = "flex shrink-0 items-center text-icon-secondary in-data-disabled:text-icon-disabled"
export const listMainClassName = "flex min-w-0 flex-1 flex-col"
export const listTitleClassName =
  "truncate text-sm font-medium text-text-primary in-data-disabled:text-text-disabled"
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

export type ListSwipeAction = {
  label: string
  icon?: React.ReactNode
  tone?: "default" | "danger"
  onPress: () => void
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
  onSelectedChange?: (selected: boolean) => void
  disabled?: boolean
  /** Shows the chevron at the end, for a row that opens something. */
  chevron?: boolean
  /** Swipe actions revealed by dragging toward the end. */
  leadingActions?: ListSwipeAction[]
  /** Swipe actions revealed by dragging toward the start. */
  trailingActions?: ListSwipeAction[]
}

// A covered action bleeds through the edges of its row. Each side stays unpainted until the row has slid off it, then
// stays painted through the slide back. Opacity, not visibility, so that the actions stay focusable.
const listSwipeActionsClassName =
  "absolute inset-y-0 flex items-stretch opacity-0 transition-[opacity] duration-0 delay-(--duration-fast) motion-reduce:delay-0"
const listSwipeStartActionsClassName =
  "start-0 ltr:in-data-[swipe-exposed=left]:opacity-100 ltr:in-data-[swipe-exposed=left]:delay-0 rtl:in-data-[swipe-exposed=right]:opacity-100 rtl:in-data-[swipe-exposed=right]:delay-0"
const listSwipeEndActionsClassName =
  "end-0 ltr:in-data-[swipe-exposed=right]:opacity-100 ltr:in-data-[swipe-exposed=right]:delay-0 rtl:in-data-[swipe-exposed=left]:opacity-100 rtl:in-data-[swipe-exposed=left]:delay-0"

const SWIPE_ACTION_WIDTH = 76

function SwipeActionRow({
  leadingActions,
  trailingActions,
  disabled,
  children,
}: {
  leadingActions?: ListSwipeAction[]
  trailingActions?: ListSwipeAction[]
  disabled: boolean
  children: React.ReactNode
}) {
  const lead = leadingActions ?? []
  const trail = trailingActions ?? []
  const leadRef = React.useRef<HTMLDivElement | null>(null)
  const trailRef = React.useRef<HTMLDivElement | null>(null)
  const [offset, setOffset] = React.useState(0)
  const offsetRef = React.useRef(0)
  const [dragging, setDragging] = React.useState(false)
  const suppressClickRef = React.useRef(false)
  const drag = React.useRef<{ id: number; startX: number; startY: number; origin: number; locked: "h" | "v" | null } | null>(null)

  const measureLead = () => (lead.length > 0 ? leadRef.current?.offsetWidth || lead.length * SWIPE_ACTION_WIDTH : 0)
  const measureTrail = () => (trail.length > 0 ? trailRef.current?.offsetWidth || trail.length * SWIPE_ACTION_WIDTH : 0)

  // The offset is where the row is on screen. Right to left the leading actions lie on the right.
  const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl"
  const range = (element: Element) =>
    isRtl(element) ? { min: -measureLead(), max: measureTrail() } : { min: -measureTrail(), max: measureLead() }

  const updateOffset = (next: number) => {
    offsetRef.current = next
    setOffset(next)
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // A touch swipe ends with no click, so a new press starts clean instead of losing its own.
    suppressClickRef.current = false
    if (disabled || event.button !== 0 || !event.isPrimary) return
    drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, origin: offsetRef.current, locked: null }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state || state.id !== event.pointerId) return
    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    const { min, max } = range(event.currentTarget)
    if (!state.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      const canMoveHorizontal =
        Math.abs(dx) > Math.abs(dy) &&
        ((dx > 0 && (max > 0 || state.origin < 0)) || (dx < 0 && (min < 0 || state.origin > 0)))
      if (canMoveHorizontal) {
        state.locked = "h"
        suppressClickRef.current = true
        event.currentTarget.setPointerCapture?.(event.pointerId)
        setDragging(true)
      } else {
        state.locked = "v"
        drag.current = null
        return
      }
    }
    updateOffset(Math.max(min, Math.min(max, state.origin + dx)))
  }

  const finish = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state || state.id !== event.pointerId) return
    drag.current = null
    if (state.locked !== "h") return
    setDragging(false)
    if (event.type === "pointercancel") {
      updateOffset(0)
      return
    }
    const { min, max } = range(event.currentTarget)
    const current = offsetRef.current
    if (current > max * 0.45 && max > 0) updateOffset(max)
    else if (current < min * 0.45 && min < 0) updateOffset(min)
    else updateOffset(0)
  }

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (offsetRef.current !== 0) {
      event.preventDefault()
      event.stopPropagation()
      updateOffset(0)
    }
  }

  const onActionBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) updateOffset(0)
  }

  return (
    <div
      data-slot="list-swipe-container"
      data-swipe-exposed={offset > 0 ? "left" : offset < 0 ? "right" : undefined}
      className="relative overflow-hidden rounded-[inherit]"
    >
      {lead.length > 0 && (
        <div
          ref={leadRef}
          data-slot="list-leading-actions"
          onFocus={(event) => updateOffset(isRtl(event.currentTarget) ? -measureLead() : measureLead())}
          onBlur={onActionBlur}
          className={cn(listSwipeActionsClassName, listSwipeStartActionsClassName)}
        >
          {lead.map((action) => (
            <button
              key={action.label}
              type="button"
              data-slot="list-swipe-action"
              data-tone={action.tone ?? "default"}
              onClick={() => {
                updateOffset(0)
                action.onPress()
              }}
              className={cn(
                "flex min-w-(--size-target-min) flex-col items-center justify-center gap-2xs px-md text-xs font-medium outline-hidden focus-visible:focus-ring in-data-[slot=list-swipe-container]:focus-visible:-outline-offset-(--outline-width-focus-ring)",
                action.tone === "danger" ? "bg-danger text-text-on-danger" : "bg-accent text-text-on-accent"
              )}
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
      {trail.length > 0 && (
        <div
          ref={trailRef}
          data-slot="list-trailing-actions"
          onFocus={(event) => updateOffset(isRtl(event.currentTarget) ? measureTrail() : -measureTrail())}
          onBlur={onActionBlur}
          className={cn(listSwipeActionsClassName, listSwipeEndActionsClassName)}
        >
          {trail.map((action) => (
            <button
              key={action.label}
              type="button"
              data-slot="list-swipe-action"
              data-tone={action.tone ?? "default"}
              onClick={() => {
                updateOffset(0)
                action.onPress()
              }}
              className={cn(
                "flex min-w-(--size-target-min) flex-col items-center justify-center gap-2xs px-md text-xs font-medium outline-hidden focus-visible:focus-ring in-data-[slot=list-swipe-container]:focus-visible:-outline-offset-(--outline-width-focus-ring)",
                action.tone === "danger" ? "bg-danger text-text-on-danger" : "bg-accent text-text-on-accent"
              )}
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
      <div
        data-slot="list-swipe-foreground"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onClickCapture={onClickCapture}
        style={offset !== 0 ? { transform: `translate3d(${offset}px, 0, 0)` } : undefined}
        className={cn(
          "relative rounded-[inherit] bg-background-surface touch-pan-y",
          !dragging && "transition-transform duration-fast ease-standard motion-reduce:transition-none"
        )}
      >
        {children}
      </div>
    </div>
  )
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
  leadingActions,
  trailingActions,
  className,
  ...props
}: ListItemProps) {
  const { selectionMode } = React.useContext(ListContext)
  const titleId = React.useId()
  const interactive = !disabled && (selectionMode || href !== undefined || onPress !== undefined)
  const hasSwipeActions = !selectionMode && ((leadingActions?.length ?? 0) > 0 || (trailingActions?.length ?? 0) > 0)
  const wrapSwipe = (row: React.ReactNode) =>
    hasSwipeActions ? (
      <SwipeActionRow leadingActions={leadingActions} trailingActions={trailingActions} disabled={disabled}>
        {row}
      </SwipeActionRow>
    ) : (
      row
    )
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
    return wrapSwipe(
      <a {...(props as React.ComponentPropsWithoutRef<"a">)} {...state} href={href} className={classes}>
        {content}
      </a>
    )
  }

  if (onPress !== undefined && href === undefined) {
    return wrapSwipe(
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

  return wrapSwipe(
    <div {...props} {...state} aria-disabled={disabled || undefined} className={classes}>
      {content}
    </div>
  )
}

export { List, ListItem }
