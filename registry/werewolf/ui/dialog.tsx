"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { IconX } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { composeRefs, useAgentLayer } from "@/registry/werewolf/lib/agent-control"
import { Button } from "@/registry/werewolf/ui/button"

// Token bindings mirror components/dialog.spec.json.

const dialogOverlayClassName =
  // Fades in with the content on open, and out on close (duration-fast, ease-exit).
  "fixed inset-0 z-overlay bg-overlay-scrim transition-[opacity] duration-slow ease-enter starting:opacity-0 data-[state=closed]:animate-exit-fade"

const dialogContentVariants = cva(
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

const dialogContentClassName = dialogContentVariants()

const dialogHeaderClassName = "flex flex-col gap-sm text-left"

const dialogFooterClassName = "flex flex-col-reverse gap-sm sm:flex-row sm:justify-end"

const dialogTitleClassName = "text-heading-3 font-medium tracking-heading text-text-primary"

const dialogDescriptionClassName = "text-sm tracking-body text-text-secondary"

// Scrolls on its own between the header and the footer. The edge fade shows only while the content overflows, so a
// short body is never dimmed.
const dialogBodyClassName = "-mx-xl min-h-0 flex-1 overflow-y-auto data-overflow:mask-scroll-y px-xl py-sm"

const dialogCloseClassName = [
  "absolute top-md right-md inline-flex h-element-sm aspect-square items-center justify-center",
  "rounded-element text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
].join(" ")

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(dialogOverlayClassName, className)}
      {...props}
    />
  )
}

type DialogContentProps = React.ComponentProps<typeof DialogPrimitive.Content> &
  VariantProps<typeof dialogContentVariants> & {
    showCloseButton?: boolean
    /** Classes for the scrim behind the panel, merged after its own. */
    overlayClassName?: string
    /**
     * false stops a click on the scrim (or anywhere outside) from closing the dialog, for a form with unsaved input.
     * Escape, the close button and Cancel still close it.
     */
    dismissible?: boolean
  }

function DialogContent({
  className,
  children,
  size = "md",
  showCloseButton = true,
  overlayClassName,
  dismissible = true,
  onInteractOutside,
  ref,
  ...props
}: DialogContentProps) {
  const contentRef = React.useRef<HTMLDivElement>(null)
  const setRefs = React.useMemo(() => composeRefs(contentRef, ref), [ref])
  useAgentLayer(contentRef, { kind: "dialog" })
  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Content
        ref={setRefs}
        data-slot="dialog-content"
        data-size={size}
        data-dismissible={dismissible ? undefined : "false"}
        className={cn(dialogContentVariants({ size }), className)}
        onInteractOutside={(event) => {
          onInteractOutside?.(event)
          if (!dismissible) event.preventDefault()
        }}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close-button" className={dialogCloseClassName}>
            <IconX size={16} />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function useOverflowing(ref: React.RefObject<HTMLDivElement | null>) {
  const [overflowing, setOverflowing] = React.useState(false)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    const update = () => setOverflowing(el.scrollHeight > el.clientHeight + 1)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    for (const child of el.children) observer.observe(child)
    return () => observer.disconnect()
  }, [ref])
  return overflowing
}

function DialogBody({ className, ref, ...props }: React.ComponentProps<"div">) {
  const bodyRef = React.useRef<HTMLDivElement | null>(null)
  const overflowing = useOverflowing(bodyRef)
  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      bodyRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )
  return (
    <div
      ref={setRefs}
      data-slot="dialog-body"
      data-overflow={overflowing ? "" : undefined}
      className={cn(dialogBodyClassName, className)}
      {...props}
    />
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn(dialogHeaderClassName, className)} {...props} />
}

// Hide the corner close (showCloseButton={false} on DialogContent) only when the footer has a Cancel or Close.
function DialogFooter({
  className,
  children,
  showCloseButton = false,
  ...props
}: React.ComponentProps<"div"> & { showCloseButton?: boolean }) {
  return (
    <div data-slot="dialog-footer" className={cn(dialogFooterClassName, className)} {...props}>
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="secondary">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn(dialogTitleClassName, className)} {...props} />
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(dialogDescriptionClassName, className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  dialogOverlayClassName,
  dialogContentClassName,
  dialogContentVariants,
  dialogHeaderClassName,
  dialogFooterClassName,
  dialogTitleClassName,
  dialogDescriptionClassName,
  dialogBodyClassName,
  dialogCloseClassName,
  type DialogContentProps,
}
