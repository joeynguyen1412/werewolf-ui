import * as React from "react"

import { nearestScrollOffset } from "@/registry/werewolf/lib/behaviors-viewport"

export type VirtualItem = {
  index: number
  key: React.Key
  /** Offset of the item's leading edge from the start of the scrolling content. */
  start: number
  size: number
  end: number
}

export type VirtualLayout = { starts: number[]; sizes: number[]; total: number }

/** Where each item starts and how tall (or wide) it is, plus the full content size, from known and estimated sizes. */
export function virtualLayout(
  count: number,
  sizeOf: (index: number) => number,
  { gap = 0, paddingStart = 0, paddingEnd = 0 }: { gap?: number; paddingStart?: number; paddingEnd?: number } = {}
): VirtualLayout {
  const starts = new Array<number>(count)
  const sizes = new Array<number>(count)
  let cursor = paddingStart
  for (let index = 0; index < count; index += 1) {
    const size = Math.max(sizeOf(index), 0)
    starts[index] = cursor
    sizes[index] = size
    cursor += size + (index < count - 1 ? gap : 0)
  }
  return { starts, sizes, total: cursor + paddingEnd }
}

/**
 * The first and last index that overlap the window `offset..offset+viewport`, widened by `overscan` items on each side.
 * Null for an empty list.
 */
export function visibleRange(
  layout: VirtualLayout,
  offset: number,
  viewport: number,
  overscan = 0
): { start: number; end: number } | null {
  const count = layout.starts.length
  if (count === 0) return null
  let low = 0
  let high = count - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (layout.starts[middle] + layout.sizes[middle] <= offset) low = middle + 1
    else high = middle
  }
  let last = low
  while (last < count - 1 && layout.starts[last + 1] < offset + viewport) last += 1
  return { start: Math.max(low - overscan, 0), end: Math.min(last + overscan, count - 1) }
}

export type ScrollAlign = "auto" | "start" | "center" | "end"

/** The scroll offset that shows item `index` with the given alignment. `auto` moves only when the item is out of view. */
export function offsetForIndex(
  layout: VirtualLayout,
  index: number,
  { offset, viewport, align = "auto" }: { offset: number; viewport: number; align?: ScrollAlign }
): number {
  const clamped = Math.min(Math.max(index, 0), layout.starts.length - 1)
  if (clamped < 0) return 0
  const start = layout.starts[clamped]
  const end = start + layout.sizes[clamped]
  const max = Math.max(layout.total - viewport, 0)
  const target =
    align === "start"
      ? start
      : align === "end"
        ? end - viewport
        : align === "center"
          ? start + (end - start) / 2 - viewport / 2
          : nearestScrollOffset(offset, viewport, start, end)
  return Math.min(Math.max(target, 0), max)
}

export type VirtualListOptions = {
  count: number
  /** A first guess at an item's size along the scroll axis. Items rendered with `measureElement` replace it with their real size. */
  estimateSize: (index: number) => number
  /** The element that scrolls. */
  getScrollElement: () => HTMLElement | null
  /** Items rendered beyond each edge of the viewport, so a fast scroll shows no gap. Default 4. */
  overscan?: number
  horizontal?: boolean
  gap?: number
  paddingStart?: number
  paddingEnd?: number
  /** Keeps measured sizes with their item when the list is sorted or filtered. Default: the index. */
  getItemKey?: (index: number) => React.Key
  /** Viewport size to use before the first measure, on the server and in tests. */
  initialRect?: { width: number; height: number }
  initialOffset?: number
}

/**
 * Renders a long list by mounting only the items in and near the viewport. Returns those items with their offsets, the
 * full content size for the spacer, a ref callback that measures items of unknown size, and scroll helpers. Rows keep
 * their place when an item above the viewport changes size.
 */
export function useVirtualList({
  count,
  estimateSize,
  getScrollElement,
  overscan = 4,
  horizontal = false,
  gap = 0,
  paddingStart = 0,
  paddingEnd = 0,
  getItemKey = (index) => index,
  initialRect,
  initialOffset = 0,
}: VirtualListOptions) {
  const fallbackSize = horizontal ? (initialRect?.width ?? 0) : (initialRect?.height ?? 0)
  const [lastRead, setScroll] = React.useState({ offset: initialOffset, viewport: fallbackSize, shift: 0 })
  // `shift` is how far the items above the viewport have grown since the list mounted, in total.
  const [{ shift }, setSizes] = React.useState({ version: 0, shift: 0 })
  const appliedShift = React.useRef(0)
  const measured = React.useRef(new Map<React.Key, number>())
  const scrollElement = React.useRef<HTMLElement | null>(null)
  const itemObserver = React.useRef<ResizeObserver | null>(null)

  const sizeOf = (index: number) => measured.current.get(getItemKey(index)) ?? estimateSize(index)
  const layout = virtualLayout(count, sizeOf, { gap, paddingStart, paddingEnd })
  // The offset this layout will be shown at. Without the shift the window would be cut at the old offset, mount items
  // further up, measure those, and walk up the list one commit at a time until React stops it.
  const scroll = { offset: lastRead.offset + shift - lastRead.shift, viewport: lastRead.viewport }
  const latest = React.useRef({ layout, getItemKey, horizontal, fallbackSize, scroll })
  latest.current = { layout, getItemKey, horizontal, fallbackSize, scroll }

  const read = React.useCallback(() => {
    const element = scrollElement.current
    if (!element) return
    const { horizontal: across, fallbackSize: fallback } = latest.current
    const offset = across ? element.scrollLeft : element.scrollTop
    const viewport = (across ? element.clientWidth : element.clientHeight) || fallback
    const applied = appliedShift.current
    setScroll((current) =>
      current.offset === offset && current.viewport === viewport && current.shift === applied ? current : { offset, viewport, shift: applied }
    )
  }, [])

  const [element, setElement] = React.useState<HTMLElement | null>(null)
  React.useLayoutEffect(() => {
    const next = getScrollElement()
    if (next !== element) setElement(next)
  })

  React.useLayoutEffect(() => {
    scrollElement.current = element
    if (!element) return
    read()
    element.addEventListener("scroll", read, { passive: true })
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read)
    observer?.observe(element)
    return () => {
      element.removeEventListener("scroll", read)
      observer?.disconnect()
      if (scrollElement.current === element) scrollElement.current = null
    }
  }, [element, read])

  // Moves the scroll with the items above it, once the list has its new full size, so the visible items stay put.
  React.useLayoutEffect(() => {
    const container = scrollElement.current
    const delta = shift - appliedShift.current
    if (!container || delta === 0) return
    appliedShift.current = shift
    if (latest.current.horizontal) container.scrollLeft += delta
    else container.scrollTop += delta
    read()
  }, [shift, read])

  React.useEffect(() => () => itemObserver.current?.disconnect(), [])

  const measure = React.useCallback((element: Element) => {
    const index = Number(element.getAttribute("data-index"))
    if (!Number.isInteger(index) || index < 0) return
    const { layout: current, getItemKey: keyOf, horizontal: across, scroll: shown } = latest.current
    if (index >= current.starts.length) return
    const box = element.getBoundingClientRect()
    const size = across ? box.width : box.height
    const key = keyOf(index)
    const previous = measured.current.get(key) ?? current.sizes[index]
    if (size === previous && measured.current.has(key)) return
    measured.current.set(key, size)
    const above = current.starts[index] < shown.offset
    setSizes((sizes) => ({ version: sizes.version + 1, shift: sizes.shift + (above ? size - previous : 0) }))
  }, [])

  const measureElement = React.useCallback(
    (element: Element | null) => {
      if (!element) return
      measure(element)
      if (typeof ResizeObserver === "undefined") return
      itemObserver.current ??= new ResizeObserver((entries, observer) =>
        entries.forEach(({ target }) => {
          // An item that leaves the window reports a size of 0 as it goes. That is not its size: let it go.
          if (target.isConnected) measure(target)
          else observer.unobserve(target)
        })
      )
      itemObserver.current.observe(element)
    },
    [measure]
  )

  const scrollToOffset = React.useCallback((offset: number, options: { behavior?: ScrollBehavior } = {}) => {
    const element = scrollElement.current
    if (!element) return
    const across = latest.current.horizontal
    if (typeof element.scrollTo === "function") element.scrollTo({ [across ? "left" : "top"]: offset, behavior: options.behavior })
    else if (across) element.scrollLeft = offset
    else element.scrollTop = offset
  }, [])

  const scrollToIndex = React.useCallback(
    (index: number, options: { align?: ScrollAlign; behavior?: ScrollBehavior } = {}) => {
      const target = () =>
        offsetForIndex(latest.current.layout, index, {
          offset: latest.current.scroll.offset,
          viewport: latest.current.scroll.viewport,
          align: options.align,
        })
      scrollToOffset(target(), options)
      // Items measured once they render can move the target; a second pass after the next frame lands on it.
      if (typeof requestAnimationFrame === "function" && options.behavior !== "smooth")
        requestAnimationFrame(() => scrollToOffset(target()))
    },
    [scrollToOffset]
  )

  const range = visibleRange(layout, scroll.offset, scroll.viewport, overscan)
  const virtualItems: VirtualItem[] = []
  if (range)
    for (let index = range.start; index <= range.end; index += 1)
      virtualItems.push({
        index,
        key: getItemKey(index),
        start: layout.starts[index],
        size: layout.sizes[index],
        end: layout.starts[index] + layout.sizes[index],
      })

  // Any item's place, also outside the window: a list keeps its active row mounted (aria-activedescendant) with it.
  const itemAt = (index: number): VirtualItem | undefined =>
    index >= 0 && index < count
      ? { index, key: getItemKey(index), start: layout.starts[index], size: layout.sizes[index], end: layout.starts[index] + layout.sizes[index] }
      : undefined

  return {
    virtualItems,
    itemAt,
    totalSize: layout.total,
    range,
    scrollOffset: scroll.offset,
    viewportSize: scroll.viewport,
    measureElement,
    scrollToIndex,
    scrollToOffset,
  }
}
