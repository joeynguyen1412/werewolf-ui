import { ChangeDetectionStrategy, Component, ElementRef, computed, input, model, numberAttribute, signal, viewChild } from "@angular/core"
import { cva } from "class-variance-authority"

import { tokensControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { inputInGroupClassName } from "@/registry/werewolf/angular/ui/input"
import { Token } from "@/registry/werewolf/angular/ui/token"
import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasInputFocusClassName,
  fieldHasDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/tokenizer.spec.json. Input's field box around a row of Tokens and a text field: it
// uses container corners so pill presets stay finite, starts at the control height and grows as tokens wrap.
// The text field's focus ring, disabled look and danger border show on the box through :has(). Only the text field
// draws the ring there: a token's remove button has its own.
export const tokenizerCva = cva(
  [
    "flex w-full min-w-0 cursor-text flex-wrap items-center gap-xs py-xs ps-sm pe-md",
    "rounded-container",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasInputFocusClassName,
    fieldHasDisabledClassName,
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "min-h-(--size-element-sm)",
        md: "min-h-(--size-element-md)",
        lg: "min-h-(--size-element-lg)",
        xl: "min-h-(--size-element-xl)",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

export const tokenizerVariants = (...args: Parameters<typeof tokenizerCva>) => cn(tokenizerCva(...args))

// The text field takes the rest of the line, and wraps to its own line when that is too narrow to type in.
export const tokenizerInputClassName = cn(inputInGroupClassName, "h-auto min-w-24 basis-24")

// Keys that turn the typed text into a token.
export const TOKENIZER_SEPARATORS = new Set(["Enter", ","])

/** A text field that turns what is typed into tokens: `<ww-tokenizer [(value)]="tags" aria-label="Tags" />`. */
@Component({
  selector: "ww-tokenizer",
  imports: [Rest, Token],
  template: `
    <div data-slot="tokenizer" [attr.data-size]="size()" [class]="classes()" (mousedown)="press($event)">
      @for (token of keyed(); track token.key) {
        @if (disabled()) {
          <span wwToken>{{ token.item }}</span>
        } @else {
          <span wwToken [removeLabel]="removeLabel()(token.item)" (remove)="removeAt($index)">{{ token.item }}</span>
        }
      }
      <!-- At the cap the field still takes Backspace, to remove the last token, but no more text. -->
      <input
        #input
        data-slot="tokenizer-input"
        [attr.id]="id()"
        [attr.placeholder]="value().length ? null : placeholder()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="ariaDescribedby()"
        [attr.aria-invalid]="showInvalid()"
        [attr.aria-required]="required() || null"
        [value]="text()"
        [disabled]="disabled()"
        [readOnly]="full()"
        [class]="inputClasses"
        [wwRest]="rest"
        (input)="typed($event)"
        (keydown)="keydown($event)"
        (blur)="leave()"
      />
      @if (name()) {
        @for (token of keyed(); track token.key) {<input type="hidden" [attr.name]="name()" [value]="token.item" [disabled]="disabled()" />}
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Tokenizer extends FormPart {
  /** The values: bind them with [(value)], or pass them with onValueChange. */
  readonly value = model<string[]>([])
  readonly size = input<"sm" | "md" | "lg" | "xl">("md")
  /** The most values it takes; at the cap the text field stops adding. */
  readonly max = input<number | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : numberAttribute(value)) })
  readonly placeholder = input<string>()
  /** Name of each token's remove button, with the value in it. Default "Remove {value}". */
  readonly removeLabel = input((value: string) => `Remove ${value}`)

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>("input")
  protected readonly text = signal("")
  // An app may pass the same text twice, so a repeat gets a key of its own.
  protected readonly keyed = computed(() => this.value().map((item, index, all) => ({ item, key: all.indexOf(item) === index ? item : `${item} ${index}` })))
  protected readonly full = computed(() => {
    const max = this.max()
    return max !== undefined && this.value().length >= max
  })
  protected readonly classes = computed(() => cn(tokenizerVariants({ size: this.size() }), this.class()))
  protected readonly inputClasses = tokenizerInputClassName

  constructor() {
    super()
    const element = () => this.input().nativeElement
    useAgentControl(() => tokensControl({ input: element, values: this.value(), max: this.max(), change: (next) => this.value.set(next) }))
    useFormReset(element, this.value, (initial) => this.value.set(initial))
  }

  /** Moves focus to the text field. */
  focus(options?: FocusOptions) {
    this.input().nativeElement.focus(options)
  }

  protected typed(event: Event) {
    this.text.set((event.target as HTMLInputElement).value)
  }
  private add() {
    const next = this.text().trim()
    if (!next || this.full() || this.value().includes(next)) return
    this.value.update((all) => [...all, next])
    this.text.set("")
    // Text typed and added before Angular drew it: the binding sees no change, so the field is emptied here.
    this.input().nativeElement.value = ""
  }
  protected removeAt(index: number) {
    this.value.update((all) => all.filter((_, at) => at !== index))
    this.focus()
  }

  protected keydown(event: KeyboardEvent) {
    // A key pressed during a composition belongs to the input method, not to the list.
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    // Enter adds the token instead of submitting the form; a comma never lands in the text.
    if (TOKENIZER_SEPARATORS.has(event.key) && (event.key === "," || this.text().trim())) {
      event.preventDefault()
      this.add()
    } else if (event.key === "Backspace" && this.text() === "" && this.value().length) this.removeAt(this.value().length - 1)
  }

  // A press on the box, between the tokens, puts the caret in the text field.
  protected press(event: MouseEvent) {
    if (event.target !== event.currentTarget) return
    event.preventDefault()
    this.focus()
  }
}
