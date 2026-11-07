"use client"

import * as React from "react"
import { IconGripVertical } from "@/registry/werewolf/lib/icons"

import { cn } from "@/registry/werewolf/lib/utils"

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

type SortableListSize = "sm" | "md"

export type SortableListProps = Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "dir"> & {
  /** Names the list for screen readers: "Dashboard widgets". */
  label: string
  /** Item values in their order. Items not named here follow, in the order they are written. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  size?: SortableListSize
  disabled?: boolean
  labels?: SortableListLabels
}

export type SortableListItemProps = Omit<React.ComponentPropsWithoutRef<"li">, "value"> & {
  value: string
  /** The item's name in the handle and in what screen readers hear while it moves. */
  label: string
  disabled?: boolean
}

// Token bindings mirror components/sortable-list.spec.json. A column of surface rows with a grip handle at the start.
// The row being moved lifts: raised fill, ring and shadow. The others slide out of its way while a pointer drags it.
export const sortableListRootClassName = "flex min-w-0 flex-col font-sans"
export const sortableListListClassName = "isolate flex list-none flex-col gap-xs p-0"
export const sortableListItemClassName = [
  "relative flex items-center rounded-container border border-border bg-background-surface text-sm text-text-primary",
  "transition-control duration-fast ease-standard",
  // While a pointer drags, the other rows slide by the dragged row's height. Off at rest, so a drop that reorders the
  // rows never animates them back from where they slid.
  "motion-safe:in-data-sorting:transition-[translate,box-shadow,background-color] motion-safe:in-data-sorting:duration-medium",
  // z-sticky lifts the moving row over its neighbors inside the list's own stacking context (isolate).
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

const DEFAULT_LABELS: Required<SortableListLabels> = {
  handle: "Move {label}",
  instructions: "Press Space or Enter to pick up. Use the arrow keys to move, Space or Enter to drop, Escape to cancel.",
  pickedUp: "Picked up {label}. Position {position} of {total}.",
  moved: "{label} moved to position {position} of {total}.",
  dropped: "Dropped {label} at position {position} of {total}.",
  canceled: "Move canceled. {label} is back at position {position} of {total}.",
}

const fill = (template: string, words: Record<string, string | number>) =>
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

type Drag = { value: string; from: number; to: number; dy: number }
type Measure = { centers: number[]; shift: number }
type Grab = { value: string; origin: string[] }

type SortableListContextValue = {
  order: string[]
  size: SortableListSize
  disabled: boolean
  grabbed: string | null
  drag: Drag | null
  measure: React.RefObject<Measure | null>
  labels: Required<SortableListLabels>
  instructionsId: string
  register: (value: string, element: HTMLLIElement | null) => void
  onHandleKeyDown: (value: string, label: string, event: React.KeyboardEvent<HTMLButtonElement>) => void
  onHandleBlur: (value: string, label: string) => void
  onHandlePointerDown: (value: string, label: string, event: React.PointerEvent<HTMLButtonElement>) => void
}

const SortableListContext = React.createContext<SortableListContextValue | null>(null)

function useSortableList() {
  const context = React.useContext(SortableListContext)
  if (!context) throw new Error("SortableListItem must be used inside SortableList")
  return context
}

function SortableList({
  label,
  value,
  defaultValue,
  onValueChange,
  size = "md",
  disabled = false,
  labels,
  className,
  children,
  ...props
}: SortableListProps) {
  const instructionsId = React.useId()
  const items = React.Children.toArray(children).filter(
    (child): child is React.ReactElement<SortableListItemProps> =>
      React.isValidElement<SortableListItemProps>(child) && typeof child.props.value === "string"
  )
  const present = items.map((item) => item.props.value)
  const [inner, setInner] = React.useState<readonly string[]>(defaultValue ?? present)
  const order = resolveOrder(value ?? inner, present)
  const words = { ...DEFAULT_LABELS, ...labels }

  const [announcement, setAnnouncement] = React.useState("")
  const [grab, setGrab] = React.useState<Grab | null>(null)
  const [drag, setDrag] = React.useState<Drag | null>(null)
  const measure = React.useRef<Measure | null>(null)
  const elements = React.useRef(new Map<string, HTMLLIElement>())
  const focusAfterMove = React.useRef<string | null>(null)

  const commit = (next: string[]) => {
    if (value === undefined) setInner(next)
    onValueChange?.(next)
  }
  const position = (list: readonly string[], itemValue: string) => ({ position: list.indexOf(itemValue) + 1, total: list.length })

  // Moving a row in the DOM can take focus from its handle; give it back once the new order is on screen.
  React.useLayoutEffect(() => {
    const target = focusAfterMove.current
    if (!target) return
    focusAfterMove.current = null
    const handle = elements.current.get(target)?.querySelector<HTMLButtonElement>('[data-slot="sortable-list-handle"]')
    if (handle && document.activeElement !== handle) handle.focus()
  })

  const register = React.useCallback((itemValue: string, element: HTMLLIElement | null) => {
    if (element) elements.current.set(itemValue, element)
    else elements.current.delete(itemValue)
  }, [])

  const onHandleKeyDown = (itemValue: string, itemLabel: string, event: React.KeyboardEvent<HTMLButtonElement>) => {
    const index = order.indexOf(itemValue)
    if (!grab || grab.value !== itemValue) {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault()
        setGrab({ value: itemValue, origin: order })
        setAnnouncement(fill(words.pickedUp, { label: itemLabel, ...position(order, itemValue) }))
      }
      return
    }
    const to =
      event.key === "ArrowUp" || event.key === "ArrowLeft" ? index - 1
      : event.key === "ArrowDown" || event.key === "ArrowRight" ? index + 1
      : event.key === "Home" ? 0
      : event.key === "End" ? order.length - 1
      : null
    if (to !== null) {
      event.preventDefault()
      if (to < 0 || to >= order.length || to === index) return
      const next = moveValue(order, index, to)
      focusAfterMove.current = itemValue
      commit(next)
      setAnnouncement(fill(words.moved, { label: itemLabel, ...position(next, itemValue) }))
      return
    }
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault()
      setGrab(null)
      setAnnouncement(fill(words.dropped, { label: itemLabel, ...position(order, itemValue) }))
    } else if (event.key === "Escape") {
      event.preventDefault()
      setGrab(null)
      focusAfterMove.current = itemValue
      commit([...grab.origin])
      setAnnouncement(fill(words.canceled, { label: itemLabel, ...position(grab.origin, itemValue) }))
    } else if (event.key === "Tab") {
      setGrab(null)
    }
  }

  // Focus leaving a picked-up handle drops it where it is.
  const onHandleBlur = (itemValue: string, itemLabel: string) => {
    if (grab?.value !== itemValue || focusAfterMove.current) return
    setGrab(null)
    setAnnouncement(fill(words.dropped, { label: itemLabel, ...position(order, itemValue) }))
  }

  const onHandlePointerDown = (itemValue: string, itemLabel: string, event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || grab) return
    const rects = order.map((v) => elements.current.get(v)?.getBoundingClientRect())
    if (rects.some((rect) => !rect)) return
    const boxes = rects as DOMRect[]
    const from = order.indexOf(itemValue)
    const gap = boxes.length > 1 ? Math.max(boxes[1].top - boxes[0].bottom, 0) : 0
    measure.current = { centers: boxes.map((box) => box.top + box.height / 2), shift: boxes[from].height + gap }
    const startY = event.clientY
    const handle = event.currentTarget
    handle.setPointerCapture?.(event.pointerId)
    setDrag({ value: itemValue, from, to: from, dy: 0 })
    setAnnouncement(fill(words.pickedUp, { label: itemLabel, ...position(order, itemValue) }))

    const targetFor = (dy: number) => {
      const centers = measure.current!.centers
      const center = centers[from] + dy
      let to = 0
      // A row below counts once the dragged row's middle reaches its middle; a row above until it does.
      centers.forEach((c, i) => {
        if ((i < from && c < center) || (i > from && c <= center)) to += 1
      })
      return to
    }
    const onMove = (moveEvent: PointerEvent) => {
      const dy = moveEvent.clientY - startY
      setDrag({ value: itemValue, from, to: targetFor(dy), dy })
    }
    const finish = (endEvent: PointerEvent, cancel: boolean) => {
      handle.removeEventListener("pointermove", onMove)
      handle.removeEventListener("pointerup", onUp)
      handle.removeEventListener("pointercancel", onCancel)
      const to = cancel ? from : targetFor(endEvent.clientY - startY)
      setDrag(null)
      measure.current = null
      const next = to === from ? order : moveValue(order, from, to)
      if (to !== from) commit(next)
      setAnnouncement(fill(cancel ? words.canceled : words.dropped, { label: itemLabel, ...position(next, itemValue) }))
    }
    const onUp = (upEvent: PointerEvent) => finish(upEvent, false)
    const onCancel = (cancelEvent: PointerEvent) => finish(cancelEvent, true)
    handle.addEventListener("pointermove", onMove)
    handle.addEventListener("pointerup", onUp)
    handle.addEventListener("pointercancel", onCancel)
  }

  const context: SortableListContextValue = {
    order,
    size,
    disabled,
    grabbed: grab?.value ?? null,
    drag,
    measure,
    labels: words,
    instructionsId,
    register,
    onHandleKeyDown,
    onHandleBlur,
    onHandlePointerDown,
  }
  const byValue = new Map(items.map((item) => [item.props.value, item]))

  return (
    <SortableListContext.Provider value={context}>
      <div data-slot="sortable-list" data-size={size} className={cn(sortableListRootClassName, className)} {...props}>
        <ul aria-label={label} data-slot="sortable-list-list" data-sorting={drag ? true : undefined} className={sortableListListClassName}>
          {order.map((itemValue) => byValue.get(itemValue))}
        </ul>
        <span id={instructionsId} hidden>
          {words.instructions}
        </span>
        <span role="status" aria-live="assertive" aria-atomic="true" className="sr-only">
          {announcement}
        </span>
      </div>
    </SortableListContext.Provider>
  )
}

function SortableListItem({ value, label, disabled: itemDisabled, className, children, style, ...props }: SortableListItemProps) {
  const list = useSortableList()
  const disabled = list.disabled || itemDisabled === true
  const index = list.order.indexOf(value)
  const drag = list.drag
  const dragging = drag?.value === value || list.grabbed === value

  // While a pointer drags: the dragged row follows it, and each row between its old and new place slides one slot.
  let offset = 0
  if (drag && list.measure.current) {
    if (drag.value === value) offset = drag.dy
    else if (drag.from < drag.to && index > drag.from && index <= drag.to) offset = -list.measure.current.shift
    else if (drag.to < drag.from && index >= drag.to && index < drag.from) offset = list.measure.current.shift
  }

  return (
    <li
      ref={(element) => list.register(value, element)}
      data-slot="sortable-list-item"
      data-dragging={dragging || undefined}
      data-disabled={disabled || undefined}
      className={cn(sortableListItemClassName, sortableListItemSizeClassNames[list.size], className)}
      style={offset ? { ...style, translate: `0 ${offset}px` } : style}
      {...props}
    >
      <button
        type="button"
        data-slot="sortable-list-handle"
        data-dragging={dragging || undefined}
        disabled={disabled}
        aria-label={fill(list.labels.handle, { label })}
        aria-describedby={list.instructionsId}
        aria-pressed={list.grabbed === value}
        className={sortableListHandleClassName}
        onKeyDown={(event) => list.onHandleKeyDown(value, label, event)}
        onBlur={() => list.onHandleBlur(value, label)}
        onPointerDown={(event) => list.onHandlePointerDown(value, label, event)}
      >
        <IconGripVertical size={16} aria-hidden="true" />
      </button>
      <div data-slot="sortable-list-content" className={sortableListContentClassName}>
        {children ?? label}
      </div>
    </li>
  )
}

export { SortableList, SortableListItem }
