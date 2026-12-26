import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import type { Dialog as DialogPrimitive } from "bits-ui"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogFooterClassName, dialogOverlayClassName } from "@/registry/werewolf/svelte/ui/dialog"

export { default as Sheet } from "./Sheet.svelte"
export { default as SheetTrigger } from "./SheetTrigger.svelte"
export { default as SheetClose } from "./SheetClose.svelte"
export { default as SheetContent } from "./SheetContent.svelte"
export { default as SheetHeader } from "./SheetHeader.svelte"
export { default as SheetFooter } from "./SheetFooter.svelte"
export { default as SheetTitle } from "./SheetTitle.svelte"
export { default as SheetDescription } from "./SheetDescription.svelte"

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
        // On wide screens it caps at size-panel-xl (640px) and centers horizontally. At rest it hugs content up to its
        // size cap; taller content can expand up to the viewport minus the top safe area and spacing-lg.
        // While the on-screen keyboard is open (data-keyboard, lib/sheet-keyboard) the sheet reaches down behind it. The
        // covered part is a clear bottom border, which shows the sheet's own fill and stays out of the scrolling area. The
        // rest is no taller than the visible viewport minus the top safe area. When the header and the footer leave a field
        // too little room (tight), the whole sheet scrolls.
        // Write data-[keyboard], not data-keyboard: only the bracket form sorts after data-[detent=expanded] and caps it too.
        bottom: [
          "inset-x-0 mx-auto bottom-0 w-full max-w-panel-xl overflow-hidden border-t sm:border-x pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))]",
          "motion-safe:starting:translate-y-full motion-safe:transition-[translate,height,max-height] motion-safe:duration-spring motion-safe:ease-spring data-[state=closed]:animate-exit-spring-bottom",
          "data-[detent=expanded]:max-h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))]",
          "data-[resizing=true]:max-h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))]",
          "data-[keyboard]:max-h-[calc(var(--sheet-visible-height)+var(--sheet-keyboard-inset)-var(--spacing-safe-top)-var(--spacing-lg))] data-[keyboard]:border-b-(length:--sheet-keyboard-inset) data-[keyboard]:border-b-transparent data-[keyboard]:pb-xl",
          "data-[keyboard=tight]:overflow-y-auto motion-safe:scroll-smooth",
        ],
        left: "inset-y-0 left-0 w-full overflow-y-auto border-e pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:-translate-x-full data-[state=closed]:animate-exit-slide-left",
      },
      // Width for left and right, resting height cap for top and bottom. full uses the expanded detent on bottom
      // (reserving the top safe area and spacing-lg) and covers the full side elsewhere.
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
      { side: "top", size: "full", className: "h-dvh" },
      {
        side: "bottom",
        size: "full",
        className:
          "h-[calc(100dvh-var(--spacing-safe-top)-var(--spacing-lg))] data-[keyboard]:h-[calc(var(--sheet-visible-height)+var(--sheet-keyboard-inset)-var(--spacing-safe-top)-var(--spacing-lg))]",
      },
      // Deep shell corners on the two corners that face the content. Bottom full keeps shell corners because it stops
      // below the top safe area and spacing-lg; top, left and right full stay flush with the screen edges.
      { side: "top", size: ["sm", "md", "lg"], className: "rounded-b-shell" },
      { side: "right", size: ["sm", "md", "lg"], className: "rounded-s-shell" },
      { side: "bottom", size: ["sm", "md", "lg", "full"], className: "rounded-t-shell" },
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

// The drag handle of a bottom sheet, like the system grabber: a centered row, and in it a small rounded bar. When the
// sheet has two detents (resting and expanded), tapping or activating it toggles between them; when it has only one
// detent, it stays a decorative drag cue. The row is where a drag can always start, and the bar's hit area keeps it easy
// to grab.
export const sheetHandleRowClassName = "flex touch-none select-none justify-center self-stretch pt-2xs"

export const sheetHandleClassName = [
  "relative w-11 h-(--spacing-xs) shrink-0 cursor-grab rounded-full bg-(--color-border-strong)",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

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
    if (node instanceof HTMLElement && (node.isContentEditable || node.dataset.sheetSwipeIgnore !== undefined)) return true
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) return true
    if (node instanceof HTMLButtonElement || node instanceof HTMLAnchorElement) return true
    const role = node.getAttribute("role")
    if (role === "slider" || role === "combobox" || role === "button" || role === "listbox" || role === "option") return true
    if (node.hasAttribute("aria-haspopup")) return true
  }
  return false
}

// A SheetDescription inside the panel says it is there, so the panel points at it with aria-describedby only then.
export const sheetDescriptionKey = Symbol("sheet-description")

export type SheetSide = "top" | "right" | "bottom" | "left"
export type SheetSize = "sm" | "md" | "lg" | "full"

export type SheetContentProps = Omit<DialogPrimitive.ContentProps, "child" | "children" | "class"> & {
  side?: SheetSide
  size?: SheetSize
  /** The corner close button. Hide it only when the footer has a Cancel or Close. */
  showCloseButton?: boolean
  /** side bottom only: drag the sheet down to close it, with a drag handle at the top, like the iOS system sheet. */
  swipeToDismiss?: boolean
  /** Accessible name of the drag handle when the sheet can resize between resting and expanded detents. */
  handleLabel?: string
  /** Name of the corner close button. Default "Close". */
  closeLabel?: string
  class?: ClassValue
  /** The SheetHeader, which stays put above the body. A snippet can't be read, so the header and footer come apart. */
  header?: Snippet
  /** The body, which scrolls. */
  children?: Snippet
  /** The SheetFooter, which stays put below the body. */
  footer?: Snippet
}

export type SheetPartProps = Omit<HTMLAttributes<HTMLElement>, "class" | "children"> & { class?: ClassValue; children?: Snippet }

export type {
  DialogDescriptionProps as SheetDescriptionProps,
  DialogProps as SheetProps,
  DialogTitleProps as SheetTitleProps,
  DialogTriggerProps as SheetTriggerProps,
} from "@/registry/werewolf/svelte/ui/dialog"

export { useKeyboardInset, useSheetSwipe } from "./swipe.svelte"

