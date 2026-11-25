import * as React from "react"

export type ElementSize = { width: number; height: number }

/**
 * The size of an element's content box, kept up to date while it resizes. Undefined until the first measure, and on
 * servers or browsers without a resize observer.
 */
export function useElementSize<T extends Element>(ref: React.RefObject<T | null>): ElementSize | undefined {
  const [size, setSize] = React.useState<ElementSize>()
  React.useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const read = () => {
      const box = element.getBoundingClientRect()
      setSize((current) =>
        current && current.width === box.width && current.height === box.height ? current : { width: box.width, height: box.height }
      )
    }
    read()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(read)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return size
}

export type InViewportOptions = {
  /** The scrolling ancestor to test against. Default: the browser viewport. */
  root?: React.RefObject<Element | null>
  rootMargin?: string
  threshold?: number | number[]
  /** Stops watching after the element is seen once, for content that loads when it scrolls into view. */
  once?: boolean
}

/** Whether the element is inside the viewport (or `root`). False on servers and without an intersection observer. */
export function useInViewport<T extends Element>(ref: React.RefObject<T | null>, options: InViewportOptions = {}) {
  const { root, rootMargin, threshold, once = false } = options
  const [visible, setVisible] = React.useState(false)
  const key = Array.isArray(threshold) ? threshold.join(",") : threshold
  React.useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries.some((entry) => entry.isIntersecting)
        setVisible(seen)
        if (seen && once) observer.disconnect()
      },
      { root: root?.current ?? null, rootMargin, threshold: key === undefined ? undefined : String(key).split(",").map(Number) }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, root, rootMargin, key, once]) // threshold is read through key, so a new array with the same steps keeps the observer
  return visible
}

/**
 * The scroll offset that brings the span `start..end` into a viewport of `size` scrolled to `offset`, moving as little as
 * possible. Returns `offset` when the span is already in view.
 */
export function nearestScrollOffset(offset: number, size: number, start: number, end: number, padding = 0): number {
  if (start - padding < offset) return Math.max(start - padding, 0)
  if (end + padding > offset + size) return Math.min(end + padding - size, Math.max(start - padding, 0))
  return offset
}

/**
 * Scrolls `container` the least amount needed to show `element` (a highlighted option, a focused row). Leaves the page
 * itself alone, unlike the browser's own scroll into view.
 */
export function keepInView(container: Element | null | undefined, element: Element | null | undefined, padding = 0) {
  if (!container || !element) return
  const box = container.getBoundingClientRect()
  const item = element.getBoundingClientRect()
  const top = item.top - box.top + container.scrollTop
  const left = item.left - box.left + container.scrollLeft
  const nextTop = nearestScrollOffset(container.scrollTop, container.clientHeight, top, top + item.height, padding)
  const nextLeft = nearestScrollOffset(container.scrollLeft, container.clientWidth, left, left + item.width, padding)
  if (nextTop !== container.scrollTop) container.scrollTop = nextTop
  if (nextLeft !== container.scrollLeft) container.scrollLeft = nextLeft
}
