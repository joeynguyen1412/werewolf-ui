import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import type { Dialog as DialogPrimitive } from "bits-ui"
import { cva, type VariantProps } from "class-variance-authority"

export { default as Dialog } from "./Dialog.svelte"
export { default as DialogTrigger } from "./DialogTrigger.svelte"
export { default as DialogClose } from "./DialogClose.svelte"
export { default as DialogContent } from "./DialogContent.svelte"
export { default as DialogBody } from "./DialogBody.svelte"
export { default as DialogHeader } from "./DialogHeader.svelte"
export { default as DialogFooter } from "./DialogFooter.svelte"
export { default as DialogTitle } from "./DialogTitle.svelte"
export { default as DialogDescription } from "./DialogDescription.svelte"

// Token bindings mirror components/dialog.spec.json.

export const dialogOverlayClassName =
  // Fades in with the content on open, and out on close (duration-fast, ease-exit).
  "fixed inset-0 z-overlay bg-overlay-scrim transition-[opacity] duration-slow ease-enter starting:opacity-0 data-[state=closed]:animate-exit-fade"

export const dialogContentVariants = cva(
  [
    "fixed top-1/2 left-1/2 z-overlay grid w-[calc(100%-2*var(--spacing-lg))] -translate-x-1/2 -translate-y-1/2",
    // At least spacing-lg from every viewport edge; taller content scrolls inside the panel.
    "max-h-[calc(100dvh-2*var(--spacing-lg))] overflow-y-auto",
    // With a DialogBody the panel stops scrolling and becomes a column: header and footer stay put, the body scrolls.
    "has-[>[data-slot=dialog-body]]:flex has-[>[data-slot=dialog-body]]:flex-col has-[>[data-slot=dialog-body]]:overflow-hidden",
    "gap-lg rounded-shell border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xl font-sans text-text-primary shadow-high",
    "outline-hidden focus-visible:focus-ring",
    // Fades and scales in on open, only when the user allows motion; otherwise it fades in. On close it does the same
    // in reverse, faster (duration-fast, ease-exit). Centered in the viewport, so it scales from its center.
    "transition-[scale,opacity] duration-slow ease-enter starting:opacity-0 motion-safe:starting:scale-95",
    "data-[state=closed]:animate-exit-scale",
  ],
  {
    variants: {
      // Widest the panel gets; on a narrow screen every size is the viewport minus spacing-lg on each side.
      size: {
        sm: "max-w-md",
        md: "max-w-lg",
        lg: "max-w-2xl",
        xl: "max-w-4xl",
        // The whole viewport minus spacing-lg on each side, in both directions: editors and previews.
        full: "h-[calc(100dvh-2*var(--spacing-lg))] max-w-none",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

export const dialogContentClassName = dialogContentVariants()

export const dialogHeaderClassName = "flex flex-col gap-sm text-left"

export const dialogFooterClassName = "flex flex-col-reverse gap-sm sm:flex-row sm:justify-end"

export const dialogTitleClassName = "text-heading-3 font-medium tracking-heading text-text-primary"

export const dialogDescriptionClassName = "text-sm tracking-body text-text-secondary"

// Scrolls on its own between the header and the footer. The edge fade shows only while the content overflows, so a
// short body is never dimmed.
export const dialogBodyClassName = "-mx-xl min-h-0 flex-1 overflow-y-auto data-overflow:mask-scroll-y px-xl py-sm"

export const dialogCloseClassName = [
  "absolute top-md right-md inline-flex h-element-sm aspect-square items-center justify-center",
  "rounded-element text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
].join(" ")

export type DialogProps = {
  /** bind:open to control it; otherwise it starts from defaultOpen. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** false lets the page behind take focus and scroll. Default true. */
  modal?: boolean
  children?: Snippet
}

/** child puts the part's behavior on your own element, as asChild does in React: spread the props it gets. */
export type DialogTriggerProps = DialogPrimitive.TriggerProps

export type DialogTitleProps = Omit<DialogPrimitive.TitleProps, "child" | "level">

export type DialogDescriptionProps = Omit<DialogPrimitive.DescriptionProps, "child">

export type DialogPartProps = HTMLAttributes<HTMLDivElement>

export type DialogFooterProps = DialogPartProps & {
  /** Adds a Close button at the end. Hide the corner close (showCloseButton={false} on DialogContent) only when the footer has one. */
  showCloseButton?: boolean
  closeLabel?: string
}

export type DialogContentProps = Omit<DialogPrimitive.ContentProps, "child" | "children" | "class"> & {
  children?: Snippet
  size?: NonNullable<VariantProps<typeof dialogContentVariants>["size"]>
  showCloseButton?: boolean
  /** Classes for the scrim behind the panel, merged after its own. */
  overlayClass?: ClassValue
  /**
   * false stops a click on the scrim (or anywhere outside) from closing the dialog, for a form with unsaved input.
   * Escape, the close button and Cancel still close it.
   */
  dismissible?: boolean
  /** The name of the corner close button, for a page in another language. Default "Close". */
  closeLabel?: string
  class?: ClassValue
}

/** Context key: a getter for the root's modal prop, read by DialogContent. */
export const dialogModalKey = Symbol("dialog-modal")

/**
 * Leaves alone an Escape that an earlier handler of the app already took. The primitive hands over a copy of the key,
 * which no longer says so. note goes on the document, to hear the key before the primitive does.
 */
export function keepTakenEscape(app: () => ((event: KeyboardEvent) => void) | null | undefined) {
  let taken = false
  return {
    note: (event: KeyboardEvent) => {
      if (event.key === "Escape") taken = event.defaultPrevented
    },
    onEscapeKeydown: (event: KeyboardEvent) => {
      if (taken) event.preventDefault()
      app()?.(event)
    },
  }
}
