"use client"

import * as React from "react"
import * as ToastPrimitive from "@radix-ui/react-toast"
import { IconCircleCheck, IconInfoCircle, IconAlertCircle, IconAlertTriangle, IconX } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"

// Token bindings mirror components/toast.spec.json. A short message about something the user just did, on the raised
// surface with a border and a medium shadow, stacked in the corner of the screen. A status shows as an icon in its
// text color; the surface stays neutral.
const toastViewportClassName = "fixed end-0 bottom-0 z-toast flex max-h-dvh w-full max-w-panel-md flex-col gap-sm p-lg pb-[calc(var(--spacing-lg)+var(--spacing-safe-bottom))] pl-[calc(var(--spacing-lg)+var(--spacing-safe-left))] pr-[calc(var(--spacing-lg)+var(--spacing-safe-right))] outline-hidden"

const toastClassName = [
  "relative flex w-full items-start gap-md",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] px-lg py-md font-sans text-text-primary shadow-med",
  // Rises in from the bottom on open, only when the user allows motion; otherwise it fades in. It leaves to the right,
  // the way a swipe dismisses it, or fades out. While swiped it follows the finger with no transition, and a swipe let
  // go too early springs back.
  "transition-[translate,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:translate-y-full",
  "data-[swipe=move]:transition-none data-[state=closed]:animate-exit-slide-right",
].join(" ")

// The status icon sits in a box one title line tall, so it lines up with the first line however the text wraps.
const toastIconCva = cva("flex h-lh shrink-0 items-center text-sm", {
  variants: {
    variant: {
      default: "",
      success: "[&_svg]:text-text-success",
      danger: "[&_svg]:text-text-danger",
      warning: "[&_svg]:text-text-warning",
      info: "[&_svg]:text-text-info",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

const toastIconVariants = (...args: Parameters<typeof toastIconCva>) => cn(toastIconCva(...args))

const toastTextClassName = "flex min-w-0 flex-1 flex-col gap-xs"
const toastTitleClassName = "text-sm font-medium text-text-primary"
const toastDescriptionClassName = "text-sm text-text-secondary"

// A 24px button around the 16px X, with the neutral overlays and a size-target-min hit area, like Label's info button.
// Not transition-colors: it would fade the focus ring in from the text color.
const toastCloseClassName = [
  "relative inline-flex size-6 shrink-0 items-center justify-center rounded-element text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

const STATUS_ICONS = {
  success: IconCircleCheck,
  danger: IconAlertCircle,
  warning: IconAlertTriangle,
  info: IconInfoCircle,
} as const

type ToastVariant = NonNullable<VariantProps<typeof toastIconCva>["variant"]>

type ToastProps = Omit<React.ComponentProps<typeof ToastPrimitive.Root>, "title" | "type"> & {
  variant?: ToastVariant
  /** What happened, in a few words: Changes saved. */
  title: React.ReactNode
  /** One more sentence, when the title is not enough. */
  description?: React.ReactNode
  /** One ToastAction, such as Undo. */
  action?: React.ReactElement
  /** The close button, named Dismiss. */
  dismissible?: boolean
}

// Polite: a toast never interrupts what a screen reader is reading. Errors that block work belong in the page.
function Toast({
  className,
  variant = "default",
  title,
  description,
  action,
  dismissible = true,
  children,
  onSwipeMove,
  onSwipeCancel,
  ...props
}: ToastProps) {
  const Icon = variant === "default" ? undefined : STATUS_ICONS[variant]
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      data-variant={variant}
      type="background"
      className={cn(toastClassName, className)}
      // The toast moves with the swipe. Set on the toast itself, not through a variable its children would inherit.
      onSwipeMove={(event) => {
        event.currentTarget.style.translate = `${event.detail.delta.x}px 0`
        onSwipeMove?.(event)
      }}
      onSwipeCancel={(event) => {
        event.currentTarget.style.translate = ""
        onSwipeCancel?.(event)
      }}
      {...props}
    >
      {Icon && (
        <span data-slot="toast-icon" aria-hidden="true" className={toastIconVariants({ variant })}>
          <Icon size={16} />
        </span>
      )}
      <div className={toastTextClassName}>
        <ToastTitle>{title}</ToastTitle>
        {description && <ToastDescription>{description}</ToastDescription>}
        {children}
      </div>
      {action}
      {dismissible && <ToastClose />}
    </ToastPrimitive.Root>
  )
}

function ToastTitle({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Title>) {
  return <ToastPrimitive.Title data-slot="toast-title" className={cn(toastTitleClassName, className)} {...props} />
}

function ToastDescription({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Description>) {
  return <ToastPrimitive.Description data-slot="toast-description" className={cn(toastDescriptionClassName, className)} {...props} />
}

type ToastActionProps = Omit<React.ComponentProps<typeof ToastPrimitive.Action>, "asChild"> & {
  /** How to do the same without the toast, for screen readers: "Undo from the History panel". */
  altText: string
}

// One small secondary button. The toast closes when it is pressed.
function ToastAction({ altText, children, ...props }: ToastActionProps) {
  return (
    <ToastPrimitive.Action data-slot="toast-action" altText={altText} asChild {...props}>
      <Button variant="secondary" size="sm">
        {children}
      </Button>
    </ToastPrimitive.Action>
  )
}

function ToastClose({ className, ...props }: React.ComponentProps<typeof ToastPrimitive.Close>) {
  return (
    <ToastPrimitive.Close data-slot="toast-close" className={cn(toastCloseClassName, className)} {...props}>
      <IconX size={16} aria-hidden="true" />
      <span className="sr-only">Dismiss</span>
    </ToastPrimitive.Close>
  )
}

// One list of open toasts, shared by every mounted Toaster, so a toast can be shown from any event handler.
type ToastOptions = Pick<ToastProps, "variant" | "title" | "description" | "action" | "dismissible" | "duration">
// A closed record stays in the list until its exit animation has played, so the toast can leave instead of vanishing.
type ToastRecord = ToastOptions & { id: string; open: boolean }

const NO_TOASTS: ToastRecord[] = []
let records: ToastRecord[] = NO_TOASTS
let nextId = 0
const listeners = new Set<() => void>()

function update(next: ToastRecord[]) {
  records = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Shows a toast in the Toaster and returns its id. Call it from an event handler, after the action it reports. */
function toast(options: ToastOptions): string {
  const id = String(++nextId)
  update([...records, { id, open: true, ...options }])
  return id
}

// Longer than any exit. A closed record is dropped after it even if no exit animation ran (styles missing).
const FORGET_AFTER = 1000

/** With an id, that toast closes; without one, every toast does. */
toast.dismiss = (id?: string) => {
  const closing = records.filter((r) => r.open && (id === undefined || r.id === id))
  if (closing.length === 0) return
  update(records.map((r) => (closing.includes(r) ? { ...r, open: false } : r)))
  for (const r of closing) setTimeout(() => forget(r.id), FORGET_AFTER)
}

function forget(id: string) {
  if (records.some((r) => r.id === id)) update(records.filter((r) => r.id !== id))
}

type ToasterProps = Omit<React.ComponentProps<typeof ToastPrimitive.Viewport>, "children"> & {
  /** Toasts you show with state instead of toast(). */
  children?: React.ReactNode
}

// Mount one Toaster at the root of the app. F8 moves focus to the toasts.
function Toaster({ className, children, ...props }: ToasterProps) {
  const shown = React.useSyncExternalStore(subscribe, () => records, () => NO_TOASTS)
  return (
    <ToastPrimitive.Provider label="Notifications" swipeDirection="right">
      {shown.map(({ id, open, ...options }) => (
        <Toast
          key={id}
          {...options}
          open={open}
          onOpenChange={(next) => (next ? undefined : toast.dismiss(id))}
          // Leaves the list once its exit has played.
          onAnimationEnd={(event) => (open || event.target !== event.currentTarget ? undefined : forget(id))}
        />
      ))}
      {children}
      <ToastPrimitive.Viewport data-slot="toast-viewport" className={cn(toastViewportClassName, className)} {...props} />
    </ToastPrimitive.Provider>
  )
}

export {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastTitle,
  Toaster,
  toast,
  toastClassName,
  toastCloseClassName,
  toastDescriptionClassName,
  toastIconVariants,
  toastTextClassName,
  toastTitleClassName,
  toastViewportClassName,
  type ToastActionProps,
  type ToastOptions,
  type ToastProps,
  type ToasterProps,
}
