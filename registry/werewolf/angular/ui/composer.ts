import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, TemplateRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, contentChild, inject, input, linkedSignal, model, numberAttribute, output, viewChild, type OnDestroy } from "@angular/core"
import { outputFromObservable } from "@angular/core/rxjs-interop"
import IconArrowBackUp from "@tabler/icons-angular/icons/IconArrowBackUp"
import IconPlayerStop from "@tabler/icons-angular/icons/IconPlayerStop"
import IconSend from "@tabler/icons-angular/icons/IconSend"
import IconX from "@tabler/icons-angular/icons/IconX"
import { Subject } from "rxjs"

import { fieldControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { MarkSwap } from "@/registry/werewolf/angular/lib/mark-swap"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { Reveal } from "@/registry/werewolf/angular/lib/reveal"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasTextareaFocusClassName,
} from "@/registry/werewolf/lib/field-surface"

export type ComposerLabels = {
  /** The name of the send button. Default "Send". */
  send?: string
  /** The name of the button that stops a reply while pending. Default "Stop". */
  stop?: string
  replyingTo?: string
  /** The name of the button that closes the reply bar. Default "Cancel reply". */
  cancelReply?: string
}

// Token bindings mirror components/composer.spec.json. The field where a message is written: Textarea's raised field
// box around attachments, a text field that grows with its text up to maxRows, and a toolbar with your tools at the
// start and the send button at the end. The box shows the field focus halo only while the text field has focus, so
// a focused tool keeps just its own ring.
export const composerRootClassName = cn(
  "flex w-full min-w-0 cursor-text flex-col gap-sm font-sans",
  "rounded-container px-md py-sm",
  fieldSurfaceClassName,
  "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  fieldHoverClassName,
  fieldHasTextareaFocusClassName,
  "data-disabled:cursor-not-allowed data-disabled:border-dashed data-disabled:border-border-strong data-disabled:bg-transparent data-disabled:shadow-none data-disabled:text-text-disabled",
)

export const composerAttachmentsClassName = "flex flex-wrap gap-sm"

export const composerInputClassName = cn(
  "w-full min-w-0 resize-none bg-transparent p-0",
  "font-sans text-input leading-(--body-leading) text-text-primary",
  "outline-hidden placeholder:text-text-secondary",
  "disabled:cursor-not-allowed in-data-disabled:text-text-disabled in-data-disabled:placeholder:text-text-disabled",
)

export const composerToolbarClassName = "flex items-center gap-sm"

export const composerActionsClassName = "flex min-w-0 flex-1 items-center gap-2xs"

// The message being answered, above everything else in the box: the quote edge of MessageBubble's reply, the author
// and one line of the message, and a button that cancels the reply.
export const composerReplyClassName = cn(
  "flex min-w-0 items-center gap-sm border-s border-border-strong ps-sm text-xs [&>svg]:text-icon-secondary",
)

// The reply and the attachments open their own space above the text.
export const composerRevealClassName = "-mb-sm *:pb-sm"

export const composerReplyAuthorClassName = "truncate font-medium text-text-secondary"

export const composerReplyTextClassName = "truncate text-text-tertiary"

export const defaultComposerLabels: Required<ComposerLabels> = { send: "Send", stop: "Stop", replyingTo: "Replying to", cancelReply: "Cancel reply" }

/** What was there last, for a bar that keeps drawing it while it closes. */
const kept = <T>(source: () => T | undefined) => linkedSignal<T | undefined, T | undefined>({ source, computation: (next, previous) => next ?? previous?.value })

/**
 * Where a message is written: `<ww-composer label="Message" (submit)="send($event)" />`. `<ng-template #actions>` holds
 * tools beside the send button, and `#attachments` what goes with the message.
 */
@Component({
  selector: "ww-composer",
  imports: [Button, Icon, MarkSwap, NgTemplateOutlet, Rest, Reveal],
  template: `
    @let author = reply()?.author;
    @let quote = reply()?.text;
    <form
      #form
      data-slot="composer"
      [attr.data-disabled]="disabled() || null"
      [attr.data-pending]="pending() || null"
      [class]="classes()"
      [wwRest]="rest"
      (pointerdown)="press($event)"
      (submit)="submitted($event)"
    >
      <ww-reveal [open]="replyTo() !== undefined" [class]="revealClasses">
        <div data-slot="composer-reply" [class]="replyClasses">
          <svg [wwIcon]="IconArrowBackUp" size="16" aria-hidden="true" class="shrink-0"></svg>
          <span [id]="replyId" class="flex min-w-0 flex-1 flex-col">
            <span data-slot="composer-reply-author" [class]="replyAuthorClasses"><span class="sr-only">{{ words().replyingTo }}&ngsp;</span>@if (isTemplate(author)) {<ng-container [ngTemplateOutlet]="author" />} @else {{{ author }}}</span>
            <span data-slot="composer-reply-text" [class]="replyTextClasses">@if (isTemplate(quote)) {<ng-container [ngTemplateOutlet]="quote" />} @else {{{ quote }}}</span>
          </span>
          @if (cancels.observed) {
            <button wwButton size="sm" variant="ghost" iconOnly [attr.aria-label]="words().cancelReply" (click)="cancel()"><svg [wwIcon]="IconX" size="16" aria-hidden="true"></svg></button>
          }
        </div>
      </ww-reveal>
      <ww-reveal [open]="attachments() !== undefined" [class]="revealClasses">
        <div #files data-slot="composer-attachments" [class]="attachmentsClasses">@if (attached(); as attached) {<ng-container [ngTemplateOutlet]="attached" />}</div>
      </ww-reveal>
      <!-- The field says which message it answers. -->
      <textarea
        #textarea
        data-slot="composer-input"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="replyTo() ? replyId : null"
        [attr.name]="name()"
        rows="1"
        [value]="text()"
        [attr.placeholder]="placeholder()"
        [disabled]="disabled()"
        [attr.enterkeyhint]="submitOnEnter() ? 'send' : 'enter'"
        [class]="inputClasses"
        (input)="typed()"
        (blur)="stopTyping()"
        (keydown)="keydown($event)"
      ></textarea>
      <div data-slot="composer-toolbar" [class]="toolbarClasses">
        <div data-slot="composer-actions" [class]="actionsClasses">@if (actions(); as actions) {<ng-container [ngTemplateOutlet]="actions" />}</div>
        <!-- One button for both, so focus stays on it. aria-disabled, not disabled: it keeps its place in the tab order
             while there is nothing to send. -->
        <button
          wwButton
          [type]="stoppable() ? 'button' : 'submit'"
          size="sm"
          [variant]="stoppable() ? 'secondary' : 'solid'"
          iconOnly
          [attr.aria-label]="stoppable() ? words().stop : words().send"
          [aria-disabled]="(!stoppable() && !sendable()) || null"
          [disabled]="disabled()"
          (click)="clicked($event)"
        >
          <span [wwMarkSwap]="stoppable() ? 'stop' : 'send'"><ng-template let-mark><svg [wwIcon]="mark === 'stop' ? IconPlayerStop : IconSend" size="16" aria-hidden="true"></svg></ng-template></span>
        </button>
      </div>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Composer extends Part implements OnDestroy {
  /** Names the text field for screen readers: "Message". */
  readonly label = input.required<string>()
  /** The text: bind it with [(value)]. It clears after a send. */
  readonly value = model("")
  readonly placeholder = input<string>()
  /** Whether the message can be sent. Default: the text is not blank. Pass true to send attachments without text. */
  readonly canSubmit = input<boolean | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : booleanAttribute(value)) })
  /** A reply is on its way: nothing can be sent, and with onStop the send button becomes a stop button. */
  readonly pending = input(false, { transform: booleanAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The text field grows with its text up to this many lines, then scrolls. */
  readonly maxRows = input(8, { transform: numberAttribute })
  /** Enter sends and Shift+Enter starts a new line. With false, Enter starts a new line and only the button sends. */
  readonly submitOnEnter = input(true, { transform: booleanAttribute })
  /** The message being answered, shown in a bar above the text. */
  readonly replyTo = input<{ author: Content; text: Content }>()
  /** How long without typing, in ms, before onTypingChange(false). */
  readonly typingTimeout = input(3000, { transform: numberAttribute })
  /** The name of the text field in a submitted form. */
  readonly name = input<string>()
  /** Focuses the text field once it is on the page. */
  readonly autofocus = input(false, { transform: booleanAttribute })
  readonly labels = input<ComposerLabels>()
  readonly actions = contentChild("actions", { read: TemplateRef, descendants: false })
  readonly attachments = contentChild("attachments", { read: TemplateRef, descendants: false })

  /** Called with the text when the message is sent, after the field has cleared. */
  readonly submit = output<string>()
  /**
   * Called with true when the reader starts typing and false once they stop: after typingTimeout without a key, when
   * the text is cleared or sent, when the field loses focus, and on unmount. Send it to the others in the conversation.
   */
  readonly typingChange = output<boolean>()
  protected readonly stops = new Subject<void>()
  /** The name of the button that stops a reply while pending. Default "Stop". */
  readonly stop = outputFromObservable(this.stops)
  protected readonly cancels = new Subject<void>()
  /** The name of the button that closes the reply bar. Default "Cancel reply". */
  readonly cancelReply = outputFromObservable(this.cancels)

  private readonly textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>("textarea")
  private readonly files = viewChild<ElementRef<HTMLElement>>("files")
  // Typing is reported once when it starts and once when it stops, never on every key.
  private typing = false
  private typingTimer: ReturnType<typeof setTimeout> | undefined
  protected readonly replyId = useId("composer-reply")
  protected readonly reply = kept(this.replyTo)
  protected readonly attached = kept(this.attachments)
  protected readonly words = computed(() => ({ ...defaultComposerLabels, ...this.labels() }))
  // An app that clears its value may set it to undefined.
  protected readonly text = computed(() => this.value() ?? "")
  protected readonly sendable = computed(() => !this.disabled() && !this.pending() && (this.canSubmit() ?? this.text().trim().length > 0))
  protected readonly stoppable = computed(() => this.pending() && this.stops.observed && !this.disabled())
  protected readonly classes = computed(() => cn(composerRootClassName, this.class()))
  protected readonly revealClasses = composerRevealClassName
  protected readonly replyClasses = composerReplyClassName
  protected readonly replyAuthorClasses = composerReplyAuthorClassName
  protected readonly replyTextClasses = composerReplyTextClassName
  protected readonly attachmentsClasses = composerAttachmentsClassName
  protected readonly inputClasses = composerInputClassName
  protected readonly toolbarClasses = composerToolbarClassName
  protected readonly actionsClasses = composerActionsClassName
  protected readonly isTemplate = isTemplate
  protected readonly IconArrowBackUp = IconArrowBackUp
  protected readonly IconPlayerStop = IconPlayerStop
  protected readonly IconSend = IconSend
  protected readonly IconX = IconX

  constructor() {
    super()
    const destroyRef = inject(DestroyRef)
    useAgentControl(() => fieldControl(() => this.textarea().nativeElement, { kind: "composer", extra: () => ({ canSend: this.sendable(), ...(this.pending() ? { pending: true } : {}) }) }))
    afterRenderEffect(() => {
      const field = this.textarea().nativeElement
      // A form reset takes the field to its default, which follows the text so both stay in step.
      field.defaultValue = this.text()
      this.fit(this.maxRows())
    })
    afterNextRender(() => {
      const field = this.textarea().nativeElement
      if (this.autofocus()) field.focus()
      if (typeof ResizeObserver === "undefined") return
      // A new width rewraps the text, so the height is measured again.
      let width = field.clientWidth
      const observer = new ResizeObserver(() => {
        if (field.clientWidth === width) return
        width = field.clientWidth
        this.fit(this.maxRows())
      })
      observer.observe(field)
      destroyRef.onDestroy(() => observer.disconnect())
    })
  }

  ngOnDestroy() {
    this.stopTyping()
  }

  /** Moves focus to the text field. */
  focus(options?: FocusOptions) {
    this.textarea().nativeElement.focus(options)
  }

  // Grows the field to its text, up to maxRows lines, then lets it scroll.
  private fit(maxRows: number) {
    const field = this.textarea().nativeElement
    const lineHeight = Number.parseFloat(getComputedStyle(field).lineHeight)
    field.style.height = "auto"
    if (!Number.isFinite(lineHeight)) return
    const max = lineHeight * maxRows
    field.style.height = `${Math.min(field.scrollHeight, max)}px`
    field.style.overflowY = field.scrollHeight > max ? "auto" : "hidden"
  }

  protected stopTyping() {
    clearTimeout(this.typingTimer)
    if (!this.typing) return
    this.typing = false
    this.typingChange.emit(false)
  }
  private keepTyping(text: string) {
    if (!text.trim()) return this.stopTyping()
    if (!this.typing) {
      this.typing = true
      this.typingChange.emit(true)
    }
    clearTimeout(this.typingTimer)
    this.typingTimer = setTimeout(() => this.stopTyping(), this.typingTimeout())
  }
  protected typed() {
    const text = this.textarea().nativeElement.value
    this.value.set(text)
    this.keepTyping(text)
  }

  private send() {
    if (!this.sendable()) return
    const text = this.text()
    this.stopTyping()
    this.value.set("")
    // Text typed and sent before Angular drew it: the binding sees no change, so the field is emptied here.
    this.textarea().nativeElement.value = ""
    this.submit.emit(text)
    this.focus()
  }
  protected submitted(event: SubmitEvent) {
    event.preventDefault()
    // It would reach (submit) on the component's tag too, beside the output of that name.
    event.stopPropagation()
    this.send()
  }
  protected cancel() {
    this.focus()
    this.cancels.next()
  }
  protected clicked(event: MouseEvent) {
    if (!this.stoppable()) return
    // (stop) can turn this into the submit button before the click ends; the press must not send.
    event.preventDefault()
    this.stops.next()
  }
  protected keydown(event: KeyboardEvent) {
    // Enter that confirms an input method's composition (Vietnamese, Japanese, Chinese) never sends.
    if (!this.submitOnEnter() || event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return
    event.preventDefault()
    this.send()
  }
  // The box is the visible field, so a press on its padding focuses the text. Tools keep their own presses.
  protected press(event: PointerEvent) {
    const target = event.target as Element
    if (this.disabled() || this.files()?.nativeElement.contains(target) || target.closest("button, a, input, textarea, select")) return
    event.preventDefault()
    this.focus()
  }
}
