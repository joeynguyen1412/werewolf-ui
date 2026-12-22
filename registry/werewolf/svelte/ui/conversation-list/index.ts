import type { Snippet } from "svelte"
import type { ClassValue, HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as ConversationList } from "./ConversationList.svelte"
export { default as ConversationListItem } from "./ConversationListItem.svelte"

export type ConversationListLabels = {
  /** Read after a conversation with unread messages. count is undefined for an unread dot. Default "3 unread messages", "Unread". */
  unread?: (count: number | undefined) => string
  /** Shown instead of the last message while someone types, when typing is true. Default "Typing". */
  typing?: string
}

// Token bindings mirror components/conversation-list.spec.json. A named navigation list of conversations, such as
// the column beside a chat. Each row is a link: avatar, name and time on the first line, the last message and the
// unread count on the second. The open conversation takes the Sidebar's muted accent fill; an unread one steps its
// name up to semibold and its last message up to primary text.
export const conversationListRootClassName = "flex min-w-0 flex-col font-sans"
export const conversationListListClassName = "flex list-none flex-col gap-2xs p-0"
export const conversationListItemClassName = cn(
  "relative flex w-full min-w-0 items-start gap-md rounded-item px-md py-sm text-start",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
  "data-current:bg-accent-muted",
)
export const conversationListAvatarClassName = "flex shrink-0"
export const conversationListMainClassName = "flex min-w-0 flex-1 flex-col gap-2xs"
export const conversationListRowClassName = "flex min-w-0 items-center gap-sm"
export const conversationListTitleClassName =
  "min-w-0 flex-1 truncate text-sm font-medium text-text-primary in-data-current:text-text-on-muted in-data-unread:font-semibold"
export const conversationListTimeClassName = "shrink-0 text-xs text-text-tertiary tabular-nums"
export const conversationListPreviewClassName = "min-w-0 flex-1 truncate text-sm text-text-secondary in-data-unread:text-text-primary"
// While someone types, the last message gives way to three pulsing dots and the words, in secondary text.
export const conversationListTypingClassName = "flex min-w-0 flex-1 items-center gap-xs text-sm text-text-secondary"
export const conversationListTypingDotClassName = "size-1 shrink-0 rounded-full bg-current motion-safe:animate-pulse"
export const conversationListTypingDotDelays = [
  "",
  "[animation-delay:calc(var(--duration-loop)*0.15)]",
  "[animation-delay:calc(var(--duration-loop)*0.3)]",
]
// The count is a solid accent pill, so its number takes the on-accent text (AGENTS.md, unread counts).
export const conversationListUnreadClassName =
  "inline-flex h-inline-sm min-w-inline-sm shrink-0 items-center justify-center rounded-full bg-accent px-xs text-xs font-medium text-text-on-accent tabular-nums"
export const conversationListDotClassName = "size-2 shrink-0 rounded-full bg-accent"

export const defaultConversationListUnread = (count: number | undefined) =>
  count === undefined ? "Unread" : count === 1 ? "1 unread message" : `${count} unread messages`

export type ConversationListContext = { readonly unread: (count: number | undefined) => string; readonly typing: string }
export const conversationListKey = Symbol("conversation-list")

export type ConversationListProps = {
  /** Names the navigation landmark: "Conversations". */
  label: string
  labels?: ConversationListLabels
  class?: ClassValue
  /** ConversationListItems. Each one sits in its own list item. */
  children?: Snippet
} & Omit<HTMLAttributes<HTMLElement>, "class" | "children">

export type ConversationListItemProps = {
  /** The person, group or agent: "Linh Tran". */
  title: string | Snippet
  /** The last message, on one line. */
  preview?: string | Snippet
  /** When the last message came, as shown: "10:42", "Mon". */
  time?: string | Snippet
  /** The machine-readable time: "2026-10-23T10:42". */
  dateTime?: string
  /** An Avatar at the start. Pass alt="" when title names the same person. */
  avatar?: Snippet
  /** The number of unread messages, or true for an unread dot. 0 or false: read. */
  unread?: number | boolean
  /** Someone is typing in this conversation: the last message gives way to dots and the words. A string replaces the words: "Linh is typing". */
  typing?: boolean | string
  /** The open conversation: aria-current="page" and the muted accent fill. */
  active?: boolean
  /** With it the row is a link; without it a button. */
  href?: string
  class?: ClassValue
} & Omit<HTMLAnchorAttributes, "title" | "class" | "children" | "href">
