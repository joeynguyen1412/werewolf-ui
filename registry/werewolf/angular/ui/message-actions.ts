import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, booleanAttribute, computed, inject, input, signal, viewChild } from "@angular/core"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import IconArrowBackUp from "@tabler/icons-angular/icons/IconArrowBackUp"
import IconArrowForwardUp from "@tabler/icons-angular/icons/IconArrowForwardUp"
import IconCheckbox from "@tabler/icons-angular/icons/IconCheckbox"
import IconMoodSmile from "@tabler/icons-angular/icons/IconMoodSmile"
import IconPin from "@tabler/icons-angular/icons/IconPin"
import IconPinFilled from "@tabler/icons-angular/icons/IconPinFilled"
import IconPlus from "@tabler/icons-angular/icons/IconPlus"
import { Subject } from "rxjs"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { Part, Rest, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { EmojiPicker, type EmojiPickerLabels } from "@/registry/werewolf/angular/ui/emoji-picker"
import { Popover, PopoverContent, PopoverTrigger, Portal } from "@/registry/werewolf/angular/ui/popover"
import { Tooltip, TooltipGroup } from "@/registry/werewolf/angular/ui/tooltip"
import { EMOJI_CATEGORIES, QUICK_REACTIONS } from "@/registry/werewolf/lib/emoji-data"
import { cn } from "@/registry/werewolf/lib/utils"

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

const EMOJI_NAMES = new Map(EMOJI_CATEGORIES.flatMap((category) => category.emojis.map((emoji) => [emoji.emoji, emoji.name] as const)))

/**
 * What to do with one message, shown over it by the `#toolbar` of a MessageBubble. Each control shows when something listens:
 * `<ww-message-actions (react)="react($event)" (reply)="reply()" [(pinned)]="pinned" />`. What you put inside comes after
 * them, such as a DropdownMenu.
 */
@Component({
  selector: "ww-message-actions",
  imports: [Button, EmojiPicker, Icon, Popover, PopoverContent, PopoverTrigger, Portal, Rest, Tooltip, TooltipGroup],
  template: `
    <ng-container wwTooltipGroup>
      <div #root data-slot="message-actions" [wwRest]="rest" role="toolbar" [attr.aria-label]="words().toolbar" [class]="classes()">
        @if (reacts.observed) {
          <ng-container wwPopover [open]="open()" (openChange)="openChanged($event)">
            <button wwButton wwPopoverTrigger [wwTooltip]="words().react" size="sm" variant="ghost" iconOnly [attr.aria-label]="words().react"><svg [wwIcon]="IconMoodSmile" size="16" aria-hidden="true"></svg></button>
            <ww-popover-content *wwPortal data-slot="message-actions-popover" side="top" align="center" [class]="popoverClasses">
              @if (expanded()) {
                <ww-emoji-picker autofocus [frequent]="frequentEmoji() ?? quickReactions()" [labels]="labels()?.emojiPicker" (emojiSelect)="pick($event)" />
              } @else {
                <div data-slot="message-actions-quick" role="group" [attr.aria-label]="words().quickReactions" [class]="quickClasses">
                  @for (emoji of quickReactions(); track emoji) {
                    <button type="button" data-slot="message-actions-reaction" [attr.aria-label]="nameOf(emoji)" [class]="reactionClasses" (click)="pick(emoji)">{{ emoji }}</button>
                  }
                  <button wwButton size="sm" variant="ghost" iconOnly [attr.aria-label]="words().moreReactions" (click)="expanded.set(true)"><svg [wwIcon]="IconPlus" size="16" aria-hidden="true"></svg></button>
                </div>
              }
            </ww-popover-content>
          </ng-container>
        }
        @if (replies.observed) {<button wwButton [wwTooltip]="words().reply" size="sm" variant="ghost" iconOnly [attr.aria-label]="words().reply" (click)="replies.next()"><svg [wwIcon]="IconArrowBackUp" size="16" aria-hidden="true"></svg></button>}
        @if (forwards.observed) {<button wwButton [wwTooltip]="words().forward" size="sm" variant="ghost" iconOnly [attr.aria-label]="words().forward" (click)="forwards.next()"><svg [wwIcon]="IconArrowForwardUp" size="16" aria-hidden="true"></svg></button>}
        @if (pins.observed) {
          <button wwButton [wwTooltip]="words().pin" size="sm" variant="ghost" iconOnly [attr.aria-label]="words().pin" [attr.aria-pressed]="pinned()" (click)="pins.next(!pinned())">
            <!-- Both pins stay mounted in one cell and cross-fade, so the mark changes in place (DESIGN.md 11). -->
            <span aria-hidden="true" class="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
              <svg [wwIcon]="IconPin" size="16" [class.opacity-0]="pinned()"></svg>
              <svg [wwIcon]="IconPinFilled" size="16" [class.opacity-0]="!pinned()"></svg>
            </span>
          </button>
        }
        @if (picks.observed) {<button wwButton [wwTooltip]="words().select" size="sm" variant="ghost" iconOnly [attr.aria-label]="words().select" (click)="picks.next()"><svg [wwIcon]="IconCheckbox" size="16" aria-hidden="true"></svg></button>}
        <ng-content />
      </div>
    </ng-container>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageActions extends Part {
  /** The reactions offered first, before the full picker. */
  readonly quickReactions = input<readonly string[]>(QUICK_REACTIONS)
  /** Emoji shown first in the full picker, such as the reader's most used. */
  readonly frequentEmoji = input<readonly string[]>()
  /** Whether the message is pinned. Pin is pressed while it is. */
  readonly pinned = input(false, { transform: booleanAttribute })
  readonly labels = input<MessageActionsLabels>()

  protected readonly reacts = new Subject<string>()
  /** An emoji was picked. The reaction controls show only with a listener. */
  readonly react = outputFromObservable(this.reacts)
  protected readonly replies = new Subject<void>()
  /** Reply was pressed. It shows only with a listener. */
  readonly reply = outputFromObservable(this.replies)
  protected readonly forwards = new Subject<void>()
  /** Forward was pressed. It shows only with a listener. */
  readonly forward = outputFromObservable(this.forwards)
  protected readonly pins = new Subject<boolean>()
  /** Pin was pressed, with the new pinned state. It shows only with a listener. */
  readonly pinnedChange = outputFromObservable(this.pins)
  protected readonly picks = new Subject<void>()
  /** Select was pressed: start selection mode with this message picked. It shows only with a listener. */
  readonly select = outputFromObservable(this.picks)

  private readonly root = viewChild.required<ElementRef<HTMLElement>>("root")
  // One tab stop: the button that last had focus, the first one at the start or once that one is gone.
  private current: HTMLButtonElement | null = null
  protected readonly open = signal(false)
  protected readonly expanded = signal(false)
  protected readonly words = computed(() => ({ ...defaultMessageActionsLabels, ...this.labels() }))
  protected readonly classes = computed(() => cn(messageActionsRootClassName, this.class()))
  protected readonly popoverClasses = messageActionsPopoverClassName
  protected readonly quickClasses = messageActionsQuickClassName
  protected readonly reactionClasses = messageActionsReactionClassName
  protected readonly IconArrowBackUp = IconArrowBackUp
  protected readonly IconArrowForwardUp = IconArrowForwardUp
  protected readonly IconCheckbox = IconCheckbox
  protected readonly IconMoodSmile = IconMoodSmile
  protected readonly IconPin = IconPin
  protected readonly IconPinFilled = IconPinFilled
  protected readonly IconPlus = IconPlus

  constructor() {
    super()
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    // Your own controls can come and go inside the toolbar, so the tab stop is placed again when a button does.
    afterRenderEffect((onCleanup) => {
      const root = this.root().nativeElement
      const place = () => {
        const all = this.buttons()
        this.rove(this.current && all.includes(this.current) ? this.current : all[0])
      }
      place()
      if (typeof MutationObserver === "undefined") return
      const observer = new MutationObserver(place)
      observer.observe(root, { childList: true, subtree: true })
      onCleanup(() => observer.disconnect())
    })
    host.addEventListener?.("focusin", (event) => {
      if (event.target instanceof HTMLButtonElement) this.rove(event.target)
    })
    listenAfterApp("keydown", (event) => this.keydown(event))
  }

  private buttons() {
    return [...this.root().nativeElement.querySelectorAll<HTMLButtonElement>("button")].filter((button) => !button.disabled)
  }
  private rove(next: HTMLButtonElement | undefined) {
    this.current = next ?? null
    for (const button of this.buttons()) button.tabIndex = button === next ? 0 : -1
  }

  protected nameOf(emoji: string) {
    return EMOJI_NAMES.get(emoji) ?? emoji
  }
  protected openChanged(open: boolean) {
    this.open.set(open)
    if (!open) this.expanded.set(false)
  }
  protected pick(emoji: string) {
    this.reacts.next(emoji)
    this.openChanged(false)
  }

  private keydown(event: KeyboardEvent) {
    const all = this.buttons()
    const index = all.indexOf(event.target as HTMLButtonElement)
    if (index < 0) return
    const root = this.root().nativeElement
    const rtl = (getComputedStyle(root).direction || root.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")) === "rtl"
    const step = ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[event.key]
    const next = step !== undefined ? (index + step + all.length) % all.length : event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : -1
    if (next < 0) return
    event.preventDefault()
    all[next].focus()
  }
}
