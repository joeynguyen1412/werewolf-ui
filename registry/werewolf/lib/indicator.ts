import * as React from "react"
import { flushSync } from "react-dom"

/** Where the marked item sits in its container, in layout pixels from the container's padding edge. */
export type IndicatorBox = { x: number; y: number; width: number; height: number }

/** Which way an indicator follows the marked item: x keeps its own height, y keeps its own width, both takes the box. */
export type IndicatorAxis = "x" | "y" | "both"

export type IndicatorBoxOptions = {
  /** Finds the one marked item inside the container, for example `[aria-current="page"]` or `[role=tab][data-state=active]`. */
  selected: string
  /**
   * Finds every item that can be marked. A change in the size of any of them (a web font arriving, a group opening above
   * the marked item) measures again. Default: `selected`.
   */
  items?: string
}

const sameBox = (a: IndicatorBox | null, b: IndicatorBox | null) =>
  a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height)

/**
 * Measures the marked item for one indicator that slides between siblings (Tabs, BottomNav, Sidebar, Navbar). The
 * container must be positioned (`relative`), since the indicator is placed absolutely inside it. Offsets are layout
 * pixels, so a press scale on an item never moves the indicator.
 *
 * `box` is null until the first measure, while nothing is marked, when the marked item is not drawn (inside a closed
 * group), on servers and wherever there is no layout. Until then the marked item keeps drawing its own mark, so the
 * selection never blinks. `slide` is true only when the mark moved to another item. The first box is already where the
 * item is, and when the same item only moves with the layout (a group opening above it, the window resizing, a web
 * font arriving) the indicator stays on it in every frame instead of chasing it.
 */
export function useIndicatorBox<T extends HTMLElement>(
  containerRef: React.RefObject<T | null>,
  { selected, items = selected }: IndicatorBoxOptions
): { box: IndicatorBox | null; slide: boolean } {
  const [state, setState] = React.useState<{ box: IndicatorBox | null; slide: boolean }>({ box: null, slide: false })
  React.useLayoutEffect(() => {
    let marked: HTMLElement | null = null
    const container = containerRef.current
    if (!container) return
    // From the observers the new box is applied at once (flushSync), so the indicator starts moving in the same frame
    // as the item's own color change instead of a render later.
    const measure = (now = false) => {
      const item = container.querySelector<HTMLElement>(selected)
      let next: IndicatorBox | null = null
      if (item && item.offsetWidth > 0) {
        let x = 0
        let y = 0
        for (let node: HTMLElement | null = item; node && node !== container; node = node.offsetParent as HTMLElement | null) {
          x += node.offsetLeft
          y += node.offsetTop
        }
        next = { x, y, width: item.offsetWidth, height: item.offsetHeight }
      }
      // A slide only when the mark lands on another item that was already measured from.
      const moved = next !== null && marked !== null && item !== marked
      if (next) marked = item
      // An unchanged box keeps its slide, so a measure in the middle of a slide never cuts it short.
      const update = () => setState((previous) => (sameBox(previous.box, next) ? previous : { box: next, slide: moved }))
      if (now) flushSync(update)
      else update()
    }
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure(true))
    const observeSizes = () => {
      if (!resize) return
      resize.disconnect()
      resize.observe(container)
      for (const item of container.querySelectorAll(items)) resize.observe(item)
    }
    const mutation = new MutationObserver((records) => {
      if (records.some((record) => record.type === "childList")) observeSizes()
      measure(true)
    })
    measure()
    observeSizes()
    // Any attribute: the mark shows as aria-current, aria-selected or data-state. Measuring again with nothing moved
    // changes nothing.
    mutation.observe(container, { subtree: true, childList: true, attributes: true })
    // A dir change above the container moves the items without resizing any of them.
    mutation.observe(container.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
    return () => {
      resize?.disconnect()
      mutation.disconnect()
    }
  }, [containerRef, selected, items])
  return state
}

/**
 * The inline style that puts an indicator on `box`. Pair it with `transition-none motion-safe:transition-[translate,...]`
 * on `duration-seat ease-seat`, and start the indicator at the container's physical top left (`left-0 top-0`, or a
 * fixed inset on the axis it does not follow).
 */
export function indicatorStyle(box: IndicatorBox, slide: boolean, axis: IndicatorAxis = "x"): React.CSSProperties {
  return {
    translate: `${axis === "y" ? 0 : box.x}px ${axis === "x" ? 0 : box.y}px`,
    width: axis === "y" ? undefined : box.width,
    height: axis === "x" ? undefined : box.height,
    transition: slide ? undefined : "none",
  }
}
