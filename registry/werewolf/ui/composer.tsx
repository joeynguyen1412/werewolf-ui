"use client"

import * as React from "react"
import { IconArrowBackUp, IconPlayerStop, IconSend, IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Reveal } from "@/registry/werewolf/lib/reveal"
import { MarkSwap } from "@/registry/werewolf/lib/mark-swap"
import { useAgentField } from "@/registry/werewolf/lib/agent-control"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasTextareaFocusClassName,
} from "@/registry/werewolf/lib/field-surface"
import { Button } from "@/registry/werewolf/ui/button"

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
  "data-disabled:cursor-not-allowed data-disabled:border-dashed data-disabled:border-border-strong data-disabled:bg-transparent data-disabled:shadow-none data-disabled:text-text-disabled"
)
export const composerAttachmentsClassName = "flex flex-wrap gap-sm"
export const composerInputClassName = cn(
  "w-full min-w-0 resize-none bg-transparent p-0",
  "font-sans text-input leading-(--body-leading) text-text-primary",
  "outline-hidden placeholder:text-text-secondary",
  "disabled:cursor-not-allowed in-data-disabled:text-text-disabled in-data-disabled:placeholder:text-text-disabled"
)
export const composerToolbarClassName = "flex items-center gap-sm"
export const composerActionsClassName = "flex min-w-0 flex-1 items-center gap-2xs"
// The message being answered, above everything else in the box: the quote edge of MessageBubble's reply, the author
// and one line of the message, and a button that cancels the reply.
export const composerReplyClassName = cn(
  "flex min-w-0 items-center gap-sm border-s border-border-strong ps-sm text-xs [&>svg]:text-icon-secondary"
)
// The reply and the attachments open their own space above the text.
export const composerRevealClassName = "-mb-sm *:pb-sm"
export const composerReplyAuthorClassName = "truncate font-medium text-text-secondary"
export const composerReplyTextClassName = "truncate text-text-tertiary"

const DEFAULT_LABELS: Required<ComposerLabels> = { send: "Send", stop: "Stop", replyingTo: "Replying to", cancelReply: "Cancel reply" }

export type ComposerProps = Omit<React.ComponentPropsWithoutRef<"form">, "onSubmit" | "defaultValue" | "onChange"> & {
  /** Names the text field for screen readers: "Message". */
  label: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** An uncontrolled composer clears itself after it. */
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
  /** Tools at the start of the toolbar, such as an attach button. Use ghost icon Buttons in size sm. */
  actions?: React.ReactNode
  /** AttachmentPreview tiles above the text. */
  attachments?: React.ReactNode
  /** The message being answered, shown in a bar above the text. */
  replyTo?: { author: React.ReactNode; text: React.ReactNode }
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
  autoFocus?: boolean
  labels?: ComposerLabels
}

function Composer({
  label,
  value,
  defaultValue = "",
  onValueChange,
  onSubmit,
  placeholder,
  canSubmit,
  pending = false,
  onStop,
  disabled = false,
  maxRows = 8,
  submitOnEnter = true,
  actions,
  attachments,
  replyTo,
  onCancelReply,
  onTypingChange,
  typingTimeout = 3000,
  name,
  autoFocus,
  labels,
  className,
  ...props
}: ComposerProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const attachmentsRef = React.useRef<HTMLDivElement>(null)
  const replyId = React.useId()
  const [inner, setInner] = React.useState(defaultValue)
  const text = value ?? inner
  const words = { ...DEFAULT_LABELS, ...labels }
  const sendable = !disabled && !pending && (canSubmit ?? text.trim().length > 0)
  const stoppable = pending && onStop !== undefined && !disabled
  // The text types in like a person's; the Send and Stop Buttons are listed on their own, Send as a submit.
  useAgentField(textareaRef, { kind: "composer", extra: () => ({ canSend: sendable, ...(pending ? { pending: true } : {}) }) })

  // Typing is reported once when it starts and once when it stops, never on every key.
  const typingRef = React.useRef(false)
  const typingTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const onTypingRef = React.useRef(onTypingChange)
  onTypingRef.current = onTypingChange
  const stopTyping = React.useCallback(() => {
    clearTimeout(typingTimer.current)
    if (!typingRef.current) return
    typingRef.current = false
    onTypingRef.current?.(false)
  }, [])
  const keepTyping = (next: string) => {
    if (!next.trim()) return stopTyping()
    if (!typingRef.current) {
      typingRef.current = true
      onTypingRef.current?.(true)
    }
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(stopTyping, typingTimeout)
  }
  React.useEffect(() => stopTyping, [stopTyping])

  const setText = (next: string) => {
    if (value === undefined) setInner(next)
    onValueChange?.(next)
  }

  // Grows the field to its text, up to maxRows lines, then lets it scroll.
  const fit = React.useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    const lineHeight = Number.parseFloat(getComputedStyle(el).lineHeight)
    el.style.height = "auto"
    if (!Number.isFinite(lineHeight)) return
    const max = lineHeight * maxRows
    el.style.height = `${Math.min(el.scrollHeight, max)}px`
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden"
  }, [maxRows])

  React.useLayoutEffect(fit, [fit, text])

  // A new width rewraps the text, so the height is measured again.
  React.useEffect(() => {
    const el = textareaRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    let width = el.clientWidth
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      fit()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [fit])

  const send = () => {
    if (!sendable) return
    stopTyping()
    onSubmit?.(text)
    if (value === undefined) setInner("")
    textareaRef.current?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter that confirms an input method's composition (Vietnamese, Japanese, Chinese) never sends.
    if (!submitOnEnter || event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    send()
  }

  // The box is the visible field, so a press on its padding focuses the text. Tools keep their own presses.
  const onPointerDown = (event: React.PointerEvent<HTMLFormElement>) => {
    const target = event.target as Element
    if (disabled || attachmentsRef.current?.contains(target) || target.closest("button, a, input, textarea, select")) return
    event.preventDefault()
    textareaRef.current?.focus()
  }

  return (
    <form
      data-slot="composer"
      data-disabled={disabled || undefined}
      data-pending={pending || undefined}
      className={cn(composerRootClassName, className)}
      onPointerDown={onPointerDown}
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
      {...props}
    >
      <Reveal open={replyTo !== undefined} className={composerRevealClassName}>
        <div data-slot="composer-reply" className={composerReplyClassName}>
          <IconArrowBackUp size={16} aria-hidden="true" className="shrink-0" />
          <span id={replyId} className="flex min-w-0 flex-1 flex-col">
            <span data-slot="composer-reply-author" className={composerReplyAuthorClassName}>
              <span className="sr-only">{words.replyingTo} </span>
              {replyTo?.author}
            </span>
            <span data-slot="composer-reply-text" className={composerReplyTextClassName}>
              {replyTo?.text}
            </span>
          </span>
          {onCancelReply && (
            <Button
              size="sm"
              variant="ghost"
              iconOnly
              aria-label={words.cancelReply}
              onClick={() => {
                textareaRef.current?.focus()
                onCancelReply()
              }}
            >
              <IconX size={16} aria-hidden="true" />
            </Button>
          )}
        </div>
      </Reveal>
      <Reveal open={attachments !== undefined && attachments !== null && attachments !== false} className={composerRevealClassName}>
        <div ref={attachmentsRef} data-slot="composer-attachments" className={composerAttachmentsClassName}>
          {attachments}
        </div>
      </Reveal>
      <textarea
        ref={textareaRef}
        data-slot="composer-input"
        aria-label={label}
        // The field says which message it answers.
        aria-describedby={replyTo ? replyId : undefined}
        name={name}
        rows={1}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        enterKeyHint={submitOnEnter ? "send" : "enter"}
        onChange={(event) => {
          setText(event.target.value)
          keepTyping(event.target.value)
        }}
        onBlur={stopTyping}
        onKeyDown={onKeyDown}
        className={composerInputClassName}
      />
      <div data-slot="composer-toolbar" className={composerToolbarClassName}>
        <div data-slot="composer-actions" className={composerActionsClassName}>
          {actions}
        </div>
        {/* One button for both, so focus stays on it. aria-disabled, not disabled: it keeps its place in the tab order
            while there is nothing to send. */}
        <Button
          type={stoppable ? "button" : "submit"}
          size="sm"
          variant={stoppable ? "secondary" : "solid"}
          iconOnly
          aria-label={stoppable ? words.stop : words.send}
          aria-disabled={(!stoppable && !sendable) || undefined}
          disabled={disabled}
          onClick={(event) => {
            if (!stoppable) return
            // onStop can turn this into the submit button before the click ends; the press must not send.
            event.preventDefault()
            onStop?.()
          }}
        >
          <MarkSwap mark={stoppable ? "stop" : "send"}>
            {stoppable ? <IconPlayerStop size={16} aria-hidden="true" /> : <IconSend size={16} aria-hidden="true" />}
          </MarkSwap>
        </Button>
      </div>
    </form>
  )
}

export { Composer }
