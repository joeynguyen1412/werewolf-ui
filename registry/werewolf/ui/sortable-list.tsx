"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { IconGripVertical } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { useAgentControl } from "@/registry/werewolf/lib/agent-control"
import { moveIndex } from "@/registry/werewolf/lib/behaviors"
import { useReorder } from "@/registry/werewolf/lib/behaviors-pointer"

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

/** Puts one row back after the row it followed in origin, and leaves the others as they are now. */
function putBack(order: readonly string[], origin: readonly string[], value: string): string[] {
  const next = order.filter((entry) => entry !== value)
  const before = origin.slice(0, origin.indexOf(value)).reverse().find((entry) => next.includes(entry))
  // No such row: indexOf gives -1, and the row goes first.
  next.splice(next.indexOf(before!) + 1, 0, value)
  return next
}

// asked: whether a move was asked of the app since the pick up, which Escape then has to take back.
type Grab = { value: string; origin: string[]; asked: boolean }

type SortableListContextValue = {
  order: string[]
  size: SortableListSize
  disabled: boolean
  grabbed: string | null
  offsetFor: (index: number) => number
  dragFrom: number | null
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
  const [inner, setInner] = React.useState<readonly string[]>(defaultValue ?? [])
  const order = resolveOrder(value ?? inner, present)
  const words = { ...DEFAULT_LABELS, ...labels }

  const [announcement, setAnnouncement] = React.useState("")
  const [grab, setGrab] = React.useState<Grab | null>(null)
  // The pointer drag's row, and the order it was measured in.
  const pointerDrag = React.useRef({ value: "", label: "", order: "" })
  const elements = React.useRef(new Map<string, HTMLLIElement>())
  const focusAfterMove = React.useRef<string | null>(null)
  // Where the dropped row was on screen when the pointer lifted, so it can glide into its slot instead of jumping.
  const settle = React.useRef<{ value: string; top: number } | null>(null)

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
    if (!handle) return
    if (document.activeElement !== handle) handle.focus()
    // Only the person's own move gets here. Focus alone does not scroll to a handle that kept it while other rows moved.
    handle.scrollIntoView?.({ block: "nearest" })
  })

  // The dropped row eases from where the finger left it to its new slot. The other rows are already in place: their
  // slide offsets equal the reorder, so only the dragged row moves.
  React.useLayoutEffect(() => {
    const drop = settle.current
    if (!drop) return
    settle.current = null
    const element = elements.current.get(drop.value)
    if (!element) return
    const distance = drop.top - element.getBoundingClientRect().top
    if (Math.abs(distance) < 0.5) return
    // Start where the finger left the row, then let data-settling's translate transition carry it to its slot. Under
    // reduced motion the class adds no transition and the row is simply there.
    element.style.translate = `0 ${distance}px`
    element.getBoundingClientRect()
    element.dataset.settling = ""
    element.style.translate = ""
    const done = (event: Event) => {
      // Only the glide ends it: the lift's fill and shadow fade on their own timing.
      if (event.type === "transitionend" && (event as TransitionEvent).propertyName !== "translate") return
      delete element.dataset.settling
      element.removeEventListener("transitionend", done)
      element.removeEventListener("transitioncancel", done)
    }
    element.addEventListener("transitionend", done)
    element.addEventListener("transitioncancel", done)
  })

  const register = React.useCallback((itemValue: string, element: HTMLLIElement | null) => {
    if (element) elements.current.set(itemValue, element)
    else elements.current.delete(itemValue)
  }, [])

  const onHandleKeyDown = (itemValue: string, itemLabel: string, event: React.KeyboardEvent<HTMLButtonElement>) => {
    // One move at a time: keys wait while a pointer drags.
    if (reorder.drag) return
    const index = order.indexOf(itemValue)
    if (!grab || grab.value !== itemValue) {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault()
        setGrab({ value: itemValue, origin: order, asked: false })
        setAnnouncement(fill(words.pickedUp, { label: itemLabel, ...position(order, itemValue) }))
      }
      return
    }
    const to = moveIndex(index, order.length, event.key, { orientation: "both" })
    if (to !== null) {
      event.preventDefault()
      if (to < 0 || to >= order.length || to === index) return
      const next = moveValue(order, index, to)
      focusAfterMove.current = itemValue
      setGrab({ ...grab, asked: true })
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
      const next = grab.asked ? putBack(order, grab.origin, itemValue) : order
      if (grab.asked) {
        focusAfterMove.current = itemValue
        commit(next)
      }
      setAnnouncement(fill(words.canceled, { label: itemLabel, ...position(next, itemValue) }))
    }
  }

  // A dialog around the list hears Escape before the handle does. Marking the key as handled keeps it open, and the
  // handle and the app still hear it.
  React.useEffect(() => {
    if (!grab) return
    const keep = (event: KeyboardEvent) => {
      if (event.key === "Escape" && event.target === elements.current.get(grab.value)?.querySelector("button")) event.preventDefault()
    }
    window.addEventListener("keydown", keep, true)
    return () => window.removeEventListener("keydown", keep, true)
  }, [grab])

  // Focus leaving a picked-up handle drops it where it is.
  const onHandleBlur = (itemValue: string, itemLabel: string) => {
    if (grab?.value !== itemValue) return
    setGrab(null)
    setAnnouncement(fill(words.dropped, { label: itemLabel, ...position(order, itemValue) }))
  }

  const reorder = useReorder({
    count: order.length,
    getElement: (index) => elements.current.get(order[index]),
    onStart: (from) => {
      // A row still gliding from the last drop stops gliding, so it follows the pointer with no lag.
      for (const element of elements.current.values()) delete element.dataset.settling
      setAnnouncement(fill(words.pickedUp, { label: pointerDrag.current.label, ...position(order, order[from]) }))
    },
    onEnd: ({ from, to, canceled }) => {
      const itemValue = order[from]
      const dropped = elements.current.get(itemValue)
      if (dropped) settle.current = { value: itemValue, top: dropped.getBoundingClientRect().top }
      const next = to === from ? order : moveValue(order, from, to)
      if (to !== from) commit(next)
      setAnnouncement(fill(canceled ? words.canceled : words.dropped, { label: pointerDrag.current.label, ...position(next, itemValue) }))
    },
  })

  const onHandlePointerDown = (itemValue: string, itemLabel: string, event: React.PointerEvent<HTMLButtonElement>) => {
    // A disabled button still gets pointer events. A second finger must not rename the drag that is running.
    if (event.button !== 0 || event.currentTarget.disabled || grab || reorder.drag) return
    pointerDrag.current = { value: itemValue, label: itemLabel, order: order.join("\n") }
    reorder.onPointerDown(order.indexOf(itemValue), event)
  }

  const listRef = React.useRef<HTMLUListElement>(null)
  const byValue = new Map(items.map((item) => [item.props.value, item]))
  const labelOf = (itemValue: string) => byValue.get(itemValue)?.props.label ?? itemValue
  const isItemDisabled = (itemValue: string) => disabled || byValue.get(itemValue)?.props.disabled === true
  // A person moves only items whose handle is enabled, so disabled items can be passed but keep their order.
  const keepsDisabledOrder = (next: readonly string[]) => {
    const before = order.filter(isItemDisabled)
    const after = next.filter(isItemDisabled)
    return before.every((itemValue, index) => after[index] === itemValue)
  }
  // What a move was measured or started on can change under it: the app sets an order, adds or removes a row, or turns
  // one off. A pointer drag then ends with nothing asked, and a picked-up row that cannot move is put down.
  React.useLayoutEffect(() => {
    if (reorder.drag) {
      const { value: dragged, label: draggedLabel, order: measured } = pointerDrag.current
      if (order.join("\n") !== measured || isItemDisabled(dragged)) {
        reorder.cancel()
        if (order.includes(dragged)) setAnnouncement(fill(words.canceled, { label: draggedLabel, ...position(order, dragged) }))
      }
    }
    if (grab && (!order.includes(grab.value) || isItemDisabled(grab.value))) {
      setGrab(null)
      if (order.includes(grab.value)) setAnnouncement(fill(words.dropped, { label: labelOf(grab.value), ...position(order, grab.value) }))
    }
  })
  const step = (name: unknown, by: -1 | 1) => {
    const key = String(name)
    const itemValue = order.includes(key) ? key : order.find((entry) => labelOf(entry) === key)
    if (itemValue === undefined) throw new Error(`No item ${key}.`)
    if (isItemDisabled(itemValue)) throw new Error(`${key} is disabled.`)
    const from = order.indexOf(itemValue)
    const to = from + by
    if (to < 0 || to >= order.length) throw new Error(`${key} is already ${by < 0 ? "first" : "last"}.`)
    flushSync(() => commit(moveValue(order, from, to)))
  }
  useAgentControl({
    kind: "sortablelist",
    element: () => listRef.current,
    state: () => ({
      value: [...order],
      items: order.map((itemValue) => ({ value: itemValue, label: labelOf(itemValue), disabled: isItemDisabled(itemValue) })),
    }),
    actions: disabled
      ? {}
      : {
          moveUp: ({ value: name }) => step(name, -1),
          moveDown: ({ value: name }) => step(name, 1),
          setValue: ({ value: next }) => {
            if (!Array.isArray(next)) throw new Error("Give the order as a list of values.")
            const wanted = next.map(String)
            const complete = wanted.length === order.length && new Set(wanted).size === wanted.length && wanted.every((entry) => order.includes(entry))
            if (!complete) throw new Error(`Give each of the ${order.length} values once.`)
            if (!keepsDisabledOrder(wanted)) throw new Error("Disabled items keep their order.")
            flushSync(() => commit(wanted))
          },
        },
  })

  const context: SortableListContextValue = {
    order,
    size,
    disabled,
    grabbed: grab?.value ?? null,
    offsetFor: reorder.offsetFor,
    dragFrom: reorder.drag?.from ?? null,
    labels: words,
    instructionsId,
    register,
    onHandleKeyDown,
    onHandleBlur,
    onHandlePointerDown,
  }
  return (
    <SortableListContext.Provider value={context}>
      <div data-slot="sortable-list" data-size={size} className={cn(sortableListRootClassName, className)} {...props}>
        <ul ref={listRef} aria-label={label} data-slot="sortable-list-list" data-disabled={disabled || undefined} data-sorting={reorder.drag ? true : undefined} className={sortableListListClassName}>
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
  const dragging = list.dragFrom === index || list.grabbed === value
  const offset = list.offsetFor(index)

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
