import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, TemplateRef, booleanAttribute, computed, contentChild, inject, input } from "@angular/core"

import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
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

/** The conversations of a chat app: `<ww-conversation-list label="Conversations"><ww-conversation-list-item … /></ww-conversation-list>`. */
@Component({
  selector: "ww-conversation-list",
  imports: [Rest],
  template: `
    <nav data-slot="conversation-list" [attr.aria-label]="label()" [class]="classes()" [wwRest]="rest">
      <ul data-slot="conversation-list-list" [class]="listClasses"><ng-content /></ul>
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConversationList extends Part {
  /** Names the navigation landmark: "Conversations". */
  readonly label = input.required<string>()
  readonly labels = input<ConversationListLabels>()

  readonly words = computed(() => ({ unread: this.labels()?.unread ?? defaultConversationListUnread, typing: this.labels()?.typing ?? "Typing" }))
  protected readonly classes = computed(() => cn(conversationListRootClassName, this.class()))
  protected readonly listClasses = conversationListListClassName
}

/** One conversation. An `<ng-template #avatar>` holds an Avatar at the start: pass alt="" when the title names the same person. */
@Component({
  selector: "ww-conversation-list-item",
  imports: [NgTemplateOutlet, Rest],
  template: `
    <ng-template #row>
      @if (avatar(); as avatar) {<span data-slot="conversation-list-avatar" [class]="avatarClasses"><ng-container [ngTemplateOutlet]="avatar" /></span>}
      <span [class]="mainClasses">
        <span [class]="rowClasses">
          @let name = titleTemplate() ?? title();
          @let at = timeTemplate() ?? time();
          <span data-slot="conversation-list-title" [class]="titleClasses">@if (isTemplate(name)) {<ng-container [ngTemplateOutlet]="name" />} @else {{{ name }}}</span>
          @if (at !== undefined) {<time data-slot="conversation-list-time" [attr.datetime]="dateTime()" [class]="timeClasses">@if (isTemplate(at)) {<ng-container [ngTemplateOutlet]="at" />} @else {{{ at }}}</time>}
        </span>
        @let last = previewTemplate() ?? preview();
        @if (last !== undefined || isUnread() || typing() !== false) {
          <span [class]="rowClasses">
            @if (typing() !== false) {
              <span data-slot="conversation-list-typing" [class]="typingClasses">
                <span aria-hidden="true" class="flex items-center gap-2xs">@for (dot of typingDots; track $index) {<span [class]="dot"></span>}</span>
                <span class="truncate">{{ typing() === true ? words().typing : typing() }}</span>
              </span>
            } @else {
              <span data-slot="conversation-list-preview" [class]="previewClasses">@if (isTemplate(last)) {<ng-container [ngTemplateOutlet]="last" />} @else {{{ last }}}</span>
            }
            @if (isUnread()) {
              <span data-slot="conversation-list-unread" aria-hidden="true" [class]="unreadClasses()">@if (count(); as count) {{{ count > 99 ? "99+" : count }}}</span>
              <span class="sr-only">, {{ words().unread(count()) }}</span>
            }
          </span>
        }
      </span>
    </ng-template>
    <ng-template #item>
      @if (href() !== undefined) {
        <a
          data-slot="conversation-list-item"
          [href]="href()"
          [attr.data-current]="active() || null"
          [attr.data-unread]="isUnread() || null"
          [attr.data-typing]="typing() !== false || null"
          [attr.aria-current]="active() ? 'page' : null"
          [class]="classes()"
          [wwRest]="rest"
        ><ng-container [ngTemplateOutlet]="row" /></a>
      } @else {
        <button
          type="button"
          data-slot="conversation-list-item"
          [attr.data-current]="active() || null"
          [attr.data-unread]="isUnread() || null"
          [attr.data-typing]="typing() !== false || null"
          [attr.aria-current]="active() ? 'page' : null"
          [class]="classes()"
          [wwRest]="rest"
        ><ng-container [ngTemplateOutlet]="row" /></button>
      }
    </ng-template>
    <!-- Inside a ConversationList each row sits in its own list item. -->
    @if (list) {<li class="flex"><ng-container [ngTemplateOutlet]="item" /></li>} @else {<ng-container [ngTemplateOutlet]="item" />}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConversationListItem extends Part {
  /** The person, group or agent: "Linh Tran". */
  readonly title = input<Content>()
  /** The last message, on one line. */
  readonly preview = input<Content>()
  /** When the last message came, as shown: "10:42", "Mon". */
  readonly time = input<Content>()
  /** The machine-readable time: "2026-10-23T10:42". */
  readonly dateTime = input<string>()
  /** The number of unread messages, or true for an unread dot. 0 or false: read. */
  readonly unread = input<number | boolean, unknown>(false, { transform: (value) => (typeof value === "number" ? value : booleanAttribute(value)) })
  /** Someone is typing: the last message gives way to dots and the words. A string replaces the words: "Linh is typing". */
  readonly typing = input<string | boolean, unknown>(false, { transform: (value) => (typeof value === "string" && value !== "" ? value : booleanAttribute(value)) })
  /** The open conversation: aria-current="page" and the muted accent fill. */
  readonly active = input(false, { transform: booleanAttribute })
  /** With it the row is a link; without it a button. */
  readonly href = input<string>()
  /** An Avatar at the start. Pass alt="" when title names the same person. */
  readonly avatar = contentChild("avatar", { read: TemplateRef, descendants: false })
  /** The person, group or agent: "Linh Tran". */
  readonly titleTemplate = contentChild("title", { read: TemplateRef, descendants: false })
  /** The last message, on one line. */
  readonly previewTemplate = contentChild("preview", { read: TemplateRef, descendants: false })
  /** When the last message came, as shown: "10:42", "Mon". */
  readonly timeTemplate = contentChild("time", { read: TemplateRef, descendants: false })

  protected readonly list = inject(ConversationList, { optional: true })
  protected readonly words = computed(() => this.list?.words() ?? { unread: defaultConversationListUnread, typing: "Typing" })
  protected readonly count = computed(() => {
    const unread = this.unread()
    return typeof unread === "number" && unread > 0 ? unread : undefined
  })
  protected readonly isUnread = computed(() => this.count() !== undefined || this.unread() === true)
  protected readonly typingDots = conversationListTypingDotDelays.map((delay) => cn(conversationListTypingDotClassName, delay))
  protected readonly classes = computed(() => cn(conversationListItemClassName, this.class()))
  protected readonly unreadClasses = computed(() => (this.count() === undefined ? conversationListDotClassName : conversationListUnreadClassName))
  protected readonly avatarClasses = conversationListAvatarClassName
  protected readonly mainClasses = conversationListMainClassName
  protected readonly rowClasses = conversationListRowClassName
  protected readonly titleClasses = conversationListTitleClassName
  protected readonly timeClasses = conversationListTimeClassName
  protected readonly previewClasses = conversationListPreviewClassName
  protected readonly typingClasses = conversationListTypingClassName
  protected readonly isTemplate = isTemplate
}
