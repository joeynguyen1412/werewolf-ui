import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, effect, input, model, numberAttribute, signal, viewChild } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { fieldControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldFocusClassName,
  fieldHasFocusClassName,
  fieldHoverClassName,
  fieldSurfaceClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/textarea.spec.json. Input's field box over several lines: same fill, border,
// text and states, with container corners so pill presets stay finite. One line plus padding matches the Input
// height of the same size; min-h keeps a resized textarea from getting shorter. No ::before hit area on a textarea.
export const textareaCva = cva(
  [
    "flex w-full min-w-0",
    "rounded-container",
    fieldSurfaceClassName,
    "font-sans text-input leading-(--body-leading) text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden",
    fieldHoverClassName,
    fieldFocusClassName,
    "placeholder:text-text-secondary",
    // No pointer-events-none, unlike Input: a disabled textarea may hold more text than it shows, and must still scroll.
    "disabled:cursor-not-allowed disabled:border-dashed disabled:border-border-strong disabled:bg-transparent disabled:shadow-none disabled:text-text-disabled",
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "min-h-(--size-element-sm) px-md py-xs",
        md: "min-h-(--size-element-md) px-md py-xs",
        lg: "min-h-(--size-element-lg) px-md py-sm",
        xl: "min-h-(--size-element-xl) px-lg py-md",
      },
      resize: {
        none: "resize-none",
        vertical: "resize-y",
        both: "resize",
      },
    },
    defaultVariants: {
      size: "md",
      resize: "vertical",
    },
  },
)

export const textareaVariants = (...args: Parameters<typeof textareaCva>) =>
  cn(textareaCva(...args))

// With showCount, the group is the field box and the count sits at its bottom end, inside the border. The textarea's
// own states show on the group through :has(), as with Input's icons.
export const textareaGroupCva = cva(
  [
    "flex w-full min-w-0 cursor-text flex-col gap-xs",
    "rounded-container",
    fieldSurfaceClassName,
    "font-sans text-input leading-(--body-leading) text-text-primary",
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    "has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:border-border-strong has-disabled:bg-transparent has-disabled:shadow-none has-disabled:text-text-disabled",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "px-md py-xs",
        md: "px-md py-xs",
        lg: "px-md py-sm",
        xl: "px-lg py-md",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
)

export const textareaGroupVariants = (...args: Parameters<typeof textareaGroupCva>) =>
  cn(textareaGroupCva(...args))

export const textareaInGroupCva = cva(
  [
    "w-full min-w-0 bg-transparent p-0",
    "font-sans text-input leading-(--body-leading) text-text-primary",
    "outline-hidden placeholder:text-text-secondary",
    "disabled:cursor-not-allowed disabled:text-text-disabled",
  ],
  {
    variants: {
      resize: {
        none: "resize-none",
        vertical: "resize-y",
        both: "resize",
      },
    },
    defaultVariants: {
      resize: "vertical",
    },
  },
)

export const textareaCountClassName =
  "self-end font-mono text-xs text-text-tertiary tabular-nums"

// Announced once typing pauses, and only near the limit, so a screen reader is not read a number on every key.
export const ANNOUNCE_DELAY_MS = 1000

export const announceFrom = (maxLength: number) =>
  Math.max(10, Math.ceil(maxLength * 0.1))

export const defaultCountLabel = (remaining: number) =>
  remaining === 1 ? "1 character left" : `${remaining} characters left`

/** The group is the visible field, so a press on its padding or the count focuses the textarea. */
export function focusTextarea(event: PointerEvent) {
  const textarea = (event.currentTarget as HTMLElement).querySelector("textarea")
  if (!textarea || textarea.disabled || event.target === textarea) return
  event.preventDefault()
  textarea.focus()
}

/** `<ww-textarea placeholder="Add a note" [(value)]="note" />` */
@Component({
  selector: "ww-textarea",
  imports: [NgTemplateOutlet, Rest],
  template: `
    <ng-template #field>
      <textarea
        #textarea
        data-slot="textarea"
        [attr.data-size]="size()"
        [attr.id]="id()"
        [attr.name]="name()"
        [attr.placeholder]="placeholder()"
        [attr.rows]="rows()"
        [attr.maxlength]="maxlength()"
        [value]="text()"
        [disabled]="disabled()"
        [readOnly]="readonly()"
        [required]="required()"
        [attr.aria-invalid]="showInvalid()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [class]="fieldClasses()"
        [wwRest]="rest"
        (input)="value.set(textarea.value)"
        (blur)="leave()"
      ></textarea>
    </ng-template>
    @if (!showCount()) {
      <ng-container [ngTemplateOutlet]="field" />
    } @else {
      <div data-slot="textarea-group" [attr.data-size]="size()" [class]="groupClasses()" (pointerdown)="focusTextarea($event)">
        <ng-container [ngTemplateOutlet]="field" />
        <span [id]="countId" data-slot="textarea-count" [class]="countClasses">{{ maxlength() === undefined ? length() : length() + " / " + maxlength() }}</span>
        <span data-slot="textarea-count-status" role="status" class="sr-only">{{ announcement() }}</span>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Textarea extends FormPart {
  /** The value: bind it with [(value)]. */
  readonly value = model("")
  readonly size = input<NonNullable<VariantProps<typeof textareaCva>["size"]>>("md")
  readonly resize = input<NonNullable<VariantProps<typeof textareaCva>["resize"]>>("vertical")
  readonly rows = input(3, { transform: numberAttribute })
  readonly placeholder = input<string>()
  readonly readonly = input(false, { transform: booleanAttribute })
  readonly maxlength = input<number | undefined, unknown>(undefined, { transform: (value) => (value == null ? undefined : numberAttribute(value)) })
  /** Shows the number of characters typed, out of maxlength when it is set ("34 / 160"), at the bottom end of the field. */
  readonly showCount = input(false, { transform: booleanAttribute })
  /** What a screen reader hears near the limit, for a translated page. Defaults to "12 characters left". */
  readonly countLabel = input(defaultCountLabel)

  protected readonly countId = useId("textarea-count")
  private readonly textareaRef = viewChild<ElementRef<HTMLTextAreaElement>>("textarea")
  // A form can hand over null.
  protected readonly text = computed(() => String(this.value() ?? ""))
  protected readonly length = computed(() => this.text().length)
  protected readonly announcement = signal("")
  protected readonly describedBy = computed(() => [this.ariaDescribedby(), this.showCount() ? this.countId : null].filter(Boolean).join(" ") || null)
  protected readonly fieldClasses = computed(() =>
    this.showCount() ? textareaInGroupCva({ resize: this.resize() }) : cn(textareaVariants({ size: this.size(), resize: this.resize() }), this.class()),
  )
  protected readonly groupClasses = computed(() => cn(textareaGroupVariants({ size: this.size() }), this.class()))
  protected readonly countClasses = textareaCountClassName
  protected readonly focusTextarea = focusTextarea

  constructor() {
    super()
    const element = () => this.textareaRef()?.nativeElement
    useAgentControl(() => fieldControl(() => element() ?? null, { kind: "textarea" }))
    useFormReset(element, this.value, (initial) => this.value.set(initial))
    effect((onCleanup) => {
      const max = this.maxlength()
      const left = max === undefined ? undefined : max - this.length()
      if (!this.showCount() || max === undefined || left === undefined || left > announceFrom(max)) {
        this.announcement.set("")
        return
      }
      const timer = setTimeout(() => this.announcement.set(this.countLabel()(left)), ANNOUNCE_DELAY_MS)
      onCleanup(() => clearTimeout(timer))
    })
  }

  /** The `<textarea>` itself. */
  get element() {
    return this.textareaRef()?.nativeElement
  }
  focus(options?: FocusOptions) {
    this.element?.focus(options)
  }
}
