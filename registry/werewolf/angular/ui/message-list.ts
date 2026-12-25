import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, TemplateRef, afterNextRender, booleanAttribute, computed, contentChild, inject, input, model, signal, viewChild } from "@angular/core"
import IconArrowDown from "@tabler/icons-angular/icons/IconArrowDown"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { useInitial } from "@/registry/werewolf/angular/lib/presence"
import { Avatar, type AvatarProps } from "@/registry/werewolf/angular/ui/avatar"
import { AvatarStack } from "@/registry/werewolf/angular/ui/avatar-stack"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { MESSAGE_ARRIVALS, MESSAGE_SELECTION, type MessageSelection } from "@/registry/werewolf/angular/ui/message-bubble"
import { createArrivals } from "@/registry/werewolf/lib/arrivals"
import { cn } from "@/registry/werewolf/lib/utils"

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

/**
 * A conversation that opens at its newest message and follows new ones while the reader is at the end:
 * `<ww-message-list label="Messages with Linh"><ww-message-bubble>…</ww-message-bubble></ww-message-list>`. An
 * `<ng-template #typingAvatar>` draws the Avatar beside the typing dots.
 */
@Component({
  selector: "ww-message-list",
  imports: [Avatar, AvatarStack, Button, Icon, NgTemplateOutlet, Rest],
  template: `
    <div data-slot="message-list" [class]="classes()" [wwRest]="rest">
      <!-- A scrolling region takes focus, so the keyboard can scroll it; its keys stop a jump and leave selection mode. -->
      <div #viewport data-slot="message-list-viewport" role="log" [attr.aria-label]="label()" tabindex="0" [class]="viewportClasses" (scroll)="scrolled()" (wheel)="stopJump()" (touchstart)="stopJump()" (keydown)="keydown($event)">
        <div #content data-slot="message-list-content" [class]="contentClasses">
          <ng-content />
          @if (isTyping()) {
            <!-- Drawn only: the words go to the status region below, outside the log, so they are read once. -->
            <div data-slot="message-list-typing" [attr.data-initial]="typingInitial() || null" aria-hidden="true" [class]="typingClasses">
              @if (typingAvatar() || typingAvatars().length > 0) {
                <!-- One person lines up with their messages in the avatar column; two or more overlap, three at most and "+N". -->
                <div data-slot="message-list-typing-avatar" class="flex min-w-8 shrink-0 justify-center">
                  @if (typingAvatar(); as avatar) {
                    <ng-container [ngTemplateOutlet]="avatar" />
                  } @else if (typingAvatars().length > 1) {
                    <ww-avatar-stack [avatars]="typingAvatars()" max="3" />
                  } @else {
                    @let one = typingAvatars()[0];
                    <ww-avatar [src]="one.src" [alt]="one.alt" [name]="one.name" [variant]="one.variant ?? 'soft'" [color]="one.color" [shape]="one.shape ?? 'circle'" [size]="one.size ?? 'md'" [status]="one.status" [statusLabel]="one.statusLabel" />
                  }
                </div>
              }
              <div [class]="mainClasses">
                <div data-slot="message-list-typing-bubble" [attr.data-variant]="typingVariant()" [class]="bubbleClasses">
                  @for (dot of dots; track $index) {<span data-slot="message-list-dot" [class]="dot"></span>}
                </div>
                @if (names().length > 0) {<span data-slot="message-list-typing-text" [class]="textClasses">{{ typingWords() }}</span>}
              </div>
            </div>
          }
        </div>
      </div>
      <div data-slot="message-list-status" role="status" class="sr-only">{{ isTyping() ? typingWords() : "" }}</div>
      <div data-slot="message-list-selection-status" role="status" class="sr-only">{{ selectionMode() ? words().selected(selected().length) : "" }}</div>
      <!-- Hidden: out of the tab order and the accessibility tree, and the pointer passes through. -->
      <div data-slot="message-list-jump" [attr.data-hidden]="!away() || null" [attr.aria-hidden]="!away() || null" [class]="jumpClasses">
        <button wwButton size="sm" variant="secondary" iconOnly [attr.aria-label]="words().jumpToLatest" [attr.tabindex]="away() ? null : -1" (click)="jump()"><svg [wwIcon]="IconArrowDown" size="16" aria-hidden="true"></svg></button>
      </div>
    </div>
  `,
  providers: [
    { provide: MESSAGE_SELECTION, useExisting: MessageList },
    { provide: MESSAGE_ARRIVALS, useFactory: () => inject(MessageList).arrivals },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageList extends Part implements MessageSelection {
  /** Names the log for screen readers: "Messages with Linh". */
  readonly label = input.required<string>()
  /** Shows the typing indicator after the last message and says who is typing once. */
  readonly typing = input(false, { transform: booleanAttribute })
  /** The people typing right now. Any entry turns typing on, names them beside the dots and shows their avatars. */
  readonly typingUsers = input<readonly MessageListTypingUser[]>()
  /** The words for who is typing, instead of the ones built from typingUsers: "Linh is typing". */
  readonly typingLabel = input<string>()
  /** default draws the dots in a neutral bubble, plain without one, for an assistant that writes plain replies. */
  readonly typingVariant = input<"default" | "plain">("default")
  /** Follows new messages while the reader is at the end. */
  readonly stickToBottom = input(true, { transform: booleanAttribute })
  /** Shows a checkbox on every MessageBubble with a value; a press on a message picks it, Shift picks a range. Escape leaves it: bind it with [(selectionMode)]. */
  readonly selectionMode = model(false)
  /** Values of the picked messages: bind them with [(selected)]. */
  readonly selected = model<string[]>([])
  readonly labels = input<MessageListLabels>()
  /** An Avatar beside the typing indicator, so it lines up with the messages from that person. */
  readonly typingAvatar = contentChild("typingAvatar", { read: TemplateRef, descendants: false })

  readonly arrivals = createArrivals()
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>("viewport")
  private readonly content = viewChild.required<ElementRef<HTMLElement>>("content")
  // Updated on every change, because it must hold the position from before the new content came in.
  private atEnd = true
  // True while a jump scrolls smoothly down, so the scroll events on the way do not bring the button back.
  private jumping = false
  private jumpTimer: ReturnType<typeof setTimeout> | undefined
  // The last message toggled, where a Shift range starts.
  private anchor: string | null = null
  private readonly picked = computed(() => new Set(this.selected()))
  protected readonly away = signal(false)
  protected readonly words = computed(() => ({ ...defaultMessageListLabels, ...this.labels() }))
  protected readonly names = computed(() => (this.typingUsers() ?? []).map((user) => user.name))
  protected readonly isTyping = computed(() => this.typing() || this.names().length > 0)
  protected readonly typingInitial = useInitial(this.isTyping)
  protected readonly typingWords = computed(() => this.typingLabel() ?? this.words().typing(this.names()))
  protected readonly typingAvatars = computed(() => (this.typingUsers() ?? []).flatMap((user) => (user.avatar ? [user.avatar] : [])))
  protected readonly dots = messageListDotDelays.map((delay) => cn(messageListDotClassName, delay))
  protected readonly classes = computed(() => cn(messageListRootClassName, this.class()))
  protected readonly viewportClasses = messageListViewportClassName
  protected readonly contentClasses = messageListContentClassName
  protected readonly typingClasses = messageListTypingClassName
  protected readonly mainClasses = messageListTypingMainClassName
  protected readonly bubbleClasses = messageListTypingBubbleClassName
  protected readonly textClasses = messageListTypingTextClassName
  protected readonly jumpClasses = messageListJumpClassName
  protected readonly IconArrowDown = IconArrowDown

  constructor() {
    super()
    const destroyRef = inject(DestroyRef)
    // A conversation opens at its newest message. New messages and a new typing indicator are followed if the reader was
    // at the end before they came in, and so is content that grows on its own (a reply that streams in, an image that
    // loads). The jump button sits outside the content, so its own state never cuts a smooth jump short.
    afterNextRender(() => {
      this.arrivals.settle()
      this.toEnd("instant")
      const follow = () => {
        // The arrivals settle first, because following reads the layout.
        this.arrivals.settle()
        if (this.stickToBottom() && this.atEnd && !this.jumping) this.toEnd("instant")
      }
      const content = this.content().nativeElement
      const mutations = typeof MutationObserver === "undefined" ? undefined : new MutationObserver(follow)
      mutations?.observe(content, { childList: true, subtree: true, characterData: true })
      const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(follow)
      sizes?.observe(content)
      destroyRef.onDestroy(() => {
        mutations?.disconnect()
        sizes?.disconnect()
        clearTimeout(this.jumpTimer)
      })
    })
  }

  isSelected(value: string) {
    return this.picked().has(value)
  }
  toggle(value: string, range: boolean) {
    // Messages in the order they are shown, read from the page so the list needs no registry of its children.
    const values = [...this.content().nativeElement.querySelectorAll<HTMLElement>('[data-slot="message-bubble"]')].flatMap((element) => element.dataset["value"] ?? [])
    const next = new Set(this.picked())
    const on = !next.has(value)
    const from = range && this.anchor !== null ? values.indexOf(this.anchor) : -1
    const to = values.indexOf(value)
    const changed = from >= 0 && to >= 0 ? values.slice(Math.min(from, to), Math.max(from, to) + 1) : [value]
    for (const item of changed) {
      if (on) next.add(item)
      else next.delete(item)
    }
    this.anchor = value
    this.selected.set(values.filter((item) => next.has(item)))
  }

  private toEnd(behavior: ScrollBehavior) {
    const viewport = this.viewport().nativeElement
    if (typeof viewport.scrollTo === "function") viewport.scrollTo({ top: viewport.scrollHeight, behavior })
    else viewport.scrollTop = viewport.scrollHeight
  }

  protected scrolled() {
    const viewport = this.viewport().nativeElement
    const end = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= MESSAGE_LIST_AT_END
    if (this.jumping) {
      if (!end) return
      this.jumping = false
    }
    this.atEnd = end
    this.away.set(!end)
  }

  /** The reader takes over: a jump on its way stops counting. */
  protected stopJump() {
    this.jumping = false
  }

  protected keydown(event: KeyboardEvent) {
    this.stopJump()
    if (this.selectionMode() && event.key === "Escape") {
      event.preventDefault()
      this.selectionMode.set(false)
    }
  }

  protected jump() {
    this.atEnd = true
    this.jumping = true
    // A jump that never reaches the end (the content shrank) stops counting after a second.
    clearTimeout(this.jumpTimer)
    this.jumpTimer = setTimeout(() => this.stopJump(), 1000)
    this.away.set(false)
    // auto takes the viewport's own scroll-behavior: smooth, or instant under reduced motion.
    this.toEnd("auto")
    this.viewport().nativeElement.focus({ preventScroll: true })
  }
}
