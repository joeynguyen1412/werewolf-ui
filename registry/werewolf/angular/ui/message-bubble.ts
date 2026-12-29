import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, InjectionToken, TemplateRef, booleanAttribute, computed, contentChild, effect, inject, input, signal, viewChild, type AfterViewInit } from "@angular/core"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import IconAlertCircle from "@tabler/icons-angular/icons/IconAlertCircle"
import IconArrowForwardUp from "@tabler/icons-angular/icons/IconArrowForwardUp"
import IconCheck from "@tabler/icons-angular/icons/IconCheck"
import IconChecks from "@tabler/icons-angular/icons/IconChecks"
import IconClock from "@tabler/icons-angular/icons/IconClock"
import IconPin from "@tabler/icons-angular/icons/IconPin"
import { Subject } from "rxjs"
import { cva } from "class-variance-authority"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon, type IconData } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { MarkSwap } from "@/registry/werewolf/angular/lib/mark-swap"
import { Part, Rest, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { useInitial } from "@/registry/werewolf/angular/lib/presence"
import { Checkbox } from "@/registry/werewolf/angular/ui/checkbox"
import { cn } from "@/registry/werewolf/lib/utils"

export type MessageReply = {
  /** Who wrote the message this one answers. */
  author: Content
  /** That message, or its first line. */
  text: Content
  /** Scrolls to the message answered. Without it the quote is not a button. */
  onClick?: () => void
}

export type MessageStatus = "sending" | "sent" | "delivered" | "read" | "failed"

export type MessageReaction = {
  /** The emoji: "👍". */
  emoji: string
  /** How many people reacted with it. */
  count: number
  /** The reader is one of them: the chip is pressed. */
  reacted?: boolean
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

/** How MessageList tells a new message, which fades in, from one that was already there, which does not. */
export type MessageArrivals = {
  readonly opened: boolean
  add: (node: HTMLElement) => () => void
}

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

export type MessageSelection = {
  selectionMode: () => boolean
  isSelected: (value: string) => boolean
  /** Toggles one message; with range, every message between the last one toggled and this one takes its new state. */
  toggle: (value: string, range: boolean) => void
}
/** The selection of the MessageList around a message. */
export const MESSAGE_SELECTION = new InjectionToken<MessageSelection>("werewolf-message-selection")
/** What the MessageList around a message knows of the ones already there. */
export const MESSAGE_ARRIVALS = new InjectionToken<MessageArrivals>("werewolf-message-arrivals")

const STATUS_ICONS: Record<string, IconData> = { sending: IconClock, sent: IconCheck, delivered: IconChecks, read: IconChecks, failed: IconAlertCircle }

/**
 * One message in a conversation: `<ww-message-bubble author="Linh" time="10:42">See you at three.</ww-message-bubble>`.
 * `<ng-template #avatar>`, `#toolbar` (a MessageActions) and `#actions` hold an Avatar and controls.
 */
@Component({
  selector: "ww-message-bubble",
  imports: [Checkbox, Icon, MarkSwap, NgTemplateOutlet, Rest],
  template: `
    <ng-template #text let-part>@if (isTemplate(part)) {<ng-container [ngTemplateOutlet]="part" />} @else {{{ part }}}</ng-template>
    @let from = authorTemplate() ?? author();
    @let at = timeTemplate() ?? time();
    <div
      #root
      data-slot="message-bubble"
      [attr.data-initial]="initial || null"
      [attr.data-value]="value()"
      [attr.data-side]="side()"
      [attr.data-variant]="variant()"
      [attr.data-grouped]="grouped() || null"
      [attr.data-selectable]="selecting() || null"
      [attr.data-selected]="selected() || null"
      [attr.data-active]="active() || null"
      [class]="classes()"
      [wwRest]="rest"
    >
      @if (selecting()) {
        <div data-slot="message-bubble-select" [class]="selectClasses">
          <ww-checkbox [checked]="selected()" [aria-label]="words().select" [aria-describedby]="contentId" (click)="pick($event)" />
        </div>
      }
      @if (avatar(); as avatar) {
        <div data-slot="message-bubble-avatar" [class]="avatarClasses">@if (!grouped()) {<ng-container [ngTemplateOutlet]="avatar" />}</div>
      }
      <div data-slot="message-bubble-body" [class]="bodyClasses">
        @if (from !== undefined && from !== null) {
          @if (grouped()) {
            <span class="sr-only"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: from }" /></span>
          } @else {
            <div data-slot="message-bubble-author" [class]="authorClasses"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: from }" /></div>
          }
        }
        @if (forwarded()) {
          <div data-slot="message-bubble-forwarded" [class]="forwardedClasses"><svg [wwIcon]="IconArrowForwardUp" size="12" aria-hidden="true"></svg>{{ words().forwarded }}</div>
        }
        @if (replyTo(); as reply) {
          <ng-template #quote>
            <span data-slot="message-bubble-reply-author" [class]="replyAuthorClasses"><span class="sr-only">{{ words().replyTo }}&ngsp;</span><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: reply.author }" /></span>
            <span data-slot="message-bubble-reply-text" [class]="replyTextClasses"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: reply.text }" /></span>
          </ng-template>
          @if (reply.onClick) {
            <button type="button" data-slot="message-bubble-reply" [class]="replyButtonClasses" (click)="reply.onClick()"><ng-container [ngTemplateOutlet]="quote" /></button>
          } @else {
            <div data-slot="message-bubble-reply" [class]="replyClasses"><ng-container [ngTemplateOutlet]="quote" /></div>
          }
        }
        <div data-slot="message-bubble-bubble" [class]="bubbleClasses">
          <div [id]="contentId" data-slot="message-bubble-content" [class]="contentClasses()"><ng-content /></div>
          @if (!selecting() && toolbar(); as toolbar) {<div data-slot="message-bubble-toolbar" [class]="toolbarClasses"><ng-container [ngTemplateOutlet]="toolbar" /></div>}
        </div>
        @if (reactions()?.length) {
          <div data-slot="message-bubble-reactions" [class]="reactionsClasses">
            @for (reaction of reactions(); track reaction.emoji) {
              @let named = words().reaction(reaction.emoji, reaction.count);
              @if (reacts.observed && !selecting()) {
                <button type="button" data-slot="message-bubble-reaction" [attr.aria-pressed]="!!reaction.reacted" [attr.aria-label]="named" [class]="reactionButtonClasses" (click)="reacts.next(reaction.emoji)">
                  <span aria-hidden="true">{{ reaction.emoji }}</span>
                  <span aria-hidden="true">{{ reaction.count }}</span>
                </button>
              } @else {
                <span data-slot="message-bubble-reaction" [attr.data-reacted]="reaction.reacted || null" [class]="reactionClasses">
                  <span class="sr-only">{{ named }}</span>
                  <span aria-hidden="true">{{ reaction.emoji }}</span>
                  <span aria-hidden="true">{{ reaction.count }}</span>
                </span>
              }
            }
          </div>
        }
        @let state = status();
        @let more = actions();
        @if ((at !== undefined && at !== null) || state || more || edited() || pinned()) {
          <div data-slot="message-bubble-footer" [class]="footerClasses">
            @if (at !== undefined && at !== null) {<time [attr.datetime]="dateTime()"><ng-container [ngTemplateOutlet]="text" [ngTemplateOutletContext]="{ $implicit: at }" /></time>}
            @if (edited()) {<span data-slot="message-bubble-edited">{{ words().edited }}</span>}
            @if (pinned()) {
              <span data-slot="message-bubble-pinned" [class]="pinnedClasses"><svg [wwIcon]="IconPin" size="12" aria-hidden="true"></svg><span class="sr-only">{{ words().pinned }}</span></span>
            }
            @if (state) {
              <span data-slot="message-bubble-status" [attr.data-status]="state" [class]="statusClasses">
                <!-- Delivered and read share their icon, so only its color changes. -->
                <span [wwMarkSwap]="state === 'read' ? 'delivered' : state"><ng-template let-mark><svg [wwIcon]="icons[$any(mark)]" size="12" aria-hidden="true"></svg></ng-template></span>
                @if (state === "failed") {
                  <span [attr.data-initial]="failedInitially() || null" [class]="failedClasses">{{ words().failed }}</span>
                } @else {
                  <span class="sr-only">{{ words()[state] }}</span>
                }
              </span>
            }
            @if (state === "failed" && retries.observed) {<button type="button" data-slot="message-bubble-retry" [class]="retryClasses" (click)="retries.next()">{{ words().retry }}</button>}
            @if (more) {<span data-slot="message-bubble-actions" [class]="actionsClasses"><ng-container [ngTemplateOutlet]="more" /></span>}
          </div>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageBubble extends Part implements AfterViewInit {
  /** Identifies the message for selection in a MessageList. */
  readonly value = input<string>()
  /** start for messages from others, end for the reader's own. */
  readonly side = input<"start" | "end">("start")
  readonly variant = input<"default" | "accent" | "plain">("default")
  /** The sender's name above the bubble. Hidden on a grouped message, but still read. */
  readonly author = input<Content>()
  /** The time as shown: "10:42". */
  readonly time = input<Content>()
  /** The machine-readable time for the time element: "2026-10-23T10:42". */
  readonly dateTime = input<string>()
  readonly status = input<MessageStatus>()
  /** The message was changed after it was sent. */
  readonly edited = input(false, { transform: booleanAttribute })
  /** The message is pinned in the conversation. */
  readonly pinned = input(false, { transform: booleanAttribute })
  /** The message was forwarded from another conversation. */
  readonly forwarded = input(false, { transform: booleanAttribute })
  /** The message this one answers, quoted above the bubble. */
  readonly replyTo = input<MessageReply>()
  /** Reactions under the bubble, as chips with counts. */
  readonly reactions = input<readonly MessageReaction[]>()
  /** Continues the message above from the same author: no name or avatar, and a smaller gap. */
  readonly grouped = input(false, { transform: booleanAttribute })
  readonly labels = input<MessageBubbleLabels>()
  /** An Avatar beside the bubble, at the outer edge. Pass alt="" when author names the sender. */
  readonly avatar = contentChild("avatar", { read: TemplateRef, descendants: false })
  /** Shown over the bubble on hover, focus or a tap: a MessageActions. */
  readonly toolbar = contentChild("toolbar", { read: TemplateRef, descendants: false })
  /** Controls in the footer, such as a Copy button. */
  readonly actions = contentChild("actions", { read: TemplateRef, descendants: false })
  /** The sender's name above the bubble. Hidden on a grouped message, but still read. */
  readonly authorTemplate = contentChild("author", { read: TemplateRef, descendants: false })
  /** The time as shown: "10:42". */
  readonly timeTemplate = contentChild("time", { read: TemplateRef, descendants: false })

  protected readonly retries = new Subject<void>()
  /** The button that sends a failed message again was pressed. It shows only with a listener. */
  readonly retry = outputFromObservable(this.retries)
  protected readonly reacts = new Subject<string>()
  /**
   * A reaction chip was pressed, to add or remove the reader's reaction. With a listener each chip is a toggle button.
   */
  readonly reactionToggle = outputFromObservable(this.reacts)

  private readonly root = viewChild.required<ElementRef<HTMLElement>>("root")
  private readonly selection = inject(MESSAGE_SELECTION, { optional: true })
  private readonly arrivals = inject(MESSAGE_ARRIVALS, { optional: true })
  private readonly destroyRef = inject(DestroyRef)
  protected readonly initial = this.arrivals !== null && !this.arrivals.opened
  protected readonly contentId = useId("message-content")
  protected readonly words = computed(() => ({ ...defaultMessageBubbleLabels, ...this.labels() }))
  protected readonly selecting = computed(() => Boolean(this.selection?.selectionMode()) && this.value() !== undefined)
  protected readonly selected = computed(() => this.selecting() && this.selection!.isSelected(this.value()!))
  protected readonly active = signal(false)
  protected readonly failedInitially = useInitial(() => this.status() === "failed")

  protected readonly classes = computed(() => cn(messageBubbleRootClassName, this.class()))
  protected readonly contentClasses = computed(() => messageBubbleContentVariants({ variant: this.variant() }))
  protected readonly selectClasses = messageBubbleSelectClassName
  protected readonly avatarClasses = messageBubbleAvatarClassName
  protected readonly bodyClasses = messageBubbleBodyClassName
  protected readonly authorClasses = messageBubbleAuthorClassName
  protected readonly forwardedClasses = messageBubbleForwardedClassName
  protected readonly replyClasses = messageBubbleReplyClassName
  protected readonly replyButtonClasses = cn(messageBubbleReplyClassName, messageBubbleReplyButtonClassName)
  protected readonly replyAuthorClasses = messageBubbleReplyAuthorClassName
  protected readonly replyTextClasses = messageBubbleReplyTextClassName
  protected readonly bubbleClasses = messageBubbleBubbleClassName
  protected readonly toolbarClasses = messageBubbleToolbarClassName
  protected readonly reactionsClasses = messageBubbleReactionsClassName
  protected readonly reactionClasses = messageBubbleReactionClassName
  protected readonly reactionButtonClasses = cn(messageBubbleReactionClassName, messageBubbleReactionButtonClassName)
  protected readonly footerClasses = messageBubbleFooterClassName
  protected readonly pinnedClasses = messageBubblePinnedClassName
  protected readonly statusClasses = messageBubbleStatusClassName
  protected readonly failedClasses = messageBubbleFailedClassName
  protected readonly retryClasses = messageBubbleRetryClassName
  protected readonly actionsClasses = messageBubbleActionsClassName
  protected readonly icons = STATUS_ICONS
  protected readonly isTemplate = isTemplate
  protected readonly IconArrowForwardUp = IconArrowForwardUp
  protected readonly IconPin = IconPin

  constructor() {
    super()
    // Stop Checkbox from toggling locally before MessageList updates selection.
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(
      "click",
      (event) => {
        if (event.target instanceof Element && event.target.closest('[data-slot="message-bubble-select"] [role="checkbox"]')) event.preventDefault()
      },
      { capture: true },
    )
    const own = (event: Event) => (event.target as Element).closest(MESSAGE_BUBBLE_OWN_PRESS)
    // The row toggles in selection mode as a larger target for its checkbox, which keeps the keyboard.
    listenAfterApp("click", (event) => {
      if (this.selecting() && !own(event)) this.selection!.toggle(this.value()!, event.shiftKey)
    })
    listenAfterApp("pointerup", (event) => {
      // No hover on a touch screen: a tap on the message shows its toolbar, a second tap hides it.
      if (this.toolbar() && !this.selecting() && event.pointerType === "touch" && !own(event)) this.active.update((active) => !active)
    })
    // A tap outside the message closes the toolbar a tap opened.
    effect((onCleanup) => {
      if (!this.active()) return
      const root = this.root().nativeElement
      const close = (event: PointerEvent) => {
        if (!root.contains(event.target as Node)) this.active.set(false)
      }
      root.ownerDocument.addEventListener("pointerdown", close)
      onCleanup(() => root.ownerDocument.removeEventListener("pointerdown", close))
    })
  }

  ngAfterViewInit() {
    if (this.arrivals) this.destroyRef.onDestroy(this.arrivals.add(this.root().nativeElement))
  }

  // The list decides, so a Shift press can pick a range.
  protected pick(event: MouseEvent) {
    this.selection!.toggle(this.value()!, event.shiftKey)
  }
}
