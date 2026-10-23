"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"

import { cn } from "@/registry/werewolf/lib/utils"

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
  "relative flex w-full min-w-0 items-start gap-md rounded-element px-md py-sm text-start",
  "transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
  "data-current:bg-accent-muted"
)
export const conversationListAvatarClassName = "flex shrink-0"
export const conversationListMainClassName = "flex min-w-0 flex-1 flex-col gap-2xs"
export const conversationListRowClassName = "flex min-w-0 items-center gap-sm"
export const conversationListTitleClassName =
  "min-w-0 flex-1 truncate text-sm font-medium text-text-primary in-data-current:text-text-on-muted in-data-unread:font-semibold"
export const conversationListTimeClassName = "shrink-0 text-xs text-text-tertiary tabular-nums"
export const conversationListPreviewClassName = "min-w-0 flex-1 truncate text-sm text-text-secondary in-data-unread:text-text-primary"
// While someone types, the last message gives way to three pulsing dots and the words, in the accent text color
// (solved for both the surface and the open row's muted fill).
export const conversationListTypingClassName = "flex min-w-0 flex-1 items-center gap-xs text-sm text-text-accent"
export const conversationListTypingDotClassName = "size-1 shrink-0 rounded-full bg-current motion-safe:animate-pulse"
const TYPING_DOT_DELAYS = ["", "[animation-delay:calc(var(--duration-loop)*0.15)]", "[animation-delay:calc(var(--duration-loop)*0.3)]"]
// The count is a solid accent pill, so its number takes the on-accent text (AGENTS.md, unread counts).
export const conversationListUnreadClassName =
  "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-xs text-xs font-medium text-text-on-accent tabular-nums"
export const conversationListDotClassName = "size-2 shrink-0 rounded-full bg-accent"

const defaultUnread = (count: number | undefined) =>
  count === undefined ? "Unread" : count === 1 ? "1 unread message" : `${count} unread messages`

const ConversationListContext = React.createContext<Required<ConversationListLabels>>({ unread: defaultUnread, typing: "Typing" })

export type ConversationListProps = React.ComponentPropsWithoutRef<"nav"> & {
  /** Names the navigation landmark: "Conversations". */
  label: string
  labels?: ConversationListLabels
}

function ConversationList({ label, labels, className, children, ...props }: ConversationListProps) {
  const words = React.useMemo(
    () => ({ unread: labels?.unread ?? defaultUnread, typing: labels?.typing ?? "Typing" }),
    [labels?.unread, labels?.typing]
  )
  return (
    <ConversationListContext.Provider value={words}>
      <nav data-slot="conversation-list" aria-label={label} className={cn(conversationListRootClassName, className)} {...props}>
        <ul data-slot="conversation-list-list" className={conversationListListClassName}>
          {React.Children.map(children, (child) =>
            child === null || child === undefined || typeof child === "boolean" ? null : <li className="flex">{child}</li>
          )}
        </ul>
      </nav>
    </ConversationListContext.Provider>
  )
}

export type ConversationListItemProps = Omit<React.ComponentPropsWithoutRef<"a">, "title" | "children"> & {
  /** The person, group or agent: "Linh Tran". */
  title: React.ReactNode
  /** The last message, on one line. */
  preview?: React.ReactNode
  /** When the last message came, as shown: "10:42", "Mon". */
  time?: React.ReactNode
  /** The machine-readable time: "2026-10-23T10:42". */
  dateTime?: string
  /** An Avatar at the start. Pass alt="" when title names the same person. */
  avatar?: React.ReactNode
  /** The number of unread messages, or true for an unread dot. 0 or false: read. */
  unread?: number | boolean
  /** Someone is typing in this conversation: the last message gives way to dots and the words. A string replaces the words: "Linh is typing". */
  typing?: boolean | string
  /** The open conversation: aria-current="page" and the muted accent fill. */
  active?: boolean
  /** With it the row is a link; without it a button. */
  href?: string
  /** For router links: the row's classes and content move onto its only child. */
  asChild?: boolean
  children?: React.ReactElement
}

function ConversationListItem({
  title,
  preview,
  time,
  dateTime,
  avatar,
  unread,
  typing = false,
  active = false,
  href,
  asChild = false,
  className,
  children,
  ...props
}: ConversationListItemProps) {
  const words = React.useContext(ConversationListContext)
  const count = typeof unread === "number" && unread > 0 ? unread : undefined
  const isUnread = count !== undefined || unread === true
  const Comp = (asChild ? Slot : href !== undefined ? "a" : "button") as React.ElementType

  const content = (
    <>
      {avatar !== undefined && (
        <span data-slot="conversation-list-avatar" className={conversationListAvatarClassName}>
          {avatar}
        </span>
      )}
      <span className={conversationListMainClassName}>
        <span className={conversationListRowClassName}>
          <span data-slot="conversation-list-title" className={conversationListTitleClassName}>
            {title}
          </span>
          {time !== undefined && (
            <time data-slot="conversation-list-time" dateTime={dateTime} className={conversationListTimeClassName}>
              {time}
            </time>
          )}
        </span>
        {(preview !== undefined || isUnread || typing !== false) && (
          <span className={conversationListRowClassName}>
            {typing !== false ? (
              <span data-slot="conversation-list-typing" className={conversationListTypingClassName}>
                <span aria-hidden="true" className="flex items-center gap-2xs">
                  {TYPING_DOT_DELAYS.map((delay, index) => (
                    <span key={index} className={cn(conversationListTypingDotClassName, delay)} />
                  ))}
                </span>
                <span className="truncate">{typeof typing === "string" ? typing : words.typing}</span>
              </span>
            ) : (
              <span data-slot="conversation-list-preview" className={conversationListPreviewClassName}>
                {preview}
              </span>
            )}
            {isUnread && (
              <>
                <span
                  data-slot="conversation-list-unread"
                  aria-hidden="true"
                  className={count !== undefined ? conversationListUnreadClassName : conversationListDotClassName}
                >
                  {count !== undefined ? (count > 99 ? "99+" : count) : null}
                </span>
                <span className="sr-only">, {words.unread(count)}</span>
              </>
            )}
          </span>
        )}
      </span>
    </>
  )

  return (
    <Comp
      data-slot="conversation-list-item"
      data-current={active || undefined}
      data-unread={isUnread || undefined}
      data-typing={typing !== false || undefined}
      aria-current={active ? "page" : undefined}
      href={asChild ? undefined : href}
      type={!asChild && href === undefined ? "button" : undefined}
      className={cn(conversationListItemClassName, className)}
      {...props}
    >
      {asChild && children ? React.cloneElement(children, {}, content) : content}
    </Comp>
  )
}

export { ConversationList, ConversationListItem }
