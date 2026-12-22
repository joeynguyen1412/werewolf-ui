import type { Snippet } from "svelte"
import type { ClassValue, HTMLFormAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasTextareaFocusClassName,
} from "@/registry/werewolf/lib/field-surface"

export { default as Composer } from "./Composer.svelte"

export type ComposerLabels = {
  /** The name of the send button. Default "Send". */
  send?: string
  /** The name of the button that stops a reply while pending. Default "Stop". */
  stop?: string
  replyingTo?: string
  /** The name of the button that closes the reply bar. Default "Cancel reply". */
  cancelReply?: string
}

// Token bindings mirror components/composer.spec.json. The field where a message is written: Textarea's raised field
// box around attachments, a text field that grows with its text up to maxRows, and a toolbar with your tools at the
// start and the send button at the end. The box shows the field focus halo only while the text field has focus, so
// a focused tool keeps just its own ring.
export const composerRootClassName = cn(
  "flex w-full min-w-0 cursor-text flex-col gap-sm font-sans",
  "rounded-container px-md py-sm",
  fieldSurfaceClassName,
  "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  fieldHoverClassName,
  fieldHasTextareaFocusClassName,
  "data-disabled:cursor-not-allowed data-disabled:border-dashed data-disabled:border-border-strong data-disabled:bg-transparent data-disabled:shadow-none data-disabled:text-text-disabled",
)
export const composerAttachmentsClassName = "flex flex-wrap gap-sm"
export const composerInputClassName = cn(
  "w-full min-w-0 resize-none bg-transparent p-0",
  "font-sans text-input leading-(--body-leading) text-text-primary",
  "outline-hidden placeholder:text-text-secondary",
  "disabled:cursor-not-allowed in-data-disabled:text-text-disabled in-data-disabled:placeholder:text-text-disabled",
)
export const composerToolbarClassName = "flex items-center gap-sm"
export const composerActionsClassName = "flex min-w-0 flex-1 items-center gap-2xs"
// The message being answered, above everything else in the box: the quote edge of MessageBubble's reply, the author
// and one line of the message, and a button that cancels the reply.
export const composerReplyClassName = cn(
  "flex min-w-0 items-center gap-sm border-s border-border-strong ps-sm text-xs [&>svg]:text-icon-secondary",
)
// The reply and the attachments open their own space above the text.
export const composerRevealClassName = "-mb-sm *:pb-sm"
export const composerReplyAuthorClassName = "truncate font-medium text-text-secondary"
export const composerReplyTextClassName = "truncate text-text-tertiary"

export const defaultComposerLabels: Required<ComposerLabels> = { send: "Send", stop: "Stop", replyingTo: "Replying to", cancelReply: "Cancel reply" }

// actions takes the tools at the start of the toolbar (ghost icon Buttons in size sm); attachments takes
// AttachmentPreview tiles above the text. Other attributes go on the form.
export type ComposerProps = Omit<HTMLFormAttributes, "onsubmit" | "class" | "children"> & {
  /** Names the text field for screen readers: "Message". */
  label: string
  /** The text, with bind:value. It clears after a send. */
  value?: string
  /** The text at first, when nothing binds value. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Called with the text when the message is sent, after the field has cleared. */
  onSubmit?: (value: string) => void
  placeholder?: string
  /** Whether the message can be sent. Default: the text is not blank. Pass true to send attachments without text. */
  canSubmit?: boolean
  /** A reply is on its way: nothing can be sent, and with onStop the send button becomes a stop button. */
  pending?: boolean
  onStop?: () => void
  disabled?: boolean
  /** The text field grows with its text up to this many lines, then scrolls. */
  maxRows?: number
  /** Enter sends and Shift+Enter starts a new line. With false, Enter starts a new line and only the button sends. */
  submitOnEnter?: boolean
  actions?: Snippet
  attachments?: Snippet
  /** The message being answered, shown in a bar above the text. */
  replyTo?: { author: string | Snippet; text: string | Snippet }
  /** Shows a button in the reply bar that cancels the reply. */
  onCancelReply?: () => void
  /**
   * Called with true when the reader starts typing and false once they stop: after typingTimeout without a key, when
   * the text is cleared or sent, when the field loses focus, and on unmount. Send it to the others in the conversation.
   */
  onTypingChange?: (typing: boolean) => void
  /** How long without typing, in ms, before onTypingChange(false). */
  typingTimeout?: number
  /** The name of the text field in a submitted form. */
  name?: string
  autofocus?: boolean
  labels?: ComposerLabels
  class?: ClassValue
}
