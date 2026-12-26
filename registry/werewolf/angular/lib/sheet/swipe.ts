import { DestroyRef, afterRenderEffect, inject, signal, untracked } from "@angular/core"

export type SheetSize = "sm" | "md" | "lg" | "full"

/** Runs effect with the sources' values whenever one changes, once the page shows them. */
function watch<T extends readonly unknown[]>(sources: () => T, effect: (values: T) => void) {
  afterRenderEffect(() => {
    const values = sources()
    untracked(() => effect(values))
  })
}

// The release rule from components/sheet.spec.json (swipeToDismiss), shared with the native runtimes: moving between
// detents or dismissing happens when the drag passes a quarter of the travel distance or 80px, or the release speed is
// at least 0.5 px/ms in the travel direction.
export const sheetSwipeDismiss = {
  fraction: 0.25,
  distance: 80,
  velocity: 0.5,
} as const

export const sheetDetentFractions: Record<SheetSize, number> = {
  sm: 1 / 3,
  md: 1 / 2,
  lg: 3 / 4,
  full: 1,
}

// A drag in the body must not take over a control that drags, edits, or opens an overlay on its own: a field, a
// slider, a button/link/overlay trigger, or anything marked with the data-sheet-swipe-ignore attribute.
export function ownsDrag(target: Element, content: Element) {
  for (let node: Element | null = target; node && node !== content; node = node.parentElement) {
    if (node instanceof HTMLElement && (node.isContentEditable || node.dataset["sheetSwipeIgnore"] !== undefined)) return true
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) return true
    if (node instanceof HTMLButtonElement || node instanceof HTMLAnchorElement) return true
    const role = node.getAttribute("role")
    if (role === "slider" || role === "combobox" || role === "button" || role === "listbox" || role === "option") return true
    if (node.hasAttribute("aria-haspopup")) return true
  }
  return false
}

/** The elements of the sheet a swipe reads and moves. */
export type SheetElements = Record<"content" | "body" | "overlay" | "close", () => HTMLElement | undefined>

type SheetDetent = "resting" | "expanded"

type Swipe = {
  pointerId: number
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
export function useSheetSwipe({ content, body, overlay, close }: SheetElements, isBottom: () => boolean, swipeToDismiss: () => boolean, size: () => SheetSize) {
  const isFull = () => size() === "full"
  const fraction = () => sheetDetentFractions[size()]
  const detent = signal<SheetDetent>(isFull() ? "expanded" : "resting")
  const canExpand = signal(false)
  let swipe: Swipe | null = null
  let stopTracking: (() => void) | undefined
  let didDrag = false
  let restingHeight = 0
  let expandedHeight = 0

  const measure = () => {
    const panel = content()
    const scroller = body()
    if (!isBottom() || isFull() || !panel || !scroller) {
      canExpand.set(false)
      if (isFull()) detent.set("expanded")
      return
    }
    const visibleHeight = window.visualViewport?.height ?? window.innerHeight
    const restingCap = Math.round(visibleHeight * fraction())
    const rectHeight = panel.getBoundingClientRect().height
    const overflow = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
    const naturalHeight = rectHeight + overflow
    const nextCanExpand = (naturalHeight > restingCap + 1 && overflow > 1) || (detent() === "expanded" && naturalHeight > restingCap + 1)
    if (detent() === "resting" && rectHeight > 0) restingHeight = rectHeight
    else if (restingCap > 0) restingHeight = restingCap
    expandedHeight = Math.max(restingHeight, Math.min(naturalHeight, visibleHeight))
    canExpand.set(nextCanExpand)
    if (!nextCanExpand && detent() === "expanded") detent.set("resting")
  }

  watch(
    () => [isBottom(), isFull()] as const,
    ([bottom, full]) => {
      if (!bottom) return
      if (full) {
        detent.set("expanded")
        canExpand.set(false)
        return
      }
      detent.set("resting")
    },
  )

  let stopObserving: (() => void) | undefined
  watch(
    () => [isBottom(), isFull(), content(), body(), detent()] as const,
    ([bottom, full, panel]) => {
      stopObserving?.()
      stopObserving = undefined
      if (!bottom || full || !panel) return
      measure()
      const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure())
      observer?.observe(panel)
      const scroller = body()
      if (scroller) observer?.observe(scroller)
      window.addEventListener("resize", measure)
      stopObserving = () => {
        observer?.disconnect()
        window.removeEventListener("resize", measure)
      }
    },
  )
  inject(DestroyRef).onDestroy(() => {
    stopObserving?.()
    stopTracking?.()
    stopTracking = undefined
    swipe = null
  })

  const setSwipe = (state: "dragging" | "settling" | null) => {
    for (const el of [content(), overlay()]) {
      if (!el) continue
      if (state) el.dataset["swipe"] = state
      else delete el.dataset["swipe"]
    }
  }

  const fadeOverlay = (opacity: string) => {
    const scrim = overlay()
    if (scrim) scrim.style.opacity = opacity
  }

  const clearInline = () => {
    const panel = content()
    if (panel) {
      panel.style.translate = ""
      panel.style.height = ""
      delete panel.dataset["resizing"]
    }
    fadeOverlay("")
  }

  const moveDismiss = (offset: number, height: number) => {
    const panel = content()
    if (panel) panel.style.translate = offset > 0 ? `0 ${offset}px` : ""
    fadeOverlay(offset > 0 ? String(Math.max(0, 1 - offset / Math.max(1, height))) : "")
  }

  const toggleDetent = () => {
    if (!canExpand() || isFull()) return
    detent.set(detent() === "expanded" ? "resting" : "expanded")
  }

  const endTracking = () => {
    swipe = null
    stopTracking?.()
    stopTracking = undefined
  }

  const cancelSwipe = () => {
    const s = swipe
    endTracking()
    const panel = content()
    if (!panel || panel.dataset["swipe"] === undefined) return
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

  const trackSwipe = (panel: HTMLElement, session: Swipe) => {
    stopTracking?.()
    // Capture-phase window listeners catch pointerup/pointercancel intercepted by a portaled overlay; waiting a
    // microtask lets panel's normal bubble handler commit the gesture first when it does run.
    const onWindowUp = (event: PointerEvent) => {
      if (event.pointerId !== session.pointerId) return
      queueMicrotask(() => {
        if (swipe === session) cancelSwipe()
      })
    }
    const onWindowCancel = (event: PointerEvent) => {
      if (event.pointerId === session.pointerId && swipe === session) cancelSwipe()
    }
    const onLostCapture = (event: PointerEvent) => {
      if (event.pointerId === session.pointerId && swipe === session) cancelSwipe()
    }
    const onBlur = () => {
      if (swipe === session) cancelSwipe()
    }
    window.addEventListener("pointerup", onWindowUp, true)
    window.addEventListener("pointercancel", onWindowCancel, true)
    window.addEventListener("blur", onBlur)
    panel.addEventListener("lostpointercapture", onLostCapture)
    stopTracking = () => {
      window.removeEventListener("pointerup", onWindowUp, true)
      window.removeEventListener("pointercancel", onWindowCancel, true)
      window.removeEventListener("blur", onBlur)
      panel.removeEventListener("lostpointercapture", onLostCapture)
    }
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.defaultPrevented) return
    const panel = content()
    const active = isBottom() && (swipeToDismiss() || canExpand())
    if (!active || !panel || event.button !== 0 || !event.isPrimary) return
    if (swipe) cancelSwipe()
    didDrag = false
    if (panel.dataset["swipe"] === "settling") setSwipe(null)
    const target = event.target as Element
    // The handle row and the header always start a drag; the body starts a swipe when it is scrolled to the top or
    // when dragging up from a resting expandable sheet.
    const onChrome = Boolean(target.closest('[data-slot="sheet-handle-row"], [data-slot="sheet-header"]'))
    const scroller = body() ?? panel
    const bodyAtTop = scroller.scrollTop <= 0 && panel.scrollTop <= 0
    if (!onChrome && ownsDrag(target, panel)) return
    if (!onChrome && !bodyAtTop && !(canExpand() && detent() === "resting")) return
    const rectHeight = panel.getBoundingClientRect().height
    const visibleHeight = window.visualViewport?.height ?? window.innerHeight
    const restingCap = Math.round(visibleHeight * fraction())
    const resting = detent() === "resting" ? rectHeight : restingHeight || restingCap
    const overflow = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
    const expanded = Math.max(resting, expandedHeight || Math.min(rectHeight + overflow, visibleHeight))
    swipe = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
      startDetent: detent(),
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
    const panel = content()
    if (!s || !panel || event.pointerId !== s.pointerId) return
    if (event.pointerType === "mouse" && event.buttons === 0) {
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
    const scroller = body() ?? panel
    const bodyAtTop = scroller.scrollTop <= 0 && panel.scrollTop <= 0
    // A first move up when the sheet cannot expand (or is already expanded) is a scroll, not a swipe.
    if (!panel.dataset["swipe"] && dy < 0 && (!canExpand() || s.startDetent === "expanded")) {
      endTracking()
      return
    }
    // A first move down when swipeToDismiss is off and we are already at rest does nothing.
    if (!panel.dataset["swipe"] && dy > 0 && !swipeToDismiss() && (!canExpand() || s.startDetent === "resting")) {
      endTracking()
      return
    }
    // From a scrolled-down body, ignore downward moves.
    if (!panel.dataset["swipe"] && dy > 0 && !target.closest('[data-slot="sheet-handle-row"], [data-slot="sheet-header"]') && !bodyAtTop) {
      endTracking()
      return
    }
    if (dy === 0 && panel.dataset["swipe"] === undefined) return
    if (panel.dataset["swipe"] === undefined) {
      try {
        panel.setPointerCapture?.(event.pointerId)
      } catch {
        // Synthetic pointer events may have no active pointer id to capture.
      }
      setSwipe("dragging")
    }
    const elapsed = event.timeStamp - s.lastTime
    if (elapsed > 0) s.velocity = (event.clientY - s.lastY) / elapsed
    s.lastY = event.clientY
    s.lastTime = event.timeStamp

    if (canExpand() && s.startDetent === "resting" && dy < 0) {
      // Expand up toward the expanded cap (CSS max-height clamps at viewport minus safe-top and spacing-lg).
      const span = Math.max(0, s.expandedHeight - s.restingHeight)
      const grown = Math.min(span, -dy)
      s.offset = 0
      s.heightDelta = grown
      panel.style.translate = ""
      panel.style.height = `${s.restingHeight + grown}px`
      panel.dataset["resizing"] = "true"
      fadeOverlay("")
      return
    }

    if (canExpand() && s.startDetent === "expanded" && dy > 0) {
      // Collapse from expanded down to resting, then continue into dismiss if swipeToDismiss is enabled.
      const span = Math.max(0, s.startHeight - s.restingHeight)
      const shrunk = Math.min(span, dy)
      const extra = swipeToDismiss() ? Math.max(0, dy - span) : 0
      s.heightDelta = -shrunk
      s.offset = extra
      panel.style.height = `${s.startHeight - shrunk}px`
      panel.dataset["resizing"] = "true"
      moveDismiss(extra, s.restingHeight)
      return
    }

    // Dismiss drag downward from resting (or single-detent sheet); dragging up stops at the resting place.
    panel.style.height = ""
    delete panel.dataset["resizing"]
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
    const panel = content()
    if (!panel || panel.dataset["swipe"] === undefined) return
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
      (s.offset >= s.restingHeight * sheetSwipeDismiss.fraction || s.offset >= sheetSwipeDismiss.distance || s.velocity >= sheetSwipeDismiss.velocity)

    if (closes) {
      // The exit animations start from where the finger left the panel and the scrim. A hidden close of the primitive
      // ends the swipe, so the open state changes once and focus goes back to the trigger, like Escape.
      setSwipe(null)
      close()?.click()
      return
    }

    if (isUp && canExpand() && s.startDetent === "resting" && s.heightDelta > 0) {
      const span = Math.max(1, s.expandedHeight - s.restingHeight)
      const expand =
        s.heightDelta >= span * sheetSwipeDismiss.fraction || s.heightDelta >= sheetSwipeDismiss.distance || s.velocity <= -sheetSwipeDismiss.velocity
      detent.set(expand ? "expanded" : "resting")
    } else if (isUp && canExpand() && s.startDetent === "expanded" && s.heightDelta < 0) {
      const span = Math.max(1, s.startHeight - s.restingHeight)
      const shrunk = -s.heightDelta
      const collapse = shrunk >= span * sheetSwipeDismiss.fraction || shrunk >= sheetSwipeDismiss.distance || s.velocity >= sheetSwipeDismiss.velocity
      detent.set(collapse ? "resting" : "expanded")
    }

    setSwipe("settling")
    clearInline()
    const done = () => {
      if (content()?.dataset["swipe"] === "settling") setSwipe(null)
    }
    // Without a transition (reduced motion) transitionend never fires; the next drag clears the state instead.
    panel.addEventListener("transitionend", done, { once: true })
  }

  const onBodyWheel = (event: WheelEvent) => {
    if (!isBottom() || !canExpand() || detent() !== "resting") return
    if (event.deltaY > 0) {
      event.preventDefault()
      detent.set("expanded")
    }
  }

  const onBodyFocus = () => {
    if (isBottom() && canExpand() && detent() === "resting") detent.set("expanded")
  }

  const onHandleClick = (event: MouseEvent) => {
    if (!canExpand()) return
    if (didDrag) {
      event.preventDefault()
      didDrag = false
      return
    }
    toggleDetent()
  }

  const onHandleKeyDown = (event: KeyboardEvent) => {
    if (!canExpand()) return
    if (event.key === "ArrowUp" || event.key === "ArrowRight" || event.key === "End") {
      event.preventDefault()
      detent.set("expanded")
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "Home") {
      event.preventDefault()
      detent.set("resting")
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      toggleDetent()
    }
  }

  return {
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

/**
 * Keeps a bottom sheet above the on-screen keyboard. Neither iOS Safari nor Android Chrome (by default) shrinks the
 * layout viewport for the keyboard, so a fixed sheet at bottom 0 ends up under it. The visual viewport does shrink:
 * the keyboard inset is the part of the layout viewport below it. The sheet gets that inset as its bottom and the
 * visible height as its cap, and a focused field inside it is scrolled into view. Pinch zoom also shrinks the visual
 * viewport, so a zoomed page is left alone.
 */
export function useKeyboardInset(enabled: () => boolean, panel: () => HTMLElement | undefined) {
  let stop: (() => void) | undefined
  watch(
    () => [enabled(), panel()] as const,
    ([on, content]) => {
      stop?.()
      stop = undefined
      const viewport = typeof window === "undefined" ? undefined : window.visualViewport
      if (!on || !viewport || !content) return

      const revealFocus = () => {
        const field = document.activeElement
        if (!(field instanceof HTMLElement) || field === content || !content.contains(field)) return
        const scroller = content.querySelector<HTMLElement>('[data-slot="sheet-body"]') ?? content
        const box = scroller.getBoundingClientRect()
        const target = field.getBoundingClientRect()
        const below = target.bottom - box.bottom
        const above = box.top - target.top
        const delta = below > 0 ? below : above > 0 ? -above : 0
        // Smooth or instant comes from the scroller's motion-safe:scroll-smooth, so reduced motion jumps.
        if (delta) scroller.scrollBy({ top: delta })
      }

      const update = () => {
        const zoomed = Math.abs(viewport.scale - 1) > 0.01
        const inset = zoomed ? 0 : Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
        if (inset > 0) {
          content.style.setProperty("--sheet-keyboard-inset", `${inset}px`)
          content.style.setProperty("--sheet-visible-height", `${Math.round(viewport.height)}px`)
          content.dataset["keyboard"] = "open"
          revealFocus()
        } else {
          content.style.removeProperty("--sheet-keyboard-inset")
          content.style.removeProperty("--sheet-visible-height")
          delete content.dataset["keyboard"]
        }
      }

      // The keyboard usually opens after the focus moves, so the next viewport resize reveals the field; when it is
      // already open, reveal it at once.
      const onFocusIn = () => {
        if (content.dataset["keyboard"] === "open") revealFocus()
      }

      update()
      viewport.addEventListener("resize", update)
      viewport.addEventListener("scroll", update)
      content.addEventListener("focusin", onFocusIn)
      stop = () => {
        viewport.removeEventListener("resize", update)
        viewport.removeEventListener("scroll", update)
        content.removeEventListener("focusin", onFocusIn)
        content.style.removeProperty("--sheet-keyboard-inset")
        content.style.removeProperty("--sheet-visible-height")
        delete content.dataset["keyboard"]
      }
    },
  )
  inject(DestroyRef).onDestroy(() => stop?.())
}
