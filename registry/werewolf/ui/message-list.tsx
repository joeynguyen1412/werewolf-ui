"use client"

import * as React from "react"
import { IconArrowDown } from "@tabler/icons-react"

import { createArrivals } from "@/registry/werewolf/lib/arrivals"
import { useInitial } from "@/registry/werewolf/lib/presence"
import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/ui/button"
import { AvatarStack } from "@/registry/werewolf/ui/avatar-stack"
import { MessageArrivalsContext, MessageSelectionContext, type MessageSelection } from "@/registry/werewolf/ui/message-bubble"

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
  /** Their Avatar, with alt="" since the name is in the words. With two people or more they overlap in an AvatarStack. */
  avatar?: React.ReactNode
}

const defaultTyping = (names: string[]) => {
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
  "data-[variant=plain]:border-transparent data-[variant=plain]:bg-transparent data-[variant=plain]:px-0"
)
// Who is typing, in words, beside the dots. Drawn only: the status region reads the same words.
export const messageListTypingTextClassName = "min-w-0 truncate text-xs text-text-secondary"
export const messageListDotClassName = "size-1.5 rounded-full bg-current motion-safe:animate-pulse"
// The delays split the loop in three, so the pulse runs left to right whatever the cycle is.
const DOT_DELAYS = ["", "[animation-delay:calc(var(--duration-loop)*0.15)]", "[animation-delay:calc(var(--duration-loop)*0.3)]"]
export const messageListJumpClassName =
  "absolute bottom-md left-1/2 -translate-x-1/2 transition-opacity duration-fast ease-standard data-hidden:pointer-events-none data-hidden:opacity-0"

// How close to the end, in px, still counts as reading the newest message.
const AT_END = 32

const DEFAULT_LABELS: Required<MessageListLabels> = {
  jumpToLatest: "Jump to latest",
  selected: (count) => `${count} selected`,
  typing: defaultTyping,
}

const isAtEnd = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight <= AT_END

export type MessageListProps = Omit<React.ComponentPropsWithoutRef<"div">, "role"> & {
  /** Names the log for screen readers: "Messages with Linh". */
  label: string
  /** Shows the typing indicator after the last message and says who is typing once. */
  typing?: boolean
  /** The people typing right now. Any entry turns typing on, names them beside the dots and shows the first avatar. */
  typingUsers?: readonly MessageListTypingUser[]
  /** The words for who is typing, instead of the ones built from typingUsers: "Linh is typing". */
  typingLabel?: string
  /** An Avatar beside the typing indicator, so it lines up with the messages from that person. */
  typingAvatar?: React.ReactNode
  /** default draws the dots in a neutral bubble, plain without one, for an assistant that writes plain replies. */
  typingVariant?: "default" | "plain"
  /** Follows new messages while the reader is at the end. */
  stickToBottom?: boolean
  /** Shows a checkbox on every MessageBubble with a value; a press on a message picks it, Shift picks a range. */
  selectionMode?: boolean
  onSelectionModeChange?: (selectionMode: boolean) => void
  /** Values of the picked messages, for controlled selection. */
  selected?: readonly string[]
  /** Values picked at first render, for uncontrolled selection. */
  defaultSelected?: readonly string[]
  onSelectedChange?: (selected: string[]) => void
  labels?: MessageListLabels
}

function MessageList({
  label,
  typing: typingProp = false,
  typingUsers,
  typingLabel,
  typingAvatar: typingAvatarProp,
  typingVariant = "default",
  stickToBottom = true,
  selectionMode = false,
  onSelectionModeChange,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  labels,
  className,
  children,
  ...props
}: MessageListProps) {
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  // Updated on every change, because it must hold the position from before the new content came in.
  const atEnd = React.useRef(true)
  // True while a jump scrolls smoothly down, so the scroll events on the way do not bring the button back.
  const jumping = React.useRef(false)
  const [away, setAway] = React.useState(false)
  const words = { ...DEFAULT_LABELS, ...labels }
  const typingNames = (typingUsers ?? []).map((user) => user.name)
  const typing = typingProp || typingNames.length > 0
  const typingInitial = useInitial(typing)
  const [arrivals] = React.useState(createArrivals)
  const typingWords = typingLabel ?? words.typing(typingNames)
  const typingAvatars = (typingUsers ?? []).flatMap((user, index) =>
    React.isValidElement(user.avatar) ? [React.cloneElement(user.avatar, { key: `${index}${user.name}` })] : []
  )
  // One person lines up with their messages in the avatar column; two or more overlap, three at most and "+N".
  const typingAvatar =
    typingAvatarProp ?? (typingAvatars.length > 1 ? <AvatarStack max={3}>{typingAvatars}</AvatarStack> : typingAvatars[0])
  const [innerSelected, setInnerSelected] = React.useState<readonly string[]>(defaultSelected ?? [])
  const picked = selectedProp ?? innerSelected
  // The last message toggled, where a Shift range starts.
  const anchor = React.useRef<string | null>(null)

  // Messages in the order they are shown, read from the page so the list needs no registry of its children.
  const order = React.useCallback(
    () =>
      [...(contentRef.current?.querySelectorAll<HTMLElement>('[data-slot="message-bubble"]') ?? [])]
        .map((element) => element.dataset.value)
        .filter((value): value is string => value !== undefined),
    []
  )

  const selection = React.useMemo<MessageSelection>(() => {
    const set = new Set(picked)
    return {
      selectionMode,
      isSelected: (value) => set.has(value),
      toggle: (value, range) => {
        const values = order()
        const next = new Set(set)
        const on = !set.has(value)
        const from = range && anchor.current !== null ? values.indexOf(anchor.current) : -1
        const to = values.indexOf(value)
        if (from >= 0 && to >= 0) {
          for (const item of values.slice(Math.min(from, to), Math.max(from, to) + 1)) {
            if (on) next.add(item)
            else next.delete(item)
          }
        } else if (on) next.add(value)
        else next.delete(value)
        anchor.current = value
        const ordered = values.filter((item) => next.has(item))
        if (selectedProp === undefined) setInnerSelected(ordered)
        onSelectedChange?.(ordered)
      },
    }
  }, [picked, selectionMode, order, selectedProp, onSelectedChange])

  const toEnd = React.useCallback((behavior: ScrollBehavior) => {
    const el = viewportRef.current
    if (!el) return
    if (typeof el.scrollTo === "function") el.scrollTo({ top: el.scrollHeight, behavior })
    else el.scrollTop = el.scrollHeight
  }, [])

  // Before the effects below, because they read the layout.
  React.useLayoutEffect(() => arrivals.settle(), [arrivals, children])

  // A conversation opens at its newest message.
  React.useLayoutEffect(() => {
    toEnd("instant")
  }, [toEnd])

  // New messages, a new typing indicator: follow them if the reader was at the end before they came in. Only content
  // changes count, so the list's own state (the jump button) never cuts a smooth jump short.
  React.useLayoutEffect(() => {
    if (stickToBottom && atEnd.current && !jumping.current) toEnd("instant")
  }, [children, typing, stickToBottom, toEnd])

  // Content that grows on its own (a reply that streams in, an image that loads) is followed the same way.
  React.useEffect(() => {
    const content = contentRef.current
    if (!content || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => {
      if (stickToBottom && atEnd.current && !jumping.current) toEnd("instant")
    })
    observer.observe(content)
    return () => observer.disconnect()
  }, [stickToBottom, toEnd])

  const onScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const end = isAtEnd(event.currentTarget)
    if (jumping.current) {
      if (!end) return
      jumping.current = false
    }
    atEnd.current = end
    setAway(!end)
  }

  // The reader takes over: a jump on its way stops counting.
  const stopJump = () => {
    jumping.current = false
  }

  const jump = () => {
    atEnd.current = true
    jumping.current = true
    // A jump that never reaches the end (the content shrank) stops counting after a second.
    window.setTimeout(stopJump, 1000)
    setAway(false)
    // auto takes the viewport's own scroll-behavior: smooth, or instant under reduced motion.
    toEnd("auto")
    viewportRef.current?.focus({ preventScroll: true })
  }

  return (
    <div data-slot="message-list" className={cn(messageListRootClassName, className)} {...props}>
      <div
        ref={viewportRef}
        data-slot="message-list-viewport"
        role="log"
        aria-label={label}
        // A scrolling region takes focus, so the keyboard can scroll it.
        tabIndex={0}
        onScroll={onScroll}
        onWheel={stopJump}
        onTouchStart={stopJump}
        onKeyDown={(event) => {
          stopJump()
          if (selectionMode && event.key === "Escape" && onSelectionModeChange) {
            event.preventDefault()
            onSelectionModeChange(false)
          }
        }}
        className={messageListViewportClassName}
      >
        <div ref={contentRef} data-slot="message-list-content" className={messageListContentClassName}>
          <MessageArrivalsContext.Provider value={arrivals}>
            <MessageSelectionContext.Provider value={selection}>{children}</MessageSelectionContext.Provider>
          </MessageArrivalsContext.Provider>
          {typing && (
            // Drawn only: the words go to the status region below, outside the log, so they are read once.
            <div data-slot="message-list-typing" data-initial={typingInitial || undefined} aria-hidden="true" className={messageListTypingClassName}>
              {typingAvatar !== undefined && (
                <div data-slot="message-list-typing-avatar" className="flex min-w-8 shrink-0 justify-center">
                  {typingAvatar}
                </div>
              )}
              <div className={messageListTypingMainClassName}>
                <div data-slot="message-list-typing-bubble" data-variant={typingVariant} className={messageListTypingBubbleClassName}>
                  {DOT_DELAYS.map((delay, index) => (
                    <span key={index} data-slot="message-list-dot" className={cn(messageListDotClassName, delay)} />
                  ))}
                </div>
                {typingNames.length > 0 && (
                  <span data-slot="message-list-typing-text" className={messageListTypingTextClassName}>
                    {typingWords}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <div data-slot="message-list-status" role="status" className="sr-only">
        {typing ? typingWords : ""}
      </div>
      <div data-slot="message-list-selection-status" role="status" className="sr-only">
        {selectionMode ? words.selected(picked.length) : ""}
      </div>
      <div
        data-slot="message-list-jump"
        data-hidden={!away || undefined}
        // Hidden: out of the tab order and the accessibility tree, and the pointer passes through.
        aria-hidden={!away || undefined}
        className={messageListJumpClassName}
      >
        <Button size="sm" variant="secondary" iconOnly aria-label={words.jumpToLatest} tabIndex={away ? undefined : -1} onClick={jump}>
          <IconArrowDown size={16} aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

export { MessageList }
