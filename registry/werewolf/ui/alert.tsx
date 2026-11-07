"use client"

import * as React from "react"
import { IconCircleCheck, IconInfoCircle, IconAlertCircle, IconAlertTriangle, IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

type AlertVariant = "info" | "success" | "warning" | "danger"
const alertClassName = "flex items-start gap-md rounded-container border px-lg py-md font-sans text-sm text-text-primary"
const alertColors: Record<AlertVariant, string> = {
  info: "border-border-info bg-background-info",
  success: "border-border-success bg-background-success",
  warning: "border-border-warning bg-background-warning",
  danger: "border-border-danger bg-background-danger",
}
const alertIconColors: Record<AlertVariant, string> = {
  info: "[&_svg]:text-text-info",
  success: "[&_svg]:text-text-success",
  warning: "[&_svg]:text-text-warning",
  danger: "[&_svg]:text-text-danger",
}
// The status color is only on the icon; title and body are primary text. The icon sits in a box one line tall
// (h-lh), so it stays level with the title's first line however the title wraps.
const alertIconClassName = "flex h-lh shrink-0 items-center"
const alertIcons = { info: IconInfoCircle, success: IconCircleCheck, warning: IconAlertTriangle, danger: IconAlertCircle }
const alertCloseClassName = [
  "relative inline-flex size-5 shrink-0 items-center justify-center rounded-inner text-icon-primary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed hover:overlay-hover active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
].join(" ")

type AlertProps = Omit<React.ComponentProps<"section">, "title"> & {
  variant?: AlertVariant
  title: React.ReactNode
  icon?: React.ReactNode
  action?: React.ReactNode
} & (
  | { dismissible?: false; dismissLabel?: never; onDismiss?: never }
  | { dismissible: true; dismissLabel: string; onDismiss: () => void }
)

function Alert({
  className, variant = "info", title, icon, action, children, dismissible = false, dismissLabel, onDismiss,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: AlertProps) {
  const titleId = React.useId()
  const Icon = alertIcons[variant]

  return (
    <section
      data-slot="alert"
      data-variant={variant}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : titleId)}
      className={cn(alertClassName, alertColors[variant], className)}
      {...props}
    >
      {icon !== null && <span data-slot="alert-icon" aria-hidden="true" className={cn(alertIconClassName, alertIconColors[variant])}>{icon ?? <Icon size={16} />}</span>}
      <div data-slot="alert-content" className="flex min-w-0 flex-1 flex-col gap-xs">
        <h3 data-slot="alert-title" id={titleId} className="font-medium">{title}</h3>
        {children != null && <div data-slot="alert-body" className="text-sm">{children}</div>}
        {action != null && <div data-slot="alert-actions" className="py-xs">{action}</div>}
      </div>
      {dismissible && <button data-slot="alert-close" type="button" aria-label={dismissLabel} className={alertCloseClassName} onClick={onDismiss}><IconX size={16} aria-hidden="true" /></button>}
    </section>
  )
}

export { Alert, type AlertProps, type AlertVariant }
