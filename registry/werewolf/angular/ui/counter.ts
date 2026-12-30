import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, effect, input, model, numberAttribute, signal, viewChild } from "@angular/core"
import IconMinus from "@tabler/icons-angular/icons/IconMinus"
import IconPlus from "@tabler/icons-angular/icons/IconPlus"
import { cva } from "class-variance-authority"

import { numberControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldDataDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/counter.spec.json. Minus, the value, then plus, only as wide as the count.
export const counterVariants = cva(
  [
    "inline-flex w-fit items-center gap-2xs p-2xs",
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    "has-focus-visible:bg-background-well",
    fieldDataDisabledClassName,
    "data-read-only:bg-background-surface",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm",
        md: "h-element-md",
        lg: "h-element-lg",
        xl: "h-element-xl",
      },
    },
    defaultVariants: { size: "md" },
  },
)

export const counterValueClassName = [
  "h-full w-12 bg-transparent text-center font-sans text-input text-text-primary tabular-nums outline-hidden",
  "disabled:text-text-disabled read-only:text-text-secondary",
].join(" ")

export const counterStepButtonClassName = [
  "relative inline-flex h-full aspect-square shrink-0 items-center justify-center",
  "rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))]",
  "bg-accent-muted text-text-on-muted [&_svg]:pointer-events-none [&_svg]:shrink-0",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:overlay-hover active:overlay-pressed outline-hidden focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:bg-background-disabled disabled:text-icon-disabled disabled:[&_svg]:text-icon-disabled",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

function decimalPlaces(value: number) {
  const text = String(value).toLowerCase()
  const mark = text.indexOf(`e${String.fromCharCode(45)}`)
  if (mark >= 0) return Number(text.slice(mark + 2))
  return text.split(".")[1]?.length ?? 0
}

export function roundedToStep(value: number, step: number, origin: number) {
  const places = Math.min(12, Math.max(decimalPlaces(step), decimalPlaces(origin)))
  const factor = 10 ** places
  const scaledStep = step * factor
  const rounded = Math.round((value * factor - origin * factor) / scaledStep) * scaledStep + origin * factor
  return Number((rounded / factor).toFixed(places))
}

export function formatCount(value: number) {
  return Object.is(value, -0) ? "0" : String(value)
}

export function parseCount(raw: string): number | null {
  const text = raw.trim()
  if (!text) return null
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return Number.NaN
  const value = Number(text)
  return Number.isFinite(value) ? value : Number.NaN
}

/** A small whole number with a button on each side: `<ww-counter [(value)]="seats" aria-label="Seats" />`. */
@Component({
  selector: "ww-counter",
  imports: [Icon, Rest],
  template: `
    <div data-slot="counter" [attr.data-size]="size()" [attr.data-disabled]="disabled() || null" [attr.data-read-only]="readonly() || null" [class]="classes()">
      @if (!readonly()) {
        <button type="button" data-slot="decrement" tabindex="-1" [attr.aria-label]="decrementLabel()" [attr.aria-controls]="controlId()" [disabled]="disabled() || atMin()" [class]="buttonClasses()" (pointerdown)="hold($event)" (click)="stepBy(-1)">
          <svg [wwIcon]="IconMinus" [size]="iconSize()" aria-hidden="true" [class]="iconClasses()"></svg>
        </button>
      }
      <input
        #input
        type="text"
        role="spinbutton"
        data-slot="counter-value"
        [attr.id]="controlId()"
        [attr.data-size]="size()"
        [attr.inputmode]="inputMode()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="ariaDescribedby()"
        [attr.aria-invalid]="showInvalid()"
        [attr.aria-valuenow]="current()"
        [attr.aria-valuemin]="min()"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuetext]="formatCount(current())"
        [value]="draft() ?? formatCount(current())"
        [disabled]="disabled()"
        [readOnly]="readonly()"
        [required]="required()"
        [class]="valueClasses"
        [wwRest]="rest"
        (input)="draft.set($any($event.target).value)"
        (blur)="commit($any($event.target).value); leave()"
        (keydown)="keydown($event)"
      />
      @if (!readonly()) {
        <button type="button" data-slot="increment" tabindex="-1" [attr.aria-label]="incrementLabel()" [attr.aria-controls]="controlId()" [disabled]="disabled() || atMax()" [class]="buttonClasses()" (pointerdown)="hold($event)" (click)="stepBy(1)">
          <svg [wwIcon]="IconPlus" [size]="iconSize()" aria-hidden="true" [class]="iconClasses()"></svg>
        </button>
      }
      @if (name()) {<input type="hidden" [attr.name]="name()" [value]="current()" [disabled]="disabled()" />}
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Counter extends FormPart {
  /** The count: bind it with [(value)]. */
  readonly value = model(0)
  readonly size = input<"sm" | "md" | "lg" | "xl">("md")
  readonly min = input(0, { transform: numberAttribute })
  readonly max = input<number | undefined, unknown>(undefined, { transform: (value) => (value === undefined ? undefined : numberAttribute(value)) })
  readonly step = input(1, { transform: numberAttribute })
  readonly readonly = input(false, { transform: booleanAttribute })
  readonly decrementLabel = input("Decrease")
  readonly incrementLabel = input("Increase")

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>("input")
  private readonly ownId = useId("counter")
  protected readonly controlId = computed(() => this.id() ?? this.ownId)
  protected readonly draft = signal<string | null>(null)
  protected readonly current = computed(() => this.clamp(this.value()))
  protected readonly atMin = computed(() => this.current() <= this.min())
  protected readonly atMax = computed(() => this.current() >= (this.max() ?? Infinity))
  protected readonly inputMode = computed(() => (Number.isInteger(this.step()) && this.min() >= 0 ? "numeric" : "decimal"))
  protected readonly iconSize = computed(() => (this.size() === "xl" ? 20 : 16))
  protected readonly iconClasses = computed(() => (this.size() === "xl" ? "size-icon-lg" : "size-icon-md"))
  protected readonly classes = computed(() => cn(counterVariants({ size: this.size() }), this.class()))
  protected readonly valueClasses = counterValueClassName
  protected readonly buttonClasses = computed(() => cn(counterStepButtonClassName, this.size() === "xl" && "[&_svg]:size-icon-lg"))
  protected readonly formatCount = formatCount
  protected readonly IconMinus = IconMinus
  protected readonly IconPlus = IconPlus

  constructor() {
    super()
    const element = () => this.input().nativeElement
    effect(() => {
      const max = this.max()
      if (this.step() <= 0) throw new RangeError("Counter step must be greater than 0")
      if (max !== undefined && max <= this.min()) throw new RangeError("Counter max must be greater than min")
    })
    useAgentControl(() =>
      numberControl({
        kind: "counter",
        element,
        input: element,
        value: this.current(),
        min: this.min(),
        max: this.max(),
        step: this.step(),
        readOnly: this.readonly(),
        set: (next) => {
          if (next !== null) this.apply(next)
        },
        stepBy: (direction) => this.stepBy(direction),
        clearable: false,
      }),
    )
    useFormReset(element, this.current, (initial) => this.apply(initial))
  }

  /** Moves focus to the number. */
  focus(options?: FocusOptions) {
    this.input().nativeElement.focus(options)
  }

  private clamp(next: number) {
    const low = Math.max(this.min(), roundedToStep(next, this.step(), this.min()))
    return Math.min(this.max() ?? Infinity, low)
  }
  private apply(next: number) {
    const resolved = this.clamp(next)
    if (!Object.is(resolved, this.current())) this.value.set(resolved)
    this.settle()
  }
  /** Shows the number again in place of what was typed, also when Angular has not drawn the typed text yet. */
  private settle() {
    this.draft.set(null)
    this.input().nativeElement.value = formatCount(this.current())
  }
  protected commit(text: string) {
    const parsed = parseCount(text)
    if (parsed === null || Number.isNaN(parsed)) this.settle()
    else this.apply(parsed)
  }
  protected stepBy(direction: -1 | 1) {
    const draft = this.draft()
    const parsed = draft === null ? null : parseCount(draft)
    this.apply((parsed === null || Number.isNaN(parsed) ? this.current() : parsed) + direction * this.step())
  }

  /** The buttons leave focus in the number. */
  protected hold(event: PointerEvent) {
    event.preventDefault()
    this.focus()
  }
  protected keydown(event: KeyboardEvent) {
    if (this.disabled() || this.readonly()) return
    const max = this.max()
    if (event.key === "ArrowUp" || event.key === "ArrowDown") this.stepBy(event.key === "ArrowUp" ? 1 : -1)
    else if (event.key === "Home") this.apply(this.min())
    else if (event.key === "End" && max !== undefined) this.apply(max)
    else if (event.key === "Enter") this.commit(this.input().nativeElement.value)
    else return
    event.preventDefault()
  }
}
