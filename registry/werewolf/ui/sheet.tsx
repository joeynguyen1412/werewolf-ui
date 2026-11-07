"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { IconClose } from "@/registry/werewolf/lib/icons"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  dialogCloseClassName,
  dialogDescriptionClassName,
  dialogFooterClassName,
  dialogHeaderClassName,
  dialogOverlayClassName,
  dialogTitleClassName,
} from "@/registry/werewolf/ui/dialog"

// Token bindings mirror components/sheet.spec.json. A dialog that slides in from an edge of the screen and fills it
// along that edge: Dialog's scrim, raised surface, shadow-high and close button, with the border and the page corners
// only on the side that faces the content.
const sheetContentCva = cva(
  [
    "fixed z-overlay flex flex-col gap-lg overflow-y-auto",
    "border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xl font-sans text-text-primary shadow-high",
    "outline-hidden focus-visible:focus-ring",
    // Slides in from its edge on open, only when the user allows motion; otherwise it fades in. On close it slides back
    // out to the same edge (duration-medium, ease-exit), or fades out.
    "transition-[translate,opacity] duration-slow ease-enter starting:opacity-0",
  ],
  {
    variants: {
      // Each side adds the safe area insets of the screen edges it touches to its spacing-xl padding.
      side: {
        top: "inset-x-0 top-0 border-b pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-top",
        right: "inset-y-0 right-0 w-full border-s pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:translate-x-full data-[state=closed]:animate-exit-slide-right",
        bottom: "inset-x-0 bottom-0 border-t pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pr-[calc(var(--spacing-xl)+var(--spacing-safe-right))] motion-safe:starting:translate-y-full data-[state=closed]:animate-exit-slide-bottom",
        left: "inset-y-0 left-0 w-full border-e pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))] pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))] pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))] motion-safe:starting:-translate-x-full data-[state=closed]:animate-exit-slide-left",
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
      // Page corners on the two corners that face the content. A full sheet covers the screen, so it has none.
      { side: "top", size: ["sm", "md", "lg"], className: "rounded-b-page" },
      { side: "right", size: ["sm", "md", "lg"], className: "rounded-s-page" },
      { side: "bottom", size: ["sm", "md", "lg"], className: "rounded-t-page" },
      { side: "left", size: ["sm", "md", "lg"], className: "rounded-e-page" },
    ],
    defaultVariants: {
      side: "right",
      size: "md",
    },
  }
)

const sheetContentVariants = (...args: Parameters<typeof sheetContentCva>) => cn(sheetContentCva(...args))

const sheetContentClassName = sheetContentVariants()

// The footer sits at the end of the panel, however short the content is.
const sheetFooterClassName = cn(dialogFooterClassName, "mt-auto")

function Sheet({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return <DialogPrimitive.Overlay data-slot="sheet-overlay" className={cn(dialogOverlayClassName, className)} {...props} />
}

type SheetContentProps = React.ComponentProps<typeof DialogPrimitive.Content> &
  VariantProps<typeof sheetContentCva> & {
    /** The corner close button. Hide it only when the footer has a Cancel or Close. */
    showCloseButton?: boolean
  }

function SheetContent({ className, children, side = "right", size = "md", showCloseButton = true, ...props }: SheetContentProps) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        data-size={size}
        className={cn(sheetContentVariants({ side, size }), className)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="sheet-close-button" className={dialogCloseClassName}>
            <IconClose size={16} />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn(dialogHeaderClassName, className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-footer" className={cn(sheetFooterClassName, className)} {...props} />
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="sheet-title" className={cn(dialogTitleClassName, className)} {...props} />
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description data-slot="sheet-description" className={cn(dialogDescriptionClassName, className)} {...props} />
  )
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
  sheetContentClassName,
  sheetContentVariants,
  sheetFooterClassName,
  type SheetContentProps,
}
