import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"
import type { EmojiPickerLabels } from "@/registry/werewolf/svelte/ui/emoji-picker"

export { default as MessageActions } from "./MessageActions.svelte"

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
  "rounded-element bg-background-raised p-2xs shadow-med ring-1 ring-border",
)
export const messageActionsPopoverClassName = "w-auto p-sm"
export const messageActionsQuickClassName = "flex items-center gap-2xs"
export const messageActionsReactionClassName = cn(
  "inline-flex size-element-md items-center justify-center rounded-element text-xl leading-none select-none",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
)

export const defaultMessageActionsLabels: Required<Omit<MessageActionsLabels, "emojiPicker">> = {
  toolbar: "Message actions",
  react: "React",
  reply: "Reply",
  forward: "Forward",
  pin: "Pin",
  select: "Select",
  moreReactions: "More reactions",
  quickReactions: "Quick reactions",
}

// children takes more controls after the built-in ones, such as a DropdownMenu with Copy, Edit and Delete:
// ghost icon Buttons in size sm. Each built-in button shows when its callback is given: onReact, onReply,
// onForward, onPinnedChange and onSelect.
export type MessageActionsProps = {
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
  class?: ClassValue
  /** More controls after the built-in ones, such as a DropdownMenu with Copy, Edit and Delete. */
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "onselect">
