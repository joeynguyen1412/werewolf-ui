import * as React from "react"
import { cva } from "class-variance-authority"
// The ssr entry needs no React context, so MessageBubble stays usable in Server Components (DESIGN.md 9.1).
import { IconAlertCircle, IconCheck, IconChecks, IconClock } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

export type MessageStatus = "sending" | "sent" | "read" | "failed"

export type MessageBubbleLabels = {
  /** Read after a message on its way. Default "Sending". */
  sending?: string
  /** Read after a message the server has. Default "Sent". */
  sent?: string
  /** Read after a message the other person has seen. Default "Read". */
  read?: string
  /** Shown, in the danger color, under a message that did not go out. Default "Not sent". */
  failed?: string
}

// Token bindings mirror components/message-bubble.spec.json. One message: an optional avatar and author name, the
// bubble, and a footer with the time, the delivery status and any actions. Messages arrive with a short fade and rise
// (the rise only with motion allowed), so a new one never pops in.
export const messageBubbleRootClassName = cn(
  "group/message flex w-full min-w-0 items-start gap-sm font-sans data-[side=end]:flex-row-reverse",
  "transition-[translate,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:translate-y-2",
  // A message that continues the one above from the same author sits closer to it.
  "data-grouped:-mt-sm"
)
// The avatar column keeps its width on grouped messages, so their bubbles line up under the first one.
export const messageBubbleAvatarClassName = "flex w-8 shrink-0 justify-center"
export const messageBubbleBodyClassName =
  "flex min-w-0 max-w-[80%] flex-col items-start gap-xs group-data-[side=end]/message:items-end group-data-[variant=plain]/message:max-w-none group-data-[variant=plain]/message:flex-1"
export const messageBubbleAuthorClassName = "text-xs font-medium text-text-secondary"

const messageBubbleContentCva = cva(
  // Text keeps the line breaks the sender typed, and a long link or word wraps instead of widening the bubble.
  "min-w-0 max-w-full font-sans text-sm whitespace-pre-wrap wrap-anywhere",
  {
    variants: {
      variant: {
        // A neutral bubble: the surface fill is a step above the page that barely shows, so its edge draws the shape.
        default: "rounded-container border border-border bg-background-surface px-md py-sm text-text-primary",
        // The sender's own messages in a chat between people. Text, links and icons only with the on-accent pair.
        accent:
          "rounded-container border border-transparent bg-accent px-md py-sm text-text-on-accent [&_svg]:text-icon-on-accent [&_a]:text-text-on-accent",
        // No fill or padding: a long reply from an assistant that reads as page text.
        plain: "text-text-primary",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

export const messageBubbleContentVariants = (...args: Parameters<typeof messageBubbleContentCva>) =>
  cn(messageBubbleContentCva(...args))
export const messageBubbleFooterClassName = "flex flex-wrap items-center gap-sm text-xs text-text-tertiary"
// The status icon is 12px, the size of the footer text, as in Badge. A failed message says so in words, in danger.
export const messageBubbleStatusClassName =
  "inline-flex items-center gap-2xs [&_svg]:text-icon-secondary data-[status=failed]:text-text-danger data-[status=failed]:[&_svg]:text-text-danger"
export const messageBubbleActionsClassName = "flex items-center gap-2xs"

const DEFAULT_LABELS: Required<MessageBubbleLabels> = { sending: "Sending", sent: "Sent", read: "Read", failed: "Not sent" }

const STATUS_ICONS = { sending: IconClock, sent: IconCheck, read: IconChecks, failed: IconAlertCircle } as const

export type MessageBubbleProps = Omit<React.ComponentPropsWithoutRef<"div">, "children"> & {
  /** start for messages from others, end for the reader's own. */
  side?: "start" | "end"
  variant?: "default" | "accent" | "plain"
  /** The sender's name above the bubble. Hidden on a grouped message, but still read. */
  author?: React.ReactNode
  /** An Avatar beside the bubble, at the outer edge. Pass alt="" when author names the sender. */
  avatar?: React.ReactNode
  /** The time as shown: "10:42". */
  time?: React.ReactNode
  /** The machine-readable time for the time element: "2026-10-23T10:42". */
  dateTime?: string
  status?: MessageStatus
  /** Controls in the footer, such as a Retry or Copy button. */
  actions?: React.ReactNode
  /** Continues the message above from the same author: no name or avatar, and a smaller gap. */
  grouped?: boolean
  labels?: MessageBubbleLabels
  children: React.ReactNode
}

function MessageBubble({
  side = "start",
  variant = "default",
  author,
  avatar,
  time,
  dateTime,
  status,
  actions,
  grouped = false,
  labels,
  className,
  children,
  ...props
}: MessageBubbleProps) {
  const words = { ...DEFAULT_LABELS, ...labels }
  const StatusIcon = status ? STATUS_ICONS[status] : undefined
  const hasFooter = time !== undefined || status !== undefined || actions !== undefined

  return (
    <div
      data-slot="message-bubble"
      data-side={side}
      data-variant={variant}
      data-grouped={grouped || undefined}
      className={cn(messageBubbleRootClassName, className)}
      {...props}
    >
      {avatar !== undefined && (
        <div data-slot="message-bubble-avatar" className={messageBubbleAvatarClassName}>
          {grouped ? null : avatar}
        </div>
      )}
      <div data-slot="message-bubble-body" className={messageBubbleBodyClassName}>
        {author !== undefined &&
          (grouped ? (
            <span className="sr-only">{author}</span>
          ) : (
            <div data-slot="message-bubble-author" className={messageBubbleAuthorClassName}>
              {author}
            </div>
          ))}
        <div data-slot="message-bubble-content" className={messageBubbleContentVariants({ variant })}>
          {children}
        </div>
        {hasFooter && (
          <div data-slot="message-bubble-footer" className={messageBubbleFooterClassName}>
            {time !== undefined && <time dateTime={dateTime}>{time}</time>}
            {status && StatusIcon && (
              <span data-slot="message-bubble-status" data-status={status} className={messageBubbleStatusClassName}>
                <StatusIcon size={12} aria-hidden="true" />
                <span className={status === "failed" ? undefined : "sr-only"}>{words[status]}</span>
              </span>
            )}
            {actions !== undefined && (
              <span data-slot="message-bubble-actions" className={messageBubbleActionsClassName}>
                {actions}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export { MessageBubble }
