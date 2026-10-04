"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "@phosphor-icons/react"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/dialog.spec.json.

const dialogOverlayClassName =
  "fixed inset-0 z-50 bg-overlay-scrim data-[state=open]:bg-overlay-scrim"

const dialogContentClassName = [
  "fixed top-1/2 left-1/2 z-50 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2",
  "gap-lg rounded-page border border-border bg-background-raised p-xl font-sans text-text-primary shadow-high",
  "duration-slow ease-enter",
  "outline-hidden focus-visible:focus-ring",
].join(" ")

const dialogHeaderClassName = "flex flex-col gap-sm text-left"

const dialogFooterClassName = "flex flex-col-reverse gap-sm sm:flex-row sm:justify-end"

const dialogTitleClassName = "text-lg font-medium text-text-primary"

const dialogDescriptionClassName = "text-sm text-text-secondary"

const dialogCloseClassName = [
  "absolute top-md right-md inline-flex h-element-sm aspect-square items-center justify-center",
  "rounded-element text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-[color,background-color,border-color] duration-fast ease-standard",
  "outline-hidden hover:overlay-hover focus-visible:focus-ring",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
].join(" ")

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialogTrigger" {...props} />
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialogPortal" {...props} />
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialogClose" {...props} />
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialogOverlay"
      className={cn(dialogOverlayClassName, className)}
      {...props}
    />
  )
}

function DialogContent({ className, children, ...props }: React.ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialogContent"
        className={cn(dialogContentClassName, className)}
        {...props}
      >
        {children}
        <DialogPrimitive.Close data-slot="dialogCloseButton" className={dialogCloseClassName}>
          <XIcon size={16} weight="regular" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialogHeader" className={cn(dialogHeaderClassName, className)} {...props} />
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialogFooter" className={cn(dialogFooterClassName, className)} {...props} />
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialogTitle" className={cn(dialogTitleClassName, className)} {...props} />
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialogDescription"
      className={cn(dialogDescriptionClassName, className)}
      {...props}
    />
  )
}

export {
  Dialog,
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
  dialogHeaderClassName,
  dialogFooterClassName,
  dialogTitleClassName,
  dialogDescriptionClassName,
  dialogCloseClassName,
}
