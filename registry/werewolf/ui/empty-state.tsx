import * as React from "react"

import { cn } from "@/registry/werewolf/lib/utils"

type EmptyStateProps = Omit<React.ComponentProps<"section">, "title" | "children"> & {
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  action?: React.ReactNode
}

function EmptyState({
  className, title, description, icon, action,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: EmptyStateProps) {
  const titleId = React.useId()

  return (
    <section
      data-slot="empty-state"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : titleId)}
      className={cn("flex flex-col items-center gap-lg p-2xl text-center font-sans", className)}
      {...props}
    >
      {icon != null && <span data-slot="empty-state-icon" aria-hidden="true" className="inline-flex shrink-0 [&_svg]:text-icon-secondary">{icon}</span>}
      <h3 data-slot="empty-state-title" id={titleId} className="text-lg font-medium text-text-primary">{title}</h3>
      {description != null && <div data-slot="empty-state-description" className="max-w-sm text-sm text-text-secondary">{description}</div>}
      {action != null && <div data-slot="empty-state-actions" className="flex flex-wrap items-center justify-center gap-sm">{action}</div>}
    </section>
  )
}

export { EmptyState, type EmptyStateProps }
