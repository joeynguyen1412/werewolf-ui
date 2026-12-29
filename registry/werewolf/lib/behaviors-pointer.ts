import * as React from "react"

import { readDirection } from "@/registry/werewolf/lib/behaviors-state"
import { stepValue, type BehaviorDirection } from "@/registry/werewolf/lib/behaviors"

export type PointerDelta = { x: number; y: number }

export type PointerDragHandlers = {
  onMove?: (delta: PointerDelta, event: PointerEvent) => void
  onEnd?: (delta: PointerDelta, event: PointerEvent, canceled: boolean) => void
}

/**
 * Follows one pointer from a pointerdown until it lifts or the browser cancels it. Captures the pointer on the element
 * that got the pointerdown, so the drag keeps going outside it. A second finger on the same element is ignored. Returns
 * a function that stops listening.
 */
export function startPointerDrag(
  event: { currentTarget: EventTarget; pointerId: number; clientX: number; clientY: number },
  { onMove, onEnd }: PointerDragHandlers
): () => void {
  const target = event.currentTarget as HTMLElement
  const startX = event.clientX
  const startY = event.clientY
  const { pointerId } = event
  try {
    target.setPointerCapture?.(pointerId)
  } catch {
    // Synthetic pointer events in tests may have no active pointer id to capture.
  }
  const delta = (pointer: PointerEvent) => ({ x: pointer.clientX - startX, y: pointer.clientY - startY })
  const move = (pointer: PointerEvent) => {
    if (pointer.pointerId === pointerId) onMove?.(delta(pointer), pointer)
  }
  const up = (pointer: PointerEvent) => finish(pointer, false)
  const cancel = (pointer: PointerEvent) => finish(pointer, true)
  const lost = (pointer: PointerEvent) => finish(pointer, true)
  const stop = () => {
    target.removeEventListener("pointermove", move)
    target.removeEventListener("pointerup", up)
    target.removeEventListener("pointercancel", cancel)
    target.removeEventListener("lostpointercapture", lost)
  }
  function finish(pointer: PointerEvent, canceled: boolean) {
    if (pointer.pointerId !== pointerId) return
    stop()
    try {
      target.releasePointerCapture?.(pointerId)
    } catch {
      // Already released when capture was lost or synthetic.
    }
    onEnd?.(delta(pointer), pointer, canceled)
  }
  target.addEventListener("pointermove", move)
  target.addEventListener("pointerup", up)
  target.addEventListener("pointercancel", cancel)
  target.addEventListener("lostpointercapture", lost)
  return stop
}

export type ReorderAxis = "x" | "y"

/**
 * The index a dragged item lands on. An item after it counts once the dragged item's middle reaches that item's middle;
 * an item before it counts until it does. `centers` are the items' middles along the axis, in list order.
 */
export function reorderTarget(centers: readonly number[], from: number, center: number): number {
  let to = 0
  centers.forEach((itemCenter, index) => {
    if ((index < from && itemCenter < center) || (index > from && itemCenter <= center)) to += 1
  })
  return to
}

export type ReorderDrag = { from: number; to: number; delta: number }

/** How far the item at `index` slides while another one is dragged: the dragged one follows the pointer, the ones between its old and new place move one slot. */
export function reorderOffset(drag: ReorderDrag | null, index: number, shift: number): number {
  if (!drag) return 0
  if (index === drag.from) return drag.delta
  if (drag.from < drag.to && index > drag.from && index <= drag.to) return -shift
  if (drag.to < drag.from && index >= drag.to && index < drag.from) return shift
  return 0
}

export type ReorderOptions = {
  /** Number of items, in list order. */
  count: number
  /** The rendered element of an item, measured when a drag starts. */
  getElement: (index: number) => Element | null | undefined
  axis?: ReorderAxis
  /** For a horizontal list: rtl lays index 0 on the right. */
  dir?: BehaviorDirection
  onStart?: (from: number) => void
  /** Runs when the pointer lifts (canceled false), or Escape or the browser cancels the drag (canceled true, `to` equals `from`). */
  onEnd?: (result: { from: number; to: number; canceled: boolean }) => void
}

/**
 * Pointer reordering for a list: measures the items when a drag starts, follows the pointer, reports the slot it would
 * drop into and how far each item slides, and hands the result back when the pointer lifts. The list owns the order, and
 * calls cancel when what was measured no longer holds. One pointer drags at a time.
 */
export function useReorder({ count, getElement, axis = "y", dir = "ltr", onStart, onEnd }: ReorderOptions) {
  const [drag, setDrag] = React.useState<ReorderDrag | null>(null)
  const shift = React.useRef(0)
  const callbacks = React.useRef({ onStart, onEnd })
  callbacks.current = { onStart, onEnd }
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])

  /** Ends the drag with no result: stops listening and puts every item back. */
  const cancel = () => {
    stop.current?.()
    stop.current = null
    shift.current = 0
    setDrag(null)
  }

  const onPointerDown = (
    from: number,
    event: { currentTarget: EventTarget; pointerId: number; clientX: number; clientY: number }
  ): boolean => {
    if (stop.current) return false
    const boxes: DOMRect[] = []
    for (let index = 0; index < count; index += 1) {
      const box = getElement(index)?.getBoundingClientRect()
      if (!box) return false
      boxes.push(box)
    }
    if (!boxes[from]) return false
    const flip = axis === "x" && dir === "rtl" ? -1 : 1
    const start = (box: DOMRect) => (axis === "y" ? box.top : flip === 1 ? box.left : -box.right)
    const size = (box: DOMRect) => (axis === "y" ? box.height : box.width)
    const centers = boxes.map((box) => start(box) + size(box) / 2)
    const gap = boxes.length > 1 ? Math.max(start(boxes[1]) - (start(boxes[0]) + size(boxes[0])), 0) : 0
    shift.current = size(boxes[from]) + gap
    const along = (delta: PointerDelta) => (axis === "y" ? delta.y : delta.x * flip)
    const targetFor = (delta: number) => reorderTarget(centers, from, centers[from] + delta)

    const end = (to: number, canceled: boolean) => {
      cancel()
      callbacks.current.onEnd?.({ from, to, canceled })
    }
    const release = startPointerDrag(event, {
      onMove: (delta) => {
        const moved = along(delta)
        setDrag({ from, to: targetFor(moved), delta: axis === "y" ? moved : moved * flip })
      },
      onEnd: (delta, _event, canceled) => end(canceled ? from : targetFor(along(delta)), canceled),
    })
    // On the window and before anything else: focus may be anywhere, and a dialog around the list must not close.
    const escape = (keyboard: KeyboardEvent) => {
      if (keyboard.key !== "Escape") return
      keyboard.preventDefault()
      keyboard.stopPropagation()
      end(from, true)
    }
    window.addEventListener("keydown", escape, true)
    stop.current = () => {
      release()
      window.removeEventListener("keydown", escape, true)
    }
    setDrag({ from, to: from, delta: 0 })
    callbacks.current.onStart?.(from)
    return true
  }

  return {
    drag,
    /** Pixels the item at `index` slides along the axis right now. */
    offsetFor: (index: number) => reorderOffset(drag, index, axis === "x" && dir === "rtl" ? -shift.current : shift.current),
    onPointerDown,
    cancel,
  }
}

export type ResizeOptions = {
  value: number
  min: number
  max: number
  /** Change for one arrow key press. */
  step: number
  /** Change for PageUp and PageDown. Without it those keys do nothing. */
  largeStep?: number
  /** horizontal: the handle moves left and right. vertical: up and down. */
  orientation?: "horizontal" | "vertical"
  /** Units of `value` per pixel the pointer moves, read when a drag starts. Return 0 or nothing to refuse the drag. */
  getUnitsPerPixel?: () => number | null | undefined
  onChange: (value: number) => void
  /** Runs after a key press and when a drag ends, once the value settled. */
  onCommit?: () => void
}

/**
 * A resize handle: arrow keys step the value, Home and End go to the limits, a pointer drag moves it by the distance
 * dragged. Horizontal handles follow the writing direction of the element they are on.
 */
export function useResize({
  value,
  min,
  max,
  step,
  largeStep,
  orientation = "horizontal",
  getUnitsPerPixel = () => 1,
  onChange,
  onCommit,
}: ResizeOptions) {
  const [dragging, setDragging] = React.useState(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  const horizontal = orientation === "horizontal"
  const clamp = (next: number) => Math.min(Math.max(next, min), max)

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented) return
    const target = stepValue(value, event.key, {
      min,
      max,
      step,
      largeStep,
      dir: horizontal ? readDirection(event.currentTarget) : "ltr",
      orientation,
    })
    if (target === null) return
    event.preventDefault()
    onChange(target)
    onCommit?.()
  }

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.button !== 0 || stop.current) return
    const perPixel = getUnitsPerPixel()
    if (!perPixel) return
    const sign = horizontal && readDirection(event.currentTarget) === "rtl" ? -1 : 1
    const start = value
    setDragging(true)
    stop.current = startPointerDrag(event, {
      onMove: (delta) => onChange(clamp(start + (horizontal ? delta.x : delta.y) * sign * perPixel)),
      onEnd: () => {
        stop.current = null
        setDragging(false)
        onCommit?.()
      },
    })
  }

  return { dragging, onKeyDown, onPointerDown }
}
