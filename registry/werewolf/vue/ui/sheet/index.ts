import { onBeforeUnmount, shallowRef, watch, type HTMLAttributes, type InjectionKey, type Ref } from "vue"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogFooterClassName, dialogOverlayClassName } from "@/registry/werewolf/vue/ui/dialog"

export { default as Sheet } from "./Sheet.vue"
export { default as SheetTrigger } from "./SheetTrigger.vue"
export { default as SheetClose } from "./SheetClose.vue"
export { default as SheetContent } from "./SheetContent.vue"
export { default as SheetHeader } from "./SheetHeader.vue"
export { default as SheetFooter } from "./SheetFooter.vue"
export { default as SheetTitle } from "./SheetTitle.vue"
export { default as SheetDescription } from "./SheetDescription.vue"

// Token bindings mirror components/sheet.spec.json. A dialog that slides in from an edge of the screen and fills it
// along that edge: Dialog's scrim, raised surface, shadow-high and close button, with the border and the page corners
// only on the side that faces the content.
export const sheetContentCva = cva(
  [
    "fixed z-overlay flex flex-col gap-lg",
    "border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xl font-sans text-text-primary shadow-high",
    "outline-hidden focus-visible:focus-ring",
    // Slides in from its edge on open, only when the user allows motion; otherwise it fades in. On close it slides back
    // out to the same edge (duration-medium, ease-exit), or fades out. A bottom sheet moves on the spring instead: below.
    "transition-[translate,opacity] duration-slow ease-enter starting:opacity-0",
    // Swipe to dismiss (side bottom): the panel follows the finger with no transition, then settles back on the spring
    // (duration-spring, ease-spring). Under reduced motion it jumps back without moving.
    "data-[swipe=dragging]:transition-none data-[swipe=settling]:duration-spring data-[swipe=settling]:ease-spring motion-reduce:data-[swipe=settling]:transition-none",
  ],
  {
    variants: {
      // Each side adds the safe area insets of the screen edges it touches to its spacing-xl padding.
      side: {
        top: "inset-x-0 top-0 overflow-y-auto border-b pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-top",
        right: "inset-y-0 right-0 w-full overflow-y-auto border-s pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:translate-x-full data-[state=closed]:animate-exit-slide-right",
        // Like the iOS system sheet, a bottom sheet presents and dismisses on a critically damped spring (duration-spring,
        // ease-spring) and never fades while it moves. Under reduced motion it fades in and out like the other sides.
        // While the on-screen keyboard is open (data-keyboard, useKeyboardInset) it sits on top of the keyboard, no
        // taller than the visible viewport, and drops the home indicator inset that the keyboard covers.
        bottom: [
          "inset-x-0 bottom-[var(--sheet-keyboard-inset,0)] overflow-hidden border-t pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]",
          "motion-safe:starting:translate-y-full motion-safe:transition-[translate] motion-safe:duration-spring motion-safe:ease-spring data-[state=closed]:animate-exit-spring-bottom",
          "data-[keyboard=open]:max-h-[var(--sheet-visible-height)] data-[keyboard=open]:pb-xl motion-safe:scroll-smooth",
        ],
        left: "inset-y-0 left-0 w-full overflow-y-auto border-e pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:-translate-x-full data-[state=closed]:animate-exit-slide-left",
      },
      // Width for left and right, height for top and bottom. full covers the screen along that side.
      size: {
        sm: "",
        md: "",
        lg: "",
        full: "",
      },
    },
    compoundVariants: [
      { side: ["left", "right"], size: "sm", className: "max-w-panel-sm" },
      { side: ["left", "right"], size: "md", className: "max-w-panel-lg" },
      { side: ["left", "right"], size: "lg", className: "max-w-2xl" },
      { side: ["top", "bottom"], size: "sm", className: "max-h-1/3" },
      { side: ["top", "bottom"], size: "md", className: "max-h-1/2" },
      { side: ["top", "bottom"], size: "lg", className: "max-h-3/4" },
      { side: ["top", "bottom"], size: "full", className: "h-dvh" },
      { side: "bottom", size: "full", className: "data-[keyboard=open]:h-[var(--sheet-visible-height)]" },
      // Deep shell corners on the two corners that face the content. A full sheet covers the screen, so it has none.
      { side: "top", size: ["sm", "md", "lg"], className: "rounded-b-shell" },
      { side: "right", size: ["sm", "md", "lg"], className: "rounded-s-shell" },
      { side: "bottom", size: ["sm", "md", "lg"], className: "rounded-t-shell" },
      { side: "left", size: ["sm", "md", "lg"], className: "rounded-e-shell" },
    ],
    defaultVariants: {
      side: "right",
      size: "md",
    },
  }
)

export const sheetContentVariants = (...args: Parameters<typeof sheetContentCva>) => cn(sheetContentCva(...args))

export const sheetContentClassName = sheetContentVariants()

// The footer sits at the end of the panel, however short the content is.
export const sheetFooterClassName = cn(dialogFooterClassName, "mt-auto")

// The scrim follows the swipe: no transition while the finger moves, so its opacity tracks the offset. Behind a bottom
// sheet it is the lighter dim of the iOS system sheet (color-overlay-scrim-sheet) and fades on the sheet's spring.
export const sheetOverlayClassName = cn(
  dialogOverlayClassName,
  "data-[swipe=dragging]:transition-none",
  "data-[side=bottom]:bg-overlay-scrim-sheet data-[side=bottom]:motion-safe:duration-spring data-[side=bottom]:motion-safe:ease-spring data-[side=bottom]:data-[state=closed]:animate-exit-spring-fade"
)

// The drag handle of a bottom sheet, like the grabber of the iOS system sheet: a centered row, and in it a small
// rounded bar. It is only a drag affordance, never a button: like the iOS grabber, a tap does not close the sheet. The
// row is where a drag can always start, and the bar's hit area keeps it easy to grab.
export const sheetHandleRowClassName = "flex touch-none select-none justify-center self-stretch"

export const sheetHandleClassName = [
  "relative w-element-xl h-(--spacing-xs) shrink-0 cursor-grab rounded-full bg-(--color-border-strong)",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

// The release rule from components/sheet.spec.json (swipeToDismiss), shared with the native runtimes: the sheet
// closes when the drag passes a quarter of its height or 80px, or the release speed is at least 0.5 px/ms downward.
export const sheetSwipeDismiss = {
  fraction: 0.25,
  distance: 80,
  velocity: 0.5,
} as const

// A drag in the body must not take over a control that drags or edits on its own: a field, a slider, or anything
// marked with the data-sheet-swipe-ignore attribute.
export function ownsDrag(target: Element, content: Element) {
  for (let node: Element | null = target; node && node !== content; node = node.parentElement) {
    if (node instanceof HTMLElement && (node.isContentEditable || node.dataset.sheetSwipeIgnore !== undefined)) return true
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) return true
    if (node.getAttribute("role") === "slider") return true
  }
  return false
}

// A SheetDescription inside the panel says it is there, so the panel points at it with aria-describedby only then.
export const sheetDescriptionKey: InjectionKey<() => () => void> = Symbol("sheet-description")

export type SheetSide = "top" | "right" | "bottom" | "left"
export type SheetSize = "sm" | "md" | "lg" | "full"

export interface SheetContentProps {
  side?: SheetSide
  size?: SheetSize
  /** The corner close button. Hide it only when the footer has a Cancel or Close. */
  showCloseButton?: boolean
  /** side bottom only: drag the sheet down to close it, with a drag handle at the top, like the iOS system sheet. */
  swipeToDismiss?: boolean
  /** Name of the corner close button. Default "Close". */
  closeLabel?: string
  class?: HTMLAttributes["class"]
}

export interface SheetPartProps {
  class?: HTMLAttributes["class"]
}

type Swipe = { pointerId: number; startY: number; lastY: number; lastTime: number; velocity: number; height: number; offset: number }

/** Swipe to dismiss on a bottom sheet: the panel follows the finger down, then closes or settles back. */
export function useSheetSwipe(enabled: () => boolean) {
  const content = shallowRef<HTMLElement | null>(null)
  const body = shallowRef<HTMLElement | null>(null)
  const overlay = shallowRef<HTMLElement | null>(null)
  const close = shallowRef<HTMLElement | null>(null)
  let swipe: Swipe | null = null

  const setSwipe = (state: "dragging" | "settling" | null) => {
    for (const el of [content.value, overlay.value]) {
      if (!el) continue
      if (state) el.dataset.swipe = state
      else delete el.dataset.swipe
    }
  }

  const move = (offset: number, height: number) => {
    if (content.value) content.value.style.translate = offset > 0 ? `0 ${offset}px` : ""
    if (overlay.value) overlay.value.style.opacity = offset > 0 ? String(Math.max(0, 1 - offset / height)) : ""
  }

  const onPointerDown = (event: PointerEvent) => {
    const panel = content.value
    if (!enabled() || !panel || event.button !== 0 || !event.isPrimary) return
    if (panel.dataset.swipe === "settling") setSwipe(null)
    const target = event.target as Element
    // The handle row and the header always start a drag; the body only when it is scrolled to the top.
    const onChrome = Boolean(target.closest('[data-slot="sheet-handle-row"], [data-slot="sheet-header"]'))
    const scroller = body.value ?? panel
    if (!onChrome && (scroller.scrollTop > 0 || panel.scrollTop > 0 || ownsDrag(target, panel))) return
    swipe = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
      height: panel.getBoundingClientRect().height,
      offset: 0,
    }
  }

  const onPointerMove = (event: PointerEvent) => {
    const s = swipe
    const panel = content.value
    if (!s || !panel || event.pointerId !== s.pointerId) return
    const dy = event.clientY - s.startY
    // A first move up in the body is a scroll, not a swipe.
    if (s.offset === 0 && dy < 0 && panel.dataset.swipe === undefined) {
      swipe = null
      return
    }
    if (panel.dataset.swipe === undefined) {
      panel.setPointerCapture?.(event.pointerId)
      setSwipe("dragging")
    }
    const elapsed = event.timeStamp - s.lastTime
    if (elapsed > 0) s.velocity = (event.clientY - s.lastY) / elapsed
    s.lastY = event.clientY
    s.lastTime = event.timeStamp
    // Dragging up never grows the sheet: the offset stops at its resting place.
    s.offset = Math.max(0, dy)
    move(s.offset, s.height)
  }

  const onPointerEnd = (event: PointerEvent) => {
    const s = swipe
    if (!s || event.pointerId !== s.pointerId) return
    swipe = null
    const panel = content.value
    if (!panel || panel.dataset.swipe === undefined) return
    panel.releasePointerCapture?.(event.pointerId)
    const closes =
      event.type === "pointerup" &&
      (s.offset >= s.height * sheetSwipeDismiss.fraction || s.offset >= sheetSwipeDismiss.distance || s.velocity >= sheetSwipeDismiss.velocity)
    if (closes) {
      // The exit animations start from where the finger left the panel and the scrim. A hidden close of the primitive
      // ends the swipe, so the open state changes once and focus goes back to the trigger, like Escape.
      setSwipe(null)
      close.value?.click()
      return
    }
    setSwipe("settling")
    move(0, s.height)
    const done = () => {
      if (content.value?.dataset.swipe === "settling") setSwipe(null)
    }
    // Without a transition (reduced motion) transitionend never fires; the next drag clears the state instead.
    panel.addEventListener("transitionend", done, { once: true })
  }

  return { content, body, overlay, close, onPointerDown, onPointerMove, onPointerEnd }
}

/**
 * Keeps a bottom sheet above the on-screen keyboard. Neither iOS Safari nor Android Chrome (by default) shrinks the
 * layout viewport for the keyboard, so a fixed sheet at bottom 0 ends up under it. The visual viewport does shrink:
 * the keyboard inset is the part of the layout viewport below it. The sheet gets that inset as its bottom and the
 * visible height as its cap, and a focused field inside it is scrolled into view. Pinch zoom also shrinks the visual
 * viewport, so a zoomed page is left alone.
 */
export function useKeyboardInset(enabled: () => boolean, panel: Ref<HTMLElement | null>) {
  let stop: (() => void) | undefined
  watch(
    [enabled, panel],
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
          content.dataset.keyboard = "open"
          revealFocus()
        } else {
          content.style.removeProperty("--sheet-keyboard-inset")
          content.style.removeProperty("--sheet-visible-height")
          delete content.dataset.keyboard
        }
      }

      // The keyboard usually opens after the focus moves, so the next viewport resize reveals the field; when it is
      // already open, reveal it at once.
      const onFocusIn = () => {
        if (content.dataset.keyboard === "open") revealFocus()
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
        delete content.dataset.keyboard
      }
    },
    { immediate: true, flush: "post" },
  )
  onBeforeUnmount(() => stop?.())
}
