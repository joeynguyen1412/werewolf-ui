"use client"

import * as React from "react"
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog"

import { cn } from "@/registry/werewolf/lib/utils"
import { composeRefs, useAgentLayer } from "@/registry/werewolf/lib/agent-control"
import { Button } from "@/registry/werewolf/ui/button"
import {
  dialogContentClassName,
  dialogDescriptionClassName,
  dialogFooterClassName,
  dialogHeaderClassName,
  dialogOverlayClassName,
  dialogTitleClassName,
} from "@/registry/werewolf/ui/dialog"

// Token bindings mirror components/alert-dialog.spec.json. Same look as Dialog (classes imported, not copied), narrower
// panel. The primitive gives role="alertdialog", aria-labelledby / aria-describedby, the focus trap, Escape to cancel,
// no close on a scrim click, and focus on Cancel when it opens. No corner close: Cancel or Escape are the way out.
const alertDialogContentClassName = cn(dialogContentClassName, "max-w-md")

// sm narrows the panel to max-w-sm for a one-line question; md (default) is the max-w-md above.
const alertDialogSizeClassNames = { sm: "max-w-sm", md: "" } as const

// A warning icon above the title, on the danger soft fill: 40px circle, 20px icon.
const alertDialogMediaClassName = cn(
  "mb-xs inline-flex size-10 shrink-0",
  "items-center justify-center",
  "rounded-full",
  "bg-background-danger text-text-danger",
  "[&_svg]:pointer-events-none",
  "[&_svg]:size-icon-lg [&_svg]:shrink-0"
)

function AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogTrigger({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
}

function AlertDialogPortal({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(dialogOverlayClassName, className)}
      {...props}
    />
  )
}

type AlertDialogContentProps = React.ComponentProps<typeof AlertDialogPrimitive.Content> & {
  size?: keyof typeof alertDialogSizeClassNames
}

function AlertDialogContent({ className, size = "md", ref, ...props }: AlertDialogContentProps) {
  const contentRef = React.useRef<HTMLDivElement>(null)
  const setRefs = React.useMemo(() => composeRefs(contentRef, ref), [ref])
  useAgentLayer(contentRef, { kind: "alertdialog" })
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        ref={setRefs}
        data-slot="alert-dialog-content"
        data-size={size}
        className={cn(alertDialogContentClassName, alertDialogSizeClassNames[size], className)}
        {...props}
      />
    </AlertDialogPortal>
  )
}

// Decorative: the title says what is at stake, so the icon is hidden from screen readers.
function AlertDialogMedia({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-dialog-media" aria-hidden="true" className={cn(alertDialogMediaClassName, className)} {...props} />
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-dialog-header" className={cn(dialogHeaderClassName, className)} {...props} />
}

// Cancel first in the markup: left on desktop, bottom on mobile (flex-col-reverse), same as Dialog.
function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-dialog-footer" className={cn(dialogFooterClassName, className)} {...props} />
}

function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title data-slot="alert-dialog-title" className={cn(dialogTitleClassName, className)} {...props} />
  )
}

function AlertDialogDescription({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(dialogDescriptionClassName, className)}
      {...props}
    />
  )
}

type ActionProps = React.ComponentProps<typeof Button>

// The button that does the destructive thing. Label it with the action ("Delete project"), never "Continue" or "OK".
function AlertDialogAction({ variant = "destructive", ...props }: ActionProps) {
  return (
    <AlertDialogPrimitive.Action asChild>
      <Button data-slot="alert-dialog-action" variant={variant} {...props} />
    </AlertDialogPrimitive.Action>
  )
}

// Only closes. It gets focus when the dialog opens, so a stray Enter loses nothing.
function AlertDialogCancel({ variant = "secondary", ...props }: ActionProps) {
  return (
    <AlertDialogPrimitive.Cancel asChild>
      <Button data-slot="alert-dialog-cancel" variant={variant} {...props} />
    </AlertDialogPrimitive.Cancel>
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
  alertDialogContentClassName,
  alertDialogMediaClassName,
  alertDialogSizeClassNames,
  type AlertDialogContentProps,
}
