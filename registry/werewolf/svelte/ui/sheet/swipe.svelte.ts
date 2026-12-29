import { untrack } from "svelte"

import { ownsDrag, sheetDetentFractions, sheetSwipeDismiss, type SheetSize } from "."
import { followKeyboard, lockRootScroll } from "@/registry/werewolf/lib/sheet-keyboard"

/** A piece of state read and written through .value, so the swipe code reads the same as React's and Vue's. */
export type Box<T> = { value: T }

export function box<T>(initial: T): Box<T> {
  let current = $state.raw(initial)
  return {
    get value() {
      return current
    },
    set value(next) {
      current = next
    },
  }
}

/** Runs effect with the sources' values whenever one changes, after the DOM updates, as Vue's watch with immediate. */
function watch<T extends readonly unknown[]>(sources: () => T, effect: (values: T) => void) {
  $effect(() => {
    const values = sources()
    untrack(() => effect(values))
  })
}

type SheetDetent = "resting" | "expanded"

type Swipe = {
  pointerId: number
  startX: number
  startY: number
  lastY: number
  lastTime: number
  velocity: number
  startDetent: SheetDetent
  startHeight: number
  restingHeight: number
  expandedHeight: number
  moved: boolean
  offset: number
  heightDelta: number
}

/**
 * Two-detent drag and swipe-to-dismiss on a bottom sheet: at rest it hugs content up to its size cap, taller content
 * expands up to the viewport minus the top safe area and spacing-lg, and pulling down collapses then dismisses.
 */
export function useSheetSwipe(isBottom: () => boolean, swipeToDismiss: () => boolean, size: () => SheetSize) {
  const content = box<HTMLElement | null>(null)
  const body = box<HTMLElement | null>(null)
  const overlay = box<HTMLElement | null>(null)
  const close = box<HTMLElement | null>(null)
  const isFull = () => size() === "full"
  const fraction = () => sheetDetentFractions[size()]
  const detent = box<SheetDetent>(isFull() ? "expanded" : "resting")
  const canExpand = box(false)
  let swipe: Swipe | null = null
  let stopTracking: (() => void) | undefined
  let didDrag = false
  let restingHeight = 0
  let expandedHeight = 0

  const measure = () => {
    const panel = content.value
    const scroller = body.value
    if (!isBottom() || isFull() || !panel || !scroller) {
      canExpand.value = false
      if (isFull()) detent.value = "expanded"
      return
    }
    const visibleHeight = window.visualViewport?.height ?? window.innerHeight
    const restingCap = Math.round(visibleHeight * fraction())
    const rectHeight = panel.getBoundingClientRect().height
    const overflow = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
    const naturalHeight = rectHeight + overflow
    const nextCanExpand = (naturalHeight > restingCap + 1 && overflow > 1) || (detent.value === "expanded" && naturalHeight > restingCap + 1)
    if (detent.value === "resting" && rectHeight > 0) restingHeight = rectHeight
    else if (restingCap > 0) restingHeight = restingCap
    expandedHeight = Math.max(restingHeight, Math.min(naturalHeight, visibleHeight))
    canExpand.value = nextCanExpand
    if (!nextCanExpand && detent.value === "expanded") detent.value = "resting"
  }

  watch(
    () => [isBottom(), isFull()] as const,
    ([bottom, full]) => {
      if (!bottom) return
      if (full) {
        detent.value = "expanded"
        canExpand.value = false
        return
      }
      detent.value = "resting"
    },
  )

  let stopObserving: (() => void) | undefined
  watch(
    () => [isBottom(), isFull(), content.value, body.value, detent.value] as const,
    ([bottom, full, panel]) => {
      stopObserving?.()
      stopObserving = undefined
      if (!bottom || full || !panel) return
      measure()
      const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure())
      observer?.observe(panel)
      if (body.value) observer?.observe(body.value)
      window.addEventListener("resize", measure)
      stopObserving = () => {
        observer?.disconnect()
        window.removeEventListener("resize", measure)
      }
    },
  )
  $effect(() => () => {
    stopObserving?.()
    stopTracking?.()
    stopTracking = undefined
    swipe = null
  })

  const setSwipe = (state: "dragging" | "settling" | null) => {
    for (const el of [content.value, overlay.value]) {
      if (!el) continue
      if (state) el.dataset.swipe = state
      else delete el.dataset.swipe
    }
  }

  const clearInline = () => {
    const panel = content.value
    if (panel) {
      panel.style.translate = ""
      panel.style.height = ""
      delete panel.dataset.resizing
    }
    if (overlay.value) overlay.value.style.opacity = ""
  }

  const moveDismiss = (offset: number, height: number) => {
    if (content.value) content.value.style.translate = offset > 0 ? `0 ${offset}px` : ""
    if (overlay.value) overlay.value.style.opacity = offset > 0 ? String(Math.max(0, 1 - offset / Math.max(1, height))) : ""
  }

  const toggleDetent = () => {
    if (!canExpand.value || isFull()) return
    detent.value = detent.value === "expanded" ? "resting" : "expanded"
  }

  const endTracking = () => {
    swipe = null
    stopTracking?.()
    stopTracking = undefined
  }

  const cancelSwipe = () => {
    const s = swipe
    endTracking()
    const panel = content.value
    if (!panel || panel.dataset.swipe === undefined) return
    didDrag = false
    if (s) {
      try {
        panel.releasePointerCapture?.(s.pointerId)
      } catch {
        // Capture may already have been lost mid-gesture.
      }
    }
    setSwipe(null)
    clearInline()
  }

  const onChrome = (el: Element) => Boolean(el.closest('[data-slot="sheet-handle-row"], [data-slot="sheet-header"]'))

  const trackSwipe = (panel: HTMLElement, session: Swipe) => {
    stopTracking?.()
    // Capture-phase window listeners catch pointerup/pointercancel intercepted by a portaled overlay; bubble runs
    // after panel when propagation is open, and a 0ms timer catches stopPropagation without racing panel in real browsers.
    let upTimer: ReturnType<typeof setTimeout> | undefined
    const same = (fn: (event: PointerEvent) => void) => (event: PointerEvent) => {
      if (event.pointerId === session.pointerId && swipe === session) fn(event)
    }
    const onWindowMove = same((event) => {
      if (!panel.contains(event.target as Node)) onPointerMove(event)
    })
    const onWindowUpCapture = same(() => {
      clearTimeout(upTimer)
      upTimer = setTimeout(() => {
        if (swipe === session) cancelSwipe()
      }, 0)
    })
    const onWindowCancel = same(cancelSwipe)
    const onBlur = () => {
      if (swipe === session) cancelSwipe()
    }
    window.addEventListener("pointermove", onWindowMove)
    window.addEventListener("pointerup", onWindowUpCapture, true)
    window.addEventListener("pointerup", onWindowCancel)
    window.addEventListener("pointercancel", onWindowCancel, true)
    window.addEventListener("blur", onBlur)
    panel.addEventListener("lostpointercapture", onWindowCancel)
    stopTracking = () => {
      clearTimeout(upTimer)
      window.removeEventListener("pointermove", onWindowMove)
      window.removeEventListener("pointerup", onWindowUpCapture, true)
      window.removeEventListener("pointerup", onWindowCancel)
      window.removeEventListener("pointercancel", onWindowCancel, true)
      window.removeEventListener("blur", onBlur)
      panel.removeEventListener("lostpointercapture", onWindowCancel)
    }
  }

  watch(
    () => [isBottom(), swipeToDismiss(), canExpand.value] as const,
    ([bottom, dismiss, expand]) => {
      if (!bottom || (!dismiss && !expand)) cancelSwipe()
    },
  )

  const onPointerDown = (event: PointerEvent) => {
    if (event.defaultPrevented) return
    const panel = content.value
    const active = isBottom() && (swipeToDismiss() || canExpand.value)
    if (!active || !panel || event.button !== 0 || !event.isPrimary) return
    if (swipe) cancelSwipe()
    didDrag = false
    if (panel.dataset.swipe === "settling") setSwipe(null)
    const target = event.target as Element
    // The handle row and the header always start a drag; the body starts a swipe when it is scrolled to the top or
    // when dragging up from a resting expandable sheet.
    const fromChrome = onChrome(target)
    const scroller = body.value ?? panel
    const bodyAtTop = scroller.scrollTop <= 0 && panel.scrollTop <= 0
    if (!fromChrome && ownsDrag(target, panel)) return
    const selection = window.getSelection()
    if (!fromChrome && selection && !selection.isCollapsed && panel.contains(selection.anchorNode)) return
    if (!fromChrome && !bodyAtTop && !(canExpand.value && detent.value === "resting")) return
    const rectHeight = panel.getBoundingClientRect().height
    const visibleHeight = window.visualViewport?.height ?? window.innerHeight
    const restingCap = Math.round(visibleHeight * fraction())
    const resting = detent.value === "resting" ? rectHeight : restingHeight || restingCap
    const overflow = body.value ? Math.max(0, body.value.scrollHeight - body.value.clientHeight) : 0
    const expanded = Math.max(resting, expandedHeight || Math.min(rectHeight + overflow, visibleHeight))
    swipe = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
      startDetent: detent.value,
      startHeight: rectHeight,
      restingHeight: resting,
      expandedHeight: expanded,
      moved: false,
      offset: 0,
      heightDelta: 0,
    }
    trackSwipe(panel, swipe)
  }

  const onPointerMove = (event: PointerEvent) => {
    const s = swipe
    const panel = content.value
    if (!s || !panel || event.pointerId !== s.pointerId) return
    if (!isBottom() || (!swipeToDismiss() && !canExpand.value) || (event.pointerType === "mouse" && event.buttons === 0)) {
      cancelSwipe()
      return
    }
    if (event.defaultPrevented) return
    const dy = event.clientY - s.startY
    if (Math.abs(dy) >= 4) {
      s.moved = true
      didDrag = true
    }
    const target = event.target as Element
    const scroller = body.value ?? panel
    const bodyAtTop = scroller.scrollTop <= 0 && panel.scrollTop <= 0
    if (!panel.dataset.swipe) {
      // Horizontal selection, non-expandable upward scroll, locked downward drag, or downward move in a scrolled body stays native.
      if (
        Math.abs(event.clientX - s.startX) > Math.abs(dy) ||
        (dy < 0 && (!canExpand.value || s.startDetent === "expanded")) ||
        (dy > 0 && ((!swipeToDismiss() && (!canExpand.value || s.startDetent === "resting")) || (!onChrome(target) && !bodyAtTop)))
      ) {
        endTracking()
        return
      }
      if (dy === 0) return
      if (event.pointerType !== "touch") {
        try {
          panel.setPointerCapture?.(event.pointerId)
        } catch {
          // Synthetic pointer events may have no active pointer id to capture.
        }
      }
      setSwipe("dragging")
    }
    const elapsed = event.timeStamp - s.lastTime
    if (elapsed > 0) s.velocity = (event.clientY - s.lastY) / elapsed
    s.lastY = event.clientY
    s.lastTime = event.timeStamp

    if (canExpand.value && s.startDetent === "resting" && dy < 0) {
      // Expand up toward the expanded cap (CSS max-height clamps at viewport minus safe-top and spacing-lg).
      const span = Math.max(0, s.expandedHeight - s.restingHeight)
      const grown = Math.min(span, -dy)
      s.offset = 0
      s.heightDelta = grown
      panel.style.translate = ""
      panel.style.height = `${s.restingHeight + grown}px`
      panel.dataset.resizing = "true"
      if (overlay.value) overlay.value.style.opacity = ""
      return
    }

    if (canExpand.value && s.startDetent === "expanded" && dy > 0) {
      // Collapse from expanded down to resting, then continue into dismiss if swipeToDismiss is enabled.
      const span = Math.max(0, s.startHeight - s.restingHeight)
      const shrunk = Math.min(span, dy)
      const extra = swipeToDismiss() ? Math.max(0, dy - span) : 0
      s.heightDelta = -shrunk
      s.offset = extra
      panel.style.height = `${s.startHeight - shrunk}px`
      panel.dataset.resizing = "true"
      moveDismiss(extra, s.restingHeight)
      return
    }

    // Dismiss drag downward from resting (or single-detent sheet); dragging up stops at the resting place.
    panel.style.height = ""
    delete panel.dataset.resizing
    s.heightDelta = 0
    s.offset = swipeToDismiss() ? Math.max(0, dy) : 0
    moveDismiss(s.offset, s.startHeight)
  }

  const onPointerEnd = (event: PointerEvent) => {
    const s = swipe
    if (!s || event.pointerId !== s.pointerId) return
    if (event.defaultPrevented) {
      cancelSwipe()
      return
    }
    endTracking()
    const panel = content.value
    if (!panel || panel.dataset.swipe === undefined) return
    try {
      panel.releasePointerCapture?.(event.pointerId)
    } catch {
      // Capture may already have been lost mid-gesture.
    }

    const isUp = event.type === "pointerup"
    const closes =
      isUp &&
      swipeToDismiss() &&
      s.offset > 0 &&
      (s.offset >= s.restingHeight * sheetSwipeDismiss.fraction || s.offset >= sheetSwipeDismiss.distance || (s.startDetent === "resting" && s.velocity >= sheetSwipeDismiss.velocity))

    if (closes) {
      // The exit animations start from where the finger left the panel and the scrim. A hidden close of the primitive
      // ends the swipe, so the open state changes once and focus goes back to the trigger, like Escape.
      setSwipe(null)
      close.value?.click()
      return
    }

    if (isUp && canExpand.value && s.startDetent === "resting" && s.heightDelta > 0) {
      const span = Math.max(1, s.expandedHeight - s.restingHeight)
      const expand =
        s.heightDelta >= span * sheetSwipeDismiss.fraction || s.heightDelta >= sheetSwipeDismiss.distance || s.velocity <= -sheetSwipeDismiss.velocity
      detent.value = expand ? "expanded" : "resting"
    } else if (isUp && canExpand.value && s.startDetent === "expanded" && s.heightDelta < 0) {
      const span = Math.max(1, s.startHeight - s.restingHeight)
      const shrunk = -s.heightDelta
      const collapse = shrunk >= span * sheetSwipeDismiss.fraction || shrunk >= sheetSwipeDismiss.distance || s.velocity >= sheetSwipeDismiss.velocity
      detent.value = collapse ? "resting" : "expanded"
    }

    setSwipe("settling")
    clearInline()
    const done = () => {
      if (content.value?.dataset.swipe === "settling") setSwipe(null)
    }
    // Without a transition (reduced motion) transitionend never fires; the next drag clears the state instead.
    panel.addEventListener("transitionend", done, { once: true })
  }

  const onBodyWheel = (event: WheelEvent) => {
    if (!isBottom() || !canExpand.value || detent.value !== "resting") return
    if (event.deltaY > 0) {
      event.preventDefault()
      detent.value = "expanded"
    }
  }

  const onBodyFocus = () => {
    if (isBottom() && canExpand.value && detent.value === "resting") detent.value = "expanded"
  }

  const onHandleClick = (event: MouseEvent) => {
    if (!canExpand.value) return
    if (didDrag) {
      event.preventDefault()
      didDrag = false
      return
    }
    toggleDetent()
  }

  const onHandleKeyDown = (event: KeyboardEvent) => {
    if (!canExpand.value) return
    if (event.key === "ArrowUp" || event.key === "ArrowRight" || event.key === "End") {
      event.preventDefault()
      detent.value = "expanded"
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "Home") {
      event.preventDefault()
      detent.value = "resting"
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      toggleDetent()
    }
  }

  return {
    content,
    body,
    overlay,
    close,
    detent,
    canExpand,
    onPointerDown,
    onPointerMove,
    onPointerEnd,
    onBodyWheel,
    onBodyFocus,
    onHandleClick,
    onHandleKeyDown,
  }
}

/** Keeps a bottom sheet clear of the on-screen keyboard while its panel is on screen. */
export function useKeyboardInset(enabled: () => boolean, panel: Box<HTMLElement | null>) {
  let stop: (() => void) | undefined
  watch(
    () => [enabled(), panel.value] as const,
    ([on, content]) => {
      stop?.()
      stop = undefined
      if (on && content) stop = followKeyboard(content)
    },
  )
  $effect(() => () => stop?.())
}

export { lockRootScroll }
