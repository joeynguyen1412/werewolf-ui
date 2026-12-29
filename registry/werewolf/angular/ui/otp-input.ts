import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, effect, input, model, numberAttribute, output, signal, untracked, viewChild } from "@angular/core"
import { cva } from "class-variance-authority"

import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/otp-input.spec.json. One real input (autocomplete one-time-code) carries the
// value, so the platform can fill the code from a message (DECISIONS 2026-10-15); the cells are a visual layer only.
// The cells sit joined in one group (DECISIONS 2026-10-29): shared borders, no gap, only the outer corners round.
// The split variant draws two joined groups with a dash between them, 8 cells by default, 4 and 4.
export const otpInputVariants = cva(
  [
    // isolate: the z-sticky that lifts the active cell over its neighbours stays inside the field.
    "relative isolate flex w-fit items-center",
    // The input is transparent over the cells, so its focus ring would draw one big box over the whole field. Only
    // the active cell (the next one to fill, or the last one once the code is full) takes the ring, where typing
    // lands. It is lifted over its neighbours and gets its end border back, so the ring shows on all four sides.
    "has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:border-focus-ring has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:bg-background-raised has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:ring-4 has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:ring-border has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:glow-accent",
    "has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:z-sticky has-[input:focus-visible]:[&_[data-slot=otp-input-slot][data-active]]:border-e",
  ],
  {
    variants: {
      // The gap only separates the two groups of a split field from the dash; joined cells never have a gap.
      size: {
        md: "gap-sm",
        lg: "gap-sm",
        xl: "gap-md",
      },
    },
    defaultVariants: {
      size: "lg",
    },
  },
)

// A group of joined cells: one outer radius around the block. Each cell drops its inner corners, and neighbouring
// borders collapse into one line.
export const otpGroupClassName = cn(
  "flex items-center rounded-element",
  "[&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none [&>*:not(:last-child)]:border-e-0",
)

// The dash between the two groups of a split field: a short line in the strong border color. Decorative.
export const otpSeparatorClassName = "w-3 shrink-0 border-t border-border-strong"

// Each cell is a square: size-element fixes width and height, so the touch sizes (36/44/48 on coarse pointers)
// apply. No sm: a 28px code cell is too small to read and tap, so lg (44px on touch) is the default. The active cell
// (the next one to fill, while focused) shows an accent caret bar: the bar reads as the text caret the transparent
// input hides.
export const otpSlotVariants = cva(
  [
    "relative flex shrink-0 items-center justify-center rounded-element border border-border-strong bg-background-well",
    "font-sans text-input text-text-primary tabular-nums",
    "transition-[border-color,background-color,color,box-shadow] duration-fast ease-standard",
  ],
  {
    variants: {
      size: {
        md: "h-element-md w-element-md",
        lg: "h-element-lg w-element-lg",
        xl: "h-element-xl w-element-xl",
      },
    },
    defaultVariants: {
      size: "lg",
    },
  },
)

export const otpSlotCharClassName = "text-text-primary"

export const otpSlotCaretClassName = "h-4 w-0.5 rounded-inner bg-accent-hot glow-accent"

// The single input covers the whole field: transparent text and caret, so only the cells show. It carries the
// name, the platform fill and every keyboard and IME behavior.
export const otpInputInputClassName =
  "absolute inset-0 size-full cursor-text bg-transparent text-center font-sans text-input text-transparent caret-transparent outline-hidden"

export const OTP_PATTERNS = {
  numeric: /^[0-9]+$/,
  alphanumeric: /^[a-zA-Z0-9]+$/,
} as const

export function filterValue(raw: string, pattern: keyof typeof OTP_PATTERNS, length: number) {
  const filtered = pattern === "numeric" ? raw.replace(/[^0-9]/g, "") : raw.replace(/[^a-zA-Z0-9]/g, "")
  return filtered.slice(0, length)
}

// maxlength cuts a paste before the separators are filtered out, so "123-456" would lose its last digit. Returns the
// value with the cleaned text in place of the selection, or null when the browser's own paste already gives that.
export function pasteValue(input: HTMLInputElement, text: string, pattern: keyof typeof OTP_PATTERNS, length: number) {
  const clean = filterValue(text, pattern, text.length)
  if (clean === text) return null
  // Reject all-invalid paste so it does not delete a selection.
  if (!clean) return input.value
  const start = input.selectionStart ?? input.value.length
  const end = input.selectionEnd ?? start
  const before = input.value.slice(0, start)
  const after = input.value.slice(end)
  return before + clean.slice(0, Math.max(0, length - before.length - after.length)) + after
}

/** A one-time code, one cell for each character: `<ww-otp-input [(value)]="code" (complete)="verify($event)" aria-label="Code" />`. */
@Component({
  selector: "ww-otp-input",
  imports: [Rest],
  template: `
    <div data-slot="otp-input" [attr.data-variant]="variant()" [class]="classes()">
      @for (group of groups(); track group[0]) {
        @if ($index > 0) {<div aria-hidden="true" data-slot="otp-input-separator" [class]="separatorClasses"></div>}
        <div aria-hidden="true" data-slot="otp-input-group" [class]="groupClasses">
          @for (index of group; track index) {
            <div data-slot="otp-input-slot" [attr.data-active]="index === activeIndex() || null" [class]="slotClasses()">
              @if (code()[index]; as char) {<span [class]="charClasses()">{{ char }}</span>} @else if (index === caretIndex()) {<span [class]="caretClasses"></span>}
            </div>
          }
        </div>
      }
      <input
        #input
        data-slot="otp-input-input"
        [attr.id]="id()"
        [attr.name]="name()"
        [attr.inputmode]="pattern() === 'numeric' ? 'numeric' : 'text'"
        [attr.autocomplete]="autocomplete()"
        [attr.maxlength]="cells()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="ariaDescribedby()"
        [attr.aria-invalid]="showInvalid()"
        [value]="code()"
        [disabled]="disabled()"
        [readOnly]="readonly()"
        [required]="required()"
        [class]="inputClasses"
        [wwRest]="rest"
        (input)="typed()"
        (paste)="pasted($event)"
        (focus)="focusin()"
        (blur)="focused.set(false); leave()"
      />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtpInput extends FormPart {
  /** The code. */
  readonly value = model("")
  readonly size = input<"md" | "lg" | "xl">("lg")
  /** Number of code cells. 6 when joined, 8 when split. */
  readonly length = input<number | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : numberAttribute(value)) })
  /**
   * joined: one group of cells with shared borders. split: two joined groups with a dash between them (the first group
   * takes the extra cell of an odd length).
   */
  readonly variant = input<"joined" | "split">("joined")
  /** Digits only, or letters and digits. Sets the input mode and what is filtered on typing and paste. */
  readonly pattern = input<keyof typeof OTP_PATTERNS>("numeric")
  readonly autocomplete = input("one-time-code")
  readonly readonly = input(false, { transform: booleanAttribute })
  /** Sent once when the last cell is filled. */
  readonly complete = output<string>()

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>("input")
  protected readonly cells = computed(() => this.length() ?? (this.variant() === "split" ? 8 : 6))
  protected readonly code = computed(() => filterValue(this.value(), this.pattern(), this.cells()))
  protected readonly focused = signal(false)
  // The caret sits in the next empty slot; the ring follows it, and stays on the last slot once the code is full.
  protected readonly caretIndex = computed(() => (this.focused() ? this.code().length : -1))
  protected readonly activeIndex = computed(() => (this.focused() ? Math.min(this.code().length, this.cells() - 1) : -1))
  /** Cell indexes per group: one group when joined, two when split. */
  protected readonly groups = computed(() => {
    const cells = Array.from({ length: this.cells() }, (_, index) => index)
    const splitAt = Math.ceil(cells.length / 2)
    return this.variant() === "split" && cells.length > 1 ? [cells.slice(0, splitAt), cells.slice(splitAt)] : [cells]
  })
  protected readonly classes = computed(() => cn(otpInputVariants({ size: this.size() }), this.class()))
  protected readonly slotClasses = computed(() => cn(otpSlotVariants({ size: this.size() }), this.showInvalid() && "border-border-danger", this.disabled() && "border-dashed border-border-strong bg-transparent text-text-disabled"))
  protected readonly charClasses = computed(() => cn(otpSlotCharClassName, this.disabled() && "text-text-disabled"))
  protected readonly separatorClasses = otpSeparatorClassName
  protected readonly groupClasses = otpGroupClassName
  protected readonly caretClasses = otpSlotCaretClassName
  protected readonly inputClasses = otpInputInputClassName

  constructor() {
    super()
    useFormReset(() => this.input().nativeElement, this.code, (initial) => this.value.set(initial))
    // Only on the move from a partial to a full code, so a shorter length never sends it again.
    let wasFull: boolean | undefined
    effect(() => {
      const code = this.code()
      const full = code.length === this.cells()
      if (full && wasFull === false) untracked(() => this.complete.emit(code))
      wasFull = full
    })
  }

  /** Moves focus to the field. */
  focus(options?: FocusOptions) {
    this.input().nativeElement.focus(options)
  }

  private change(next: string) {
    if (next !== this.code()) this.value.set(next)
  }
  protected typed() {
    const field = this.input().nativeElement
    this.change(filterValue(field.value, this.pattern(), this.cells()))
    // A rejected character leaves the raw text as the code says.
    if (field.value !== this.code()) field.value = this.code()
  }
  protected pasted(event: ClipboardEvent) {
    if (event.defaultPrevented || this.readonly()) return
    const next = pasteValue(this.input().nativeElement, event.clipboardData?.getData("text") ?? "", this.pattern(), this.cells())
    if (next === null) return
    event.preventDefault()
    this.change(next)
  }
  protected focusin() {
    this.focused.set(true)
    const field = this.input().nativeElement
    field.setSelectionRange(field.value.length, field.value.length)
  }
}
