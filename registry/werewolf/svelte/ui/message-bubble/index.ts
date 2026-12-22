import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as MessageBubble } from "./MessageBubble.svelte"

export type MessageStatus = "sending" | "sent" | "delivered" | "read" | "failed"

export type MessageReaction = {
  /** The emoji: "👍". */
  emoji: string
  /** How many people reacted with it. */
  count: number
  /** The reader is one of them: the chip is pressed. */
  reacted?: boolean
}

export type MessageReply = {
  /** Who wrote the message this one answers. */
  author: string | Snippet
  /** That message, or its first line. */
  text: string | Snippet
  /** Scrolls to the message answered. Without it the quote is not a button. */
  onClick?: () => void
}

export type MessageBubbleLabels = {
  sending?: string
  sent?: string
  delivered?: string
  read?: string
  /** Shown, in the danger color, under a message that did not go out. Default "Not sent". */
  failed?: string
  /** The button that sends a failed message again. Default "Retry". */
  retry?: string
  /** Shown in the footer of an edited message. Default "Edited". */
  edited?: string
  pinned?: string
  /** Shown above a forwarded message. Default "Forwarded". */
  forwarded?: string
  replyTo?: string
  /** Names the checkbox of a message in selection mode. Default "Select message". */
  select?: string
  /** Names a reaction chip. Default "👍 2". aria-pressed says whether the reader reacted. */
  reaction?: (emoji: string, count: number) => string
}

/** How a message list shares its selection with the messages in it. */
export type MessageSelection = {
  selectionMode: boolean
  isSelected: (value: string) => boolean
  /** Toggles one message; with range, every message between the last one toggled and this one takes its new state. */
  toggle: (value: string, range: boolean) => void
}

export const messageSelectionKey = Symbol("message-selection")

/** How MessageList tells a new message, which fades in, from one that was already there, which does not. */
export type MessageArrivals = {
  readonly opened: boolean
  add: (node: HTMLElement) => () => void
}

export const messageArrivalsKey = Symbol("message-arrivals")

// Token bindings mirror components/message-bubble.spec.json. One message: optional selection checkbox, avatar and
// author, a forwarded note and the quote of the message it answers, the bubble with its hover toolbar, the reactions,
// and a footer with the time, edited, pinned, the delivery status and a retry. Messages arrive with a short fade and
// rise (the rise only with motion allowed). In selection mode the whole row toggles its checkbox and a picked row takes
// the muted accent fill.
export const messageBubbleRootClassName = cn(
  "group/message relative flex w-full min-w-0 items-start gap-sm font-sans data-[side=end]:flex-row-reverse",
  "transition-[translate,opacity,background-color] duration-medium ease-enter not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:translate-y-2",
  // A message that continues the one above from the same author sits closer to it.
  "data-grouped:-mt-sm",
  // select-none: a Shift press picks a range of messages, not a range of text.
  "data-selectable:cursor-pointer data-selectable:rounded-container data-selectable:px-sm data-selectable:py-xs data-selectable:select-none",
  "data-selected:bg-accent-muted",
)
// The checkbox sits at the start edge of every row, the reader's own messages included.
export const messageBubbleSelectClassName =
  "flex h-lh shrink-0 items-center self-center text-sm group-data-[side=end]/message:order-last group-data-[side=end]/message:me-auto"
// The avatar column keeps its width on grouped messages, so their bubbles line up under the first one.
export const messageBubbleAvatarClassName = "flex w-8 shrink-0 justify-center"
export const messageBubbleBodyClassName =
  "flex min-w-0 max-w-[80%] flex-col items-start gap-xs group-data-[side=end]/message:items-end group-data-[variant=plain]/message:max-w-none group-data-[variant=plain]/message:flex-1"
export const messageBubbleAuthorClassName = "text-xs font-medium text-text-secondary"
export const messageBubbleForwardedClassName = "inline-flex items-center gap-2xs text-xs text-text-tertiary [&_svg]:text-icon-secondary"
export const messageBubbleReplyClassName = cn(
  "flex max-w-full min-w-0 flex-col items-start gap-2xs rounded-inner border-s border-border-strong ps-sm pe-xs text-start text-xs"
)
export const messageBubbleReplyButtonClassName =
  "relative transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed outline-hidden focus-visible:focus-ring"
export const messageBubbleReplyAuthorClassName = "max-w-full truncate font-medium text-text-secondary"
export const messageBubbleReplyTextClassName = "max-w-full truncate text-text-tertiary"
export const messageBubbleBubbleClassName = "relative flex min-w-0 max-w-full flex-col group-data-[side=end]/message:items-end"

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
  },
)

export const messageBubbleContentVariants = (...args: Parameters<typeof messageBubbleContentCva>) =>
  cn(messageBubbleContentCva(...args))

// The hover toolbar floats over the top edge of the bubble, at its outer corner, overlapping it a little so the pointer
// can travel from one to the other. It shows on hover, while anything in the message has focus, while a menu of it is
// open, and after a tap on a touch screen; otherwise it is see-through, because the pointer must pass to the message.
export const messageBubbleToolbarClassName = cn(
  "absolute bottom-full end-0 -mb-sm group-data-[side=end]/message:end-auto group-data-[side=end]/message:start-0",
  "pointer-events-none opacity-0 transition-opacity duration-fast ease-standard",
  "group-hover/message:pointer-events-auto group-hover/message:opacity-100",
  "group-focus-within/message:pointer-events-auto group-focus-within/message:opacity-100",
  "group-data-active/message:pointer-events-auto group-data-active/message:opacity-100",
  "has-data-[state=open]:pointer-events-auto has-data-[state=open]:opacity-100",
)
export const messageBubbleReactionsClassName = "flex flex-wrap gap-xs"
// A reaction chip: 24px tall with a 44px touch target, pressed when the reader reacted, in the muted accent fill.
export const messageBubbleReactionClassName = cn(
  "relative inline-flex h-inline-md items-center gap-xs rounded-full border border-border bg-background-surface px-sm text-xs font-medium text-text-secondary tabular-nums",
  "aria-pressed:border-transparent aria-pressed:bg-accent-muted aria-pressed:text-text-on-muted",
  "data-reacted:border-transparent data-reacted:bg-accent-muted data-reacted:text-text-on-muted"
)
export const messageBubbleReactionButtonClassName = cn(
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring"
)
export const messageBubbleFooterClassName = "flex flex-wrap items-center gap-sm text-xs text-text-tertiary"
// The status icon is 12px, the size of the footer text, as in Badge. Seen takes the accent icon color, so it reads
// apart from delivered; a failed message says so in words, in danger.
export const messageBubbleStatusClassName = cn(
  "inline-flex items-center gap-2xs [&_svg]:text-icon-secondary [&_svg]:transition-[color] [&_svg]:duration-fast [&_svg]:ease-standard",
  "data-[status=read]:[&_svg]:text-icon-accent",
  "data-[status=failed]:text-text-danger data-[status=failed]:[&_svg]:text-text-danger"
)
export const messageBubbleFailedClassName = "transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0"
export const messageBubblePinnedClassName = "inline-flex items-center [&_svg]:text-icon-secondary"
export const messageBubbleRetryClassName = cn(
  "relative font-medium text-text-primary underline",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "rounded-inner outline-hidden focus-visible:focus-ring"
)
export const messageBubbleActionsClassName = "flex items-center gap-2xs"

export const defaultMessageBubbleLabels: Required<MessageBubbleLabels> = {
  sending: "Sending",
  sent: "Sent",
  delivered: "Delivered",
  read: "Seen",
  failed: "Not sent",
  retry: "Retry",
  edited: "Edited",
  pinned: "Pinned",
  forwarded: "Forwarded",
  replyTo: "Reply to",
  select: "Select message",
  reaction: (emoji, count) => `${emoji} ${count}`,
}

// A press on these belongs to them, not to the row: a tap does not open the toolbar, a click does not toggle selection.
export const MESSAGE_BUBBLE_OWN_PRESS = "button, a, input, textarea, select, label, [role='button'], [role='checkbox']"

// Other attributes go on the row.
export type MessageBubbleProps = Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & {
  /** Identifies the message for selection in a MessageList. */
  value?: string
  /** start for messages from others, end for the reader's own. */
  side?: "start" | "end"
  variant?: "default" | "accent" | "plain"
  /** The sender's name above the bubble. Hidden on a grouped message, but still read. */
  author?: string | Snippet
  /** An Avatar beside the bubble, at the outer edge. Pass alt="" when author names the sender. */
  avatar?: Snippet
  /** The time as shown: "10:42". */
  time?: string | Snippet
  /** The machine-readable time for the time element: "2026-10-23T10:42". */
  dateTime?: string
  status?: MessageStatus
  /** With status failed: shows a Retry button that calls it. */
  onRetry?: () => void
  /** The message was changed after it was sent. */
  edited?: boolean
  /** The message is pinned in the conversation. */
  pinned?: boolean
  /** The message was forwarded from another conversation. */
  forwarded?: boolean
  /** The message this one answers, quoted above the bubble. */
  replyTo?: MessageReply
  /** Reactions under the bubble, as chips with counts. */
  reactions?: readonly MessageReaction[]
  /** Makes each reaction chip a toggle button: adds or removes the reader's reaction. */
  onReactionToggle?: (emoji: string) => void
  /** Shown over the bubble on hover, focus or a tap: a MessageActions. */
  toolbar?: Snippet
  /** Controls in the footer, such as a Copy button. */
  actions?: Snippet
  /** Continues the message above from the same author: no name or avatar, and a smaller gap. */
  grouped?: boolean
  labels?: MessageBubbleLabels
  class?: ClassValue
  children?: Snippet
}
