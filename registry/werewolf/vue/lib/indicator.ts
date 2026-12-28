import { onBeforeUnmount, onMounted, shallowRef, watch, type CSSProperties, type Ref } from "vue"

/** Where the marked item sits in its container, in layout pixels from the container's padding edge. */
export type IndicatorBox = { x: number; y: number; width: number; height: number }

/** Which way an indicator follows the marked item: x keeps its own height, y keeps its own width, both takes the box. */
export type IndicatorAxis = "x" | "y" | "both"

export type IndicatorBoxOptions = {
  /** Finds the one marked item inside the container, for example `[aria-current="page"]` or `[role=tab][data-state=active]`. */
  selected: string
  /** Finds every item that can be marked; a change in the size of any of them measures again. Default: `selected`. */
  items?: string
}

const sameBox = (a: IndicatorBox | null, b: IndicatorBox | null) =>
  a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height)

/**
 * Measures the marked item for one indicator that slides between siblings (Tabs, ToggleGroup). The container must be
 * positioned (`relative`), since the indicator is placed absolutely inside it. Offsets are layout pixels, so a press
 * scale on an item never moves the indicator.
 *
 * `box` is null until the first measure, while nothing is marked, on the server and wherever there is no layout. A
 * null box leaves the mark to the marked item itself, so the selection never blinks. `slide` is true only when the mark
 * moved to another item; when the same item only moves with the layout, the indicator stays on it in every frame.
 */
export function useIndicatorBox(container: Ref<HTMLElement | undefined | null>, { selected, items = selected }: IndicatorBoxOptions) {
  const state = shallowRef<{ box: IndicatorBox | null; slide: boolean }>({ box: null, slide: false })
  let marked: HTMLElement | null = null
  let resize: ResizeObserver | null = null
  let mutation: MutationObserver | null = null

  function measure() {
    const root = container.value
    if (!root) return
    const item = root.querySelector<HTMLElement>(selected)
    let next: IndicatorBox | null = null
    if (item && item.offsetWidth > 0) {
      let x = 0
      let y = 0
      for (let node: HTMLElement | null = item; node && node !== root; node = node.offsetParent as HTMLElement | null) {
        x += node.offsetLeft
        y += node.offsetTop
      }
      next = { x, y, width: item.offsetWidth, height: item.offsetHeight }
    }
    // A slide only when the mark lands on another item that was already measured from.
    const moved = next !== null && marked !== null && item !== marked
    if (next) marked = item
    // An unchanged box keeps its slide, so a measure in the middle of a slide never cuts it short.
    if (!sameBox(state.value.box, next)) state.value = { box: next, slide: moved }
  }

  function observeSizes() {
    const root = container.value
    if (!resize || !root) return
    resize.disconnect()
    resize.observe(root)
    for (const item of root.querySelectorAll(items)) resize.observe(item)
  }

  function detach() {
    resize?.disconnect()
    mutation?.disconnect()
    resize = null
    mutation = null
  }

  onMounted(() => {
    watch(
      container,
      (root) => {
        detach()
        if (!root) return
        resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure())
        mutation =
          typeof MutationObserver === "undefined"
            ? null
            : new MutationObserver((records) => {
                if (records.some((record) => record.type === "childList")) observeSizes()
                measure()
              })
        measure()
        observeSizes()
        // Any attribute: the mark shows as aria-current, aria-selected or data-state. Measuring again with nothing moved
        // changes nothing.
        mutation?.observe(root, { subtree: true, childList: true, attributes: true })
        // A dir change above the container moves the items without resizing any of them.
        mutation?.observe(root.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ["dir"] })
      },
      { immediate: true, flush: "post" },
    )
  })
  onBeforeUnmount(detach)
  return state
}

/**
 * The inline style that puts an indicator on `box`. Pair it with `motion-safe:transition-[translate,...]` on
 * `duration-seat ease-seat`, and start the indicator at the container's physical top left.
 */
export function indicatorStyle(box: IndicatorBox, slide: boolean, axis: IndicatorAxis = "x"): CSSProperties {
  return {
    translate: `${axis === "y" ? 0 : box.x}px ${axis === "x" ? 0 : box.y}px`,
    width: axis === "y" ? undefined : `${box.width}px`,
    height: axis === "x" ? undefined : `${box.height}px`,
    transition: slide ? undefined : "none",
  }
}
