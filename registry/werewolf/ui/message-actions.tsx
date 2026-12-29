"use client"

import * as React from "react"
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconCheckbox,
  IconMoodSmile,
  IconPin,
  IconPinFilled,
  IconPlus,
} from "@tabler/icons-react"

import { EMOJI_CATEGORIES, QUICK_REACTIONS } from "@/registry/werewolf/lib/emoji-data"
import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { EmojiPicker, type EmojiPickerLabels } from "@/registry/werewolf/ui/emoji-picker"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/ui/tooltip"

export type MessageActionsLabels = {
  /** Names the toolbar. Default "Message actions". */
  toolbar?: string
  /** Default "React". */
  react?: string
  /** Default "Reply". */
  reply?: string
  /** Default "Forward". */
  forward?: string
  /** A toggle: aria-pressed says whether the message is pinned. Default "Pin". */
  pin?: string
  /** Starts selection mode with this message picked. Default "Select". */
  select?: string
  moreReactions?: string
  /** Names the row of quick reactions. Default "Quick reactions". */
  quickReactions?: string
  /** Labels of the EmojiPicker inside. */
  emojiPicker?: EmojiPickerLabels
}

// Token bindings mirror components/message-actions.spec.json. The toolbar a message shows on hover, focus or a tap:
// React, Reply, Forward, Pin and Select as ghost icon Buttons in size sm, each named by a Tooltip, then your own
// controls (such as a More menu). It floats on the raised fill with a ring and shadow-med. React opens a Popover with
// the quick reactions and a button that opens the full EmojiPicker. One button is in the tab order; the arrow keys move
// along the toolbar.
export const messageActionsRootClassName = cn(
  "inline-flex items-center gap-2xs font-sans",
  "rounded-element bg-background-raised p-2xs shadow-med ring-1 ring-border"
)
export const messageActionsPopoverClassName = "w-auto p-sm"
export const messageActionsQuickClassName = "flex items-center gap-2xs"
export const messageActionsReactionClassName = cn(
  "inline-flex size-element-md items-center justify-center rounded-element text-xl leading-none select-none",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring"
)

const DEFAULT_LABELS: Required<Omit<MessageActionsLabels, "emojiPicker">> = {
  toolbar: "Message actions",
  react: "React",
  reply: "Reply",
  forward: "Forward",
  pin: "Pin",
  select: "Select",
  moreReactions: "More reactions",
  quickReactions: "Quick reactions",
}

const NAMES = new Map(EMOJI_CATEGORIES.flatMap((category) => category.emojis.map((emoji) => [emoji.emoji, emoji.name] as const)))

export type MessageActionsProps = Omit<React.ComponentPropsWithoutRef<"div">, "onSelect"> & {
  /** Shows React, and is called with the emoji picked. */
  onReact?: (emoji: string) => void
  /** The reactions offered first, before the full picker. */
  quickReactions?: readonly string[]
  /** Emoji shown first in the full picker, such as the reader's most used. */
  frequentEmoji?: readonly string[]
  /** Shows Reply. Put the message in the Composer's replyTo. */
  onReply?: () => void
  /** Shows Forward. */
  onForward?: () => void
  /** Whether the message is pinned. Pin is pressed while it is. */
  pinned?: boolean
  /** Shows Pin, and is called with the new pinned state. */
  onPinnedChange?: (pinned: boolean) => void
  /** Shows Select. Turn on selection mode in the MessageList with this message picked. */
  onSelect?: () => void
  labels?: MessageActionsLabels
  /** More controls after the built-in ones, such as a DropdownMenu with Copy, Edit and Delete. Ghost icon Buttons in size sm. */
  children?: React.ReactNode
}

function MessageActions({
  onReact,
  quickReactions = QUICK_REACTIONS,
  frequentEmoji,
  onReply,
  onForward,
  pinned = false,
  onPinnedChange,
  onSelect,
  labels,
  className,
  children,
  onKeyDown,
  onFocus,
  ...props
}: MessageActionsProps) {
  const words = { ...DEFAULT_LABELS, ...labels }
  const rootRef = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(false)
  const [expanded, setExpanded] = React.useState(false)

  const buttons = () => [...(rootRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])].filter((button) => !button.disabled)

  // One tab stop: the button that last had focus, the first one at the start or once that one is gone.
  const current = React.useRef<HTMLButtonElement | null>(null)
  const rove = (next: HTMLButtonElement | undefined) => {
    current.current = next ?? null
    for (const button of buttons()) button.tabIndex = button === next ? 0 : -1
  }
  React.useEffect(() => {
    const all = buttons()
    rove(current.current && all.includes(current.current) ? current.current : all[0])
  })

  const react = (emoji: string) => {
    onReact?.(emoji)
    setOpen(false)
    setExpanded(false)
  }

  const action = (label: string, icon: React.ReactNode, onClick: () => void, pressed?: boolean) => (
    <Tooltip content={label}>
      <Button size="sm" variant="ghost" iconOnly aria-label={label} aria-pressed={pressed} onClick={onClick}>
        {icon}
      </Button>
    </Tooltip>
  )

  return (
    <TooltipGroup>
      <div
        ref={rootRef}
        data-slot="message-actions"
        data-state={open ? "open" : undefined}
        role="toolbar"
        aria-label={words.toolbar}
        className={cn(messageActionsRootClassName, className)}
        onFocus={(event) => {
          onFocus?.(event)
          if (event.target instanceof HTMLButtonElement && rootRef.current?.contains(event.target)) rove(event.target)
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          const all = buttons()
          const index = all.indexOf(event.target as HTMLButtonElement)
          if (index < 0) return
          const rtl = (getComputedStyle(event.currentTarget).direction || event.currentTarget.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")) === "rtl"
          const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[event.key]
          const next = step !== undefined ? (index + step + all.length) % all.length : event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : -1
          if (next < 0) return
          event.preventDefault()
          all[next].focus()
        }}
        {...props}
      >
        {onReact && (
          <Popover
            open={open}
            onOpenChange={(next) => {
              setOpen(next)
              if (!next) setExpanded(false)
            }}
          >
            <Tooltip content={words.react}>
              <PopoverTrigger asChild>
                <Button size="sm" variant="ghost" iconOnly aria-label={words.react}>
                  <IconMoodSmile size={16} aria-hidden="true" />
                </Button>
              </PopoverTrigger>
            </Tooltip>
            <PopoverContent data-slot="message-actions-popover" side="top" align="center" className={messageActionsPopoverClassName}>
              {expanded ? (
                <EmojiPicker autoFocus frequent={frequentEmoji ?? quickReactions} onEmojiSelect={react} labels={labels?.emojiPicker} />
              ) : (
                <div data-slot="message-actions-quick" role="group" aria-label={words.quickReactions} className={messageActionsQuickClassName}>
                  {quickReactions.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      data-slot="message-actions-reaction"
                      aria-label={NAMES.get(emoji) ?? emoji}
                      className={messageActionsReactionClassName}
                      onClick={() => react(emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                  <Button size="sm" variant="ghost" iconOnly aria-label={words.moreReactions} onClick={() => setExpanded(true)}>
                    <IconPlus size={16} aria-hidden="true" />
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
        )}
        {onReply && action(words.reply, <IconArrowBackUp size={16} aria-hidden="true" />, onReply)}
        {onForward && action(words.forward, <IconArrowForwardUp size={16} aria-hidden="true" />, onForward)}
        {onPinnedChange &&
          action(
            words.pin,
            // Both pins stay mounted in one cell and cross-fade, so the mark changes in place (DESIGN.md 11).
            <span aria-hidden="true" className="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
              <IconPin size={16} className={cn(pinned && "opacity-0")} />
              <IconPinFilled size={16} className={cn(!pinned && "opacity-0")} />
            </span>,
            () => onPinnedChange(!pinned),
            pinned
          )}
        {onSelect && action(words.select, <IconCheckbox size={16} aria-hidden="true" />, onSelect)}
        {children}
      </div>
    </TooltipGroup>
  )
}

export { MessageActions }
