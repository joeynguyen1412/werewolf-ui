import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

import type { AvatarProps } from "@/registry/werewolf/svelte/ui/avatar"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as MessageList } from "./MessageList.svelte"

export type MessageListLabels = {
  /** The name of the button that scrolls back to the newest message. Default "Jump to latest". */
  jumpToLatest?: string
  /** Announced as the selection changes. Default "2 selected". */
  selected?: (count: number) => string
  /**
   * The words for who is typing, read once and shown beside the dots when names are known. names is empty when typing
   * is on without typingUsers. Defaults: "Typing", "Linh is typing", "Linh and An are typing", "Linh, An and Minh are
   * typing", "Linh, An and 2 others are typing".
   */
  typing?: (names: string[]) => string
}

/** Someone writing a reply right now. */
export type MessageListTypingUser = {
  name: string
  /** The props of their Avatar, with alt "" since the name is in the words. With two people or more they overlap in an AvatarStack. */
  avatar?: AvatarProps
}

export const defaultMessageListTyping = (names: string[]) => {
  if (names.length === 0) return "Typing"
  if (names.length === 1) return `${names[0]} is typing`
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing`
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]} are typing`
  return `${names[0]}, ${names[1]} and ${names.length - 2} others are typing`
}

// Token bindings mirror components/message-list.spec.json. The scrolling log of a conversation. It opens at the
// newest message and follows new ones while the reader is at the end; once they scroll up it stays put and offers a
// button back down. The typing indicator sits after the last message; its words go to a separate status region.
export const messageListRootClassName = "relative flex min-h-0 flex-col font-sans"
// The jump scrolls smoothly with motion allowed (scroll-smooth); following new messages always jumps at once.
export const messageListViewportClassName =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-container outline-hidden focus-visible:focus-ring motion-safe:scroll-smooth"
export const messageListContentClassName = "flex flex-col gap-md p-md"
// Three dots in a neutral bubble that pulse one after the other on the duration-loop cycle; they hold still under
// reduced motion. The bubble fades in like a message.
export const messageListTypingClassName =
  "flex items-start gap-sm transition-opacity duration-medium ease-enter not-data-initial:starting:opacity-0"
export const messageListTypingMainClassName = "flex min-w-0 items-center gap-sm"
// The dots sit in a neutral bubble like a message from a person; plain drops the bubble, like an assistant's reply.
export const messageListTypingBubbleClassName = cn(
  "flex h-lh box-content shrink-0 items-center gap-xs rounded-container border border-border bg-background-surface px-md py-sm text-sm text-icon-secondary",
  "data-[variant=plain]:border-transparent data-[variant=plain]:bg-transparent data-[variant=plain]:px-0",
)
// Who is typing, in words, beside the dots. Drawn only: the status region reads the same words.
export const messageListTypingTextClassName = "min-w-0 truncate text-xs text-text-secondary"
export const messageListDotClassName = "size-1.5 rounded-full bg-current motion-safe:animate-pulse"
// The delays split the loop in three, so the pulse runs left to right whatever the cycle is.
export const messageListDotDelays = ["", "[animation-delay:calc(var(--duration-loop)*0.15)]", "[animation-delay:calc(var(--duration-loop)*0.3)]"]
export const messageListJumpClassName =
  "absolute bottom-md left-1/2 -translate-x-1/2 transition-opacity duration-fast ease-standard data-hidden:pointer-events-none data-hidden:opacity-0"

// How close to the end, in px, still counts as reading the newest message.
export const MESSAGE_LIST_AT_END = 32

export const defaultMessageListLabels: Required<MessageListLabels> = {
  jumpToLatest: "Jump to latest",
  selected: (count) => `${count} selected`,
  typing: defaultMessageListTyping,
}

// Other attributes go on the outer box.
export type MessageListProps = Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "role"> & {
  /** Names the log for screen readers: "Messages with Linh". */
  label: string
  /** Shows the typing indicator after the last message and says who is typing once. */
  typing?: boolean
  /** The people typing right now. Any entry turns typing on, names them beside the dots and shows their avatars. */
  typingUsers?: readonly MessageListTypingUser[]
  /** The words for who is typing, instead of the ones built from typingUsers: "Linh is typing". */
  typingLabel?: string
  /** An Avatar beside the typing indicator, so it lines up with the messages from that person. */
  typingAvatar?: Snippet
  /** default draws the dots in a neutral bubble, plain without one, for an assistant that writes plain replies. */
  typingVariant?: "default" | "plain"
  /** Follows new messages while the reader is at the end. */
  stickToBottom?: boolean
  /** Shows a checkbox on every MessageBubble with a value; a press on a message picks it, Shift picks a range. Escape leaves it. Bind it with bind:selectionMode. */
  selectionMode?: boolean
  onSelectionModeChange?: (selectionMode: boolean) => void
  /** Values of the picked messages, with bind:selected. */
  selected?: string[]
  /** Values picked at first render, when nothing binds selected. */
  defaultSelected?: readonly string[]
  onSelectedChange?: (selected: string[]) => void
  labels?: MessageListLabels
  class?: ClassValue
  children?: Snippet
}
