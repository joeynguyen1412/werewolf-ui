import { NgTemplateOutlet } from "@angular/common"
import { ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, TemplateRef, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, model, numberAttribute, signal, untracked, viewChild, type OnInit } from "@angular/core"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"
import IconChevronUp from "@tabler/icons-angular/icons/IconChevronUp"
import IconRuler3 from "@tabler/icons-angular/icons/IconRuler3"
import { cva } from "class-variance-authority"

import { createStepButtons } from "@/registry/werewolf/lib/number-input-hold"
import { numberControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { isTemplate, type Content } from "@/registry/werewolf/angular/lib/content"
import { FormPart } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest, listenAfterApp } from "@/registry/werewolf/angular/lib/part"
import { Button } from "@/registry/werewolf/angular/ui/button"
import { inputTextDisabledClassName, inputTextVariants } from "@/registry/werewolf/angular/ui/input"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldHasFocusClassName,
  fieldDataDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/number-input.spec.json. The root owns the field box; the nested text input stays
// transparent and lets the root show its focus, disabled, invalid and read-only states.
export const numberInputVariants = cva(
  [
    "relative flex w-full min-w-0 items-center gap-xs",
    fieldSurfaceClassName,
    "rounded-element transition-control duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    fieldDataDisabledClassName,
    "has-aria-invalid:border-border-danger",
    "data-read-only:bg-background-surface",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm px-xs",
        md: "h-element-md px-xs",
        lg: "h-element-lg px-xs",
        xl: "h-element-xl px-sm",
      },
    },
    defaultVariants: { size: "md" },
  },
)

export const numberInputInputClassName = [
  "h-full min-w-0 flex-1 bg-transparent px-sm text-start font-sans text-input text-text-primary tabular-nums outline-hidden",
  "placeholder:text-text-secondary disabled:text-text-disabled read-only:text-text-secondary",
].join(" ")

// One step per 8px. Shift quadruples that distance. Vertical travel slows the drag: 48px away doubles the
// distance per step, so a long drag can stay precise without a second control. Alt steps by largeStep instead.
export const SCRUB_PIXELS_PER_STEP = 8

export const SCRUB_FINE = 4

export const SCRUB_VERTICAL_RANGE = 48

export const SCRUB_CLICK_SLOP = 4

export function scrubPixelsPerStep(shift: boolean, deltaY: number) {
  return SCRUB_PIXELS_PER_STEP * (shift ? SCRUB_FINE : 1) * (1 + Math.abs(deltaY) / SCRUB_VERTICAL_RANGE)
}

export function scrubStepSize(alt: boolean, step: number, largeStep: number) {
  return alt ? largeStep : step
}

// An ancestor dir wins over the document, so a left-to-right field in a right-to-left page still drags right to increase.
export function scrubDirection(element: HTMLElement) {
  let node: HTMLElement | null = element
  while (node) {
    const dir = node.getAttribute("dir")
    if (dir === "rtl") return -1
    if (dir === "ltr") return 1
    node = node.parentElement
  }
  return document.documentElement.getAttribute("dir") === "rtl" ? -1 : 1
}

// The drag cursor belongs to the whole field when scrub is on, so the value, the icon and the stepper share it.
export const numberInputScrubCursorClassName = "cursor-ew-resize"

export const numberInputScrubberClassName = [
  "relative flex h-full w-5 shrink-0 touch-none select-none items-center justify-center pointer-coarse:w-(--size-target-min)",
  "rounded-inner text-icon-secondary transition-control duration-fast ease-standard",
  "in-data-disabled:text-icon-disabled",
  "in-data-dragging:text-icon-primary",
  // The handle is shorter than the touch target on sm and md, so the hit area grows without changing the icon.
  "before:absolute before:top-1/2 before:left-1/2 before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
].join(" ")

export const numberInputStepButtonClassName = [
  // Square halves meet the rules. The field radius clips the outer corners, so the buttons stay radius-none.
  "rounded-none border-0 text-icon-primary [&_svg]:text-icon-primary transition-control duration-fast ease-standard",
  "hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
  "disabled:border-0 disabled:bg-transparent disabled:text-icon-disabled disabled:[&_svg]:text-icon-disabled",
  // Button grows a ::before to size-target-min. On a stacked pair that layer covers the other chevron,
  // so it does not take presses. Each button is only its own half of the column.
  "relative before:pointer-events-none",
  "h-auto min-h-0 w-full flex-1 aspect-auto",
].join(" ")

// The rules live on the column, so a disabled arrow cannot erase them. bg-border is not a fill, so the lines are borders.
// -ms-xs cancels the field gap, and -me-* cancels the end padding, so the vertical line meets the value and the field edge.
// gap-0 would delete the bound gap-xs class, so the column uses margin instead.
export const numberInputStepButtonsClassName = [
  // 32px wide, so a pill radius clips the corner and not the chevrons. The lines match the field edge.
  "relative flex h-full w-8 shrink-0 flex-col-reverse border-s border-border-strong pointer-coarse:w-(--size-target-min)",
  "before:pointer-events-none before:absolute before:inset-x-0 before:top-1/2 before:z-base before:h-px before:-translate-y-1/2 before:border-t before:border-border-strong",
].join(" ")

const MINUS = String.fromCharCode(45)

export function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatEditingNumber(value: number, locale: string, options?: Intl.NumberFormatOptions) {
  const { minimumFractionDigits, maximumFractionDigits, minimumSignificantDigits, maximumSignificantDigits } = options ?? {}
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumFractionDigits,
    // The default of 3 would cut a finer value while it is edited. 12 is as far as step rounding goes.
    maximumFractionDigits: maximumFractionDigits ?? Math.max(12, minimumFractionDigits ?? 0),
    minimumSignificantDigits,
    maximumSignificantDigits,
  }).format(value)
}

function replaceAll(value: string, search: string, replacement: string) {
  return search ? value.split(search).join(replacement) : value
}

export function parseLocalizedNumber(raw: string, locale: string): number | null {
  const text = raw.trim()
  if (!text) return null

  const parts = new Intl.NumberFormat(locale).formatToParts(-1234567.89)
  const groups = new Set(parts.filter((part) => part.type === "group").map((part) => part.value))
  const decimal = parts.find((part) => part.type === "decimal")?.value ?? "."
  const minus = parts.find((part) => part.type === "minusSign")?.value ?? MINUS
  const digits = new Map<string, string>()
  const digitFormatter = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 0 })
  for (let digit = 0; digit <= 9; digit += 1) digits.set(digitFormatter.format(digit), String(digit))

  let normalized = text
  for (const [localized, ascii] of digits) normalized = replaceAll(normalized, localized, ascii)
  for (const group of groups) normalized = replaceAll(normalized, group, "")
  normalized = replaceAll(normalized, minus, MINUS)
  normalized = replaceAll(normalized, decimal, ".").replace(/[\u061c\u200e\u200f\u2066-\u2069]/g, "").replace(/\s/g, "")

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return Number.NaN
  const value = Number(normalized)
  return Number.isFinite(value) ? value : Number.NaN
}

function decimalPlaces(value: number) {
  const text = String(value).toLowerCase()
  if (text.includes(`e${MINUS}`)) return Number(text.split(`e${MINUS}`)[1])
  return text.split(".")[1]?.length ?? 0
}

export function roundedToStep(value: number, step: number, origin: number) {
  const places = Math.min(12, Math.max(decimalPlaces(step), decimalPlaces(origin)))
  const factor = 10 ** places
  const scaledStep = step * factor
  const rounded = Math.round((value * factor - origin * factor) / scaledStep) * scaledStep + origin * factor
  return Number((rounded / factor).toFixed(places))
}

type Scrub = {
  pointerId: number
  lastX: number
  startX: number
  startY: number
  pending: number
  base: number | null
  startValue: number | null
  startDraft: string | null
  startInvalid: boolean
  asked: number | null
  moved: boolean
  alt: boolean
  direction: number
  cursor: string
  userSelect: string
  listening: AbortController
}

const whenNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value))

/** A number to type, step or drag: `<ww-number-input aria-label="Guests" min="1" [(value)]="guests" />`, where an empty field is null. */
@Component({
  selector: "ww-number-input",
  imports: [Button, Icon, NgTemplateOutlet, Rest],
  template: `
    <div
      #root
      data-slot="number-input"
      [attr.data-size]="size()"
      [attr.data-disabled]="disabled() || null"
      [attr.data-read-only]="readonly() || null"
      [attr.data-dragging]="scrubbing() || null"
      [class]="classes()"
    >
      @if (leading(); as text) {<span [id]="leadingId" data-slot="number-input-leading" data-position="leading" [class]="textClasses('leading')">@if (isTemplate(text)) {<ng-container [ngTemplateOutlet]="text" />} @else {{{ text }}}</span>}
      @if (scrubs()) {
        <span data-slot="number-input-scrubber" aria-hidden="true" [class]="scrubberClasses"><svg [wwIcon]="IconRuler3" [size]="size() === 'xl' ? 20 : 16" aria-hidden="true" [class]="size() === 'xl' ? 'size-icon-lg shrink-0' : 'size-icon-md shrink-0'"></svg></span>
      }
      <!-- The default follows the value, so a form reset leaves the text in step with what is submitted. -->
      <input
        #input
        data-slot="number-input-input"
        type="text"
        role="spinbutton"
        [id]="inputId()"
        [attr.data-size]="size()"
        [attr.inputmode]="whole() ? 'numeric' : 'decimal'"
        [attr.placeholder]="placeholder() ?? null"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-valuenow]="current()"
        [attr.aria-valuemin]="min() ?? null"
        [attr.aria-valuemax]="max() ?? null"
        [attr.aria-valuetext]="formatted() || null"
        [attr.aria-invalid]="draftInvalid() ? 'true' : showInvalid()"
        [value]="text()"
        [defaultValue]="text()"
        [disabled]="disabled()"
        [readOnly]="readonly() || scrubbing()"
        [required]="required()"
        [class]="inputClasses()"
        [wwRest]="rest"
        (focus)="focus$()"
        (input)="typed($event)"
        (blur)="blur$()"
      />
      @if (steps()) {
        <span data-slot="number-input-buttons" [class]="buttonsClasses()">
          @for (direction of directions; track direction) {
            <button
              wwButton
              type="button"
              variant="ghost"
              size="sm"
              iconOnly
              tabindex="-1"
              [attr.aria-label]="direction < 0 ? decrementLabel() : incrementLabel()"
              [attr.aria-controls]="inputId()"
              [disabled]="stepDisabled(direction)"
              [class]="buttonClasses()"
              (click)="stepButtons.click(direction)"
              (pointerdown)="stepButtons.press(direction, $event.button)"
              (pointerup)="stepButtons.release(direction)"
              (pointercancel)="stepButtons.cancel()"
              (pointerleave)="stepButtons.leave()"
            ><svg [wwIcon]="direction < 0 ? IconChevronDown : IconChevronUp" size="12" aria-hidden="true" class="size-icon-sm shrink-0"></svg></button>
          }
        </span>
      }
      @if (trailing(); as text) {<span [id]="trailingId" data-slot="number-input-trailing" data-position="trailing" [class]="textClasses('trailing')">@if (isTemplate(text)) {<ng-container [ngTemplateOutlet]="text" />} @else {{{ text }}}</span>}
      @if (name(); as name) {<input type="hidden" [name]="name" [value]="current() ?? ''" [disabled]="disabled()" />}
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberInput extends FormPart implements OnInit {
  /** The number: bind it with [(value)]. null when the field is empty. */
  readonly value = model<number | null>(null)
  readonly min = input<number | undefined, unknown>(undefined, { transform: whenNumber })
  readonly max = input<number | undefined, unknown>(undefined, { transform: whenNumber })
  readonly step = input(1, { transform: numberAttribute })
  /** PageUp, PageDown and Alt while scrubbing step by this much. Default step × 10. */
  readonly largeStep = input<number | undefined, unknown>(undefined, { transform: whenNumber })
  /** A typed value outside min and max is pulled in on blur. Off, the field keeps it and shows as invalid. Default true. */
  readonly clampOnBlur = input(true, { transform: booleanAttribute })
  readonly readonly = input(false, { transform: booleanAttribute })
  readonly placeholder = input<string>()
  readonly showStepButtons = input(true, { transform: booleanAttribute })
  /** A ruler handle at the start: drag sideways on the field to change the value. */
  readonly scrub = input(false, { transform: booleanAttribute })
  readonly decrementLabel = input("Decrease")
  readonly incrementLabel = input("Increase")
  /** The locale that formats and reads the number. Default the page's lang. */
  readonly locale = input<string>()
  readonly formatOptions = input<Intl.NumberFormatOptions>()
  /** Fixed text before the value, such as a currency. Read out with the field as its description. */
  readonly leadingText = input<Content>()
  /** Fixed text after the value, such as a unit. */
  readonly trailingText = input<Content>()
  /** Fixed text before the value, such as a currency. Read out with the field as its description. */
  readonly leadingTextTemplate = contentChild("leadingText", { read: TemplateRef, descendants: false })
  /** Fixed text after the value, such as a unit. */
  readonly trailingTextTemplate = contentChild("trailingText", { read: TemplateRef, descendants: false })
  readonly size = input<"sm" | "md" | "lg" | "xl">("md")

  private readonly page = inject(DOCUMENT)
  private readonly language = computed(() => this.locale() || this.page.documentElement.lang || "en")
  protected readonly current = computed(() => this.value() ?? null)
  private readonly focused = signal(false)
  // Typed text that is not committed yet, or that could not be. null shows the value the app holds.
  private readonly draft = signal<string | null>(null)
  protected readonly draftInvalid = signal(false)
  protected readonly scrubbing = signal(false)
  private drag: Scrub | null = null

  private readonly actualStep = computed(() => (this.step() > 0 && Number.isFinite(this.step()) ? this.step() : 1))
  private readonly actualLargeStep = computed(() => {
    const large = this.largeStep()
    return large !== undefined && large > 0 && Number.isFinite(large) ? large : this.actualStep() * 10
  })
  protected readonly formatted = computed(() => {
    const value = this.current()
    return value === null ? "" : formatNumber(value, this.language(), this.formatOptions())
  })
  protected readonly text = computed(() => {
    const value = this.current()
    return this.draft() ?? (this.focused() && value !== null ? formatEditingNumber(value, this.language(), this.formatOptions()) : this.formatted())
  })
  protected readonly whole = computed(() => Number.isInteger(this.actualStep()) && (this.min() ?? -1) >= 0)

  private readonly generatedId = useId("number-input")
  protected readonly inputId = computed(() => this.id() ?? this.generatedId)
  protected readonly leadingId = `${this.generatedId}_leading`
  protected readonly trailingId = `${this.generatedId}_trailing`
  protected readonly leading = computed(() => this.leadingTextTemplate() ?? this.leadingText())
  protected readonly trailing = computed(() => this.trailingTextTemplate() ?? this.trailingText())
  protected readonly describedBy = computed(() => [this.ariaDescribedby(), this.leading() ? this.leadingId : null, this.trailing() ? this.trailingId : null].filter(Boolean).join(" ") || null)

  protected readonly scrubs = computed(() => this.scrub() && !this.readonly())
  protected readonly steps = computed(() => this.showStepButtons() && !this.readonly())
  protected readonly directions = [-1, 1] as const
  protected readonly stepButtons = createStepButtons((direction) => this.stepBy(direction))

  private readonly root = viewChild.required<ElementRef<HTMLElement>>("root")
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>("input")

  protected readonly classes = computed(() =>
    cn(
      numberInputVariants({ size: this.size() }),
      (this.leading() || this.trailing()) && "gap-0 overflow-hidden",
      this.steps() && "overflow-hidden",
      this.scrubs() && [numberInputScrubCursorClassName, "touch-none select-none data-disabled:cursor-default"],
      this.leading() && "ps-0",
      this.trailing() && "pe-0",
      this.class(),
    ),
  )
  protected readonly inputClasses = computed(() => cn(numberInputInputClassName, this.scrubs() && [numberInputScrubCursorClassName, "touch-none select-none disabled:cursor-default"]))
  protected readonly buttonsClasses = computed(() =>
    cn(numberInputStepButtonsClassName, !this.leading() && !this.trailing() && "-ms-xs", !this.trailing() && (this.size() === "xl" ? "-me-sm" : "-me-xs")),
  )
  protected readonly buttonClasses = computed(() => cn(numberInputStepButtonClassName, this.scrubs() && numberInputScrubCursorClassName))
  protected readonly scrubberClasses = numberInputScrubberClassName
  protected readonly isTemplate = isTemplate
  // A 16px chevron would cross the half-height rule, so the arrows stay at 12px.
  protected readonly IconChevronDown = IconChevronDown
  protected readonly IconChevronUp = IconChevronUp
  protected readonly IconRuler3 = IconRuler3

  constructor() {
    super()
    useAgentControl(() =>
      numberControl({
        kind: "numberinput",
        element: () => this.root().nativeElement,
        input: () => this.inputRef().nativeElement,
        value: this.current(),
        min: this.min(),
        max: this.max(),
        step: this.actualStep(),
        readOnly: this.readonly(),
        // The value an agent gives lands as a typed value followed by Enter: clamped and rounded to the step.
        set: (next) => {
          if (next !== null) this.settle(this.normalize(next, true))
          else if (this.current() !== null) this.settle(null)
          else this.clearDraft()
        },
        stepBy: (direction) => this.stepBy(direction),
        clearable: true,
      }),
    )
    listenAfterApp("keydown", (event) => this.keydown(event))
    // Buttons that go away send no release or leave, so the hold ends here.
    effect(() => {
      if (!this.steps()) this.cancelHold()
      else if (this.disabled()) this.leaveHold()
    })
    // A drag ends as soon as the field stops being draggable, with or without a further move.
    effect(() => {
      if (this.disabled() || !this.scrubs()) untracked(() => this.release(false))
    })
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.cancelHold = () => this.stepButtons.cancel()
      this.leaveHold = () => this.stepButtons.leave()
      this.root().nativeElement.addEventListener("pointerdown", (event) => this.boxPointerdown(event), { capture: true })
      destroyRef.onDestroy(() => {
        this.stepButtons.cancel()
        this.release(false)
      })
    })
  }
  // Nothing is held before the page is there.
  private cancelHold = () => {}
  private leaveHold = () => {}

  ngOnInit() {
    const [min, max] = [this.min(), this.max()]
    if (min !== undefined && max !== undefined && max <= min) throw new RangeError("NumberInput max must be greater than min")
  }

  /** The `<input>` itself. */
  get element() {
    return this.inputRef().nativeElement
  }
  focus(options?: FocusOptions) {
    this.element.focus(options)
  }

  protected textClasses(position: "leading" | "trailing") {
    return cn(inputTextVariants({ position, size: this.size() }), this.disabled() && inputTextDisabledClassName)
  }

  private normalize(value: number, clamp: boolean) {
    const inRange = (next: number) => (clamp ? Math.min(this.max() ?? Number.POSITIVE_INFINITY, Math.max(this.min() ?? Number.NEGATIVE_INFINITY, next)) : next)
    return inRange(roundedToStep(inRange(value), this.actualStep(), this.min() ?? 0))
  }
  private setDraft(text: string | null, invalid = false) {
    this.draft.set(text)
    this.draftInvalid.set(invalid)
    // Text that comes and goes before the next redraw would be left in the field.
    const field = this.element
    if (field.value !== this.text()) field.value = this.text()
  }
  private clearDraft() {
    this.setDraft(null)
  }
  // Every committed change goes through here, so the field then shows what the app holds.
  private settle(next: number | null) {
    this.value.set(next)
    this.clearDraft()
  }
  private commit(reason: "enter" | "blur") {
    const draft = this.draft()
    // Without typed text there is nothing to commit. A cleared field already reported null as it was cleared.
    if (draft === null) return
    if (this.disabled() || this.readonly() || !draft.trim()) return this.clearDraft()
    const parsed = parseLocalizedNumber(draft, this.language())
    const outOfRange = parsed !== null && (parsed < (this.min() ?? Number.NEGATIVE_INFINITY) || parsed > (this.max() ?? Number.POSITIVE_INFINITY))
    if (parsed === null || Number.isNaN(parsed) || (reason === "blur" && !this.clampOnBlur() && outOfRange)) return this.draftInvalid.set(true)
    this.settle(this.normalize(parsed, true))
  }
  /** The number in the field: typed, or else the value. */
  private inField() {
    const draft = this.draft()
    const typed = draft !== null && !this.draftInvalid() ? parseLocalizedNumber(draft, this.language()) : null
    return typed !== null && Number.isFinite(typed) ? typed : this.current()
  }

  private stepBy(direction: -1 | 1, amount = this.actualStep()) {
    if (this.disabled() || this.readonly()) return
    const base = this.inField() ?? (direction > 0 ? (this.min() ?? 0) - amount : (this.max() ?? this.min() ?? 0) + amount)
    const next = this.normalize(base + direction * amount, true)
    if (next !== this.current()) this.settle(next)
  }
  protected stepDisabled(direction: -1 | 1) {
    const value = this.current()
    if (this.disabled() || this.readonly()) return true
    return value !== null && (direction < 0 ? value <= (this.min() ?? Number.NEGATIVE_INFINITY) : value >= (this.max() ?? Number.POSITIVE_INFINITY))
  }

  private keydown(event: KeyboardEvent) {
    // While an input method composes, Enter and the arrows belong to it.
    if (event.target !== this.element || this.disabled() || this.readonly() || event.isComposing || event.keyCode === 229) return
    const { key } = event
    const bound = key === "Home" ? this.min() : key === "End" ? this.max() : undefined
    if (key === "ArrowUp" || key === "PageUp") this.stepBy(1, key === "PageUp" ? this.actualLargeStep() : undefined)
    else if (key === "ArrowDown" || key === "PageDown") this.stepBy(-1, key === "PageDown" ? this.actualLargeStep() : undefined)
    else if (bound !== undefined) this.settle(this.normalize(bound, true))
    else if (key === "Enter") this.commit("enter")
    else return
    event.preventDefault()
  }

  protected focus$() {
    this.clearDraft()
    this.focused.set(true)
  }
  protected typed(event: Event) {
    const next = (event.target as HTMLInputElement).value
    // Reported once: when text turns into none.
    if (!next.trim() && this.text().trim()) this.value.set(null)
    this.draft.set(next)
    this.draftInvalid.set(false)
  }
  protected blur$() {
    this.focused.set(false)
    if (!this.drag) {
      this.commit("blur")
      this.leave()
    }
  }

  // The box is the visible field, so a press on its padding focuses the text; with scrub on, it starts a drag.
  private boxPointerdown(event: PointerEvent) {
    const target = event.target as HTMLElement
    if (target.closest("button, a, select, textarea")) return
    if (this.scrubs()) return this.startScrub(event)
    if (target.closest("input")) return
    event.preventDefault()
    this.element.focus()
  }

  // Scrubbing: a horizontal drag on the field steps the value, Shift for finer steps, Alt for large ones, Escape puts it back.
  private startScrub(event: PointerEvent) {
    if (event.button !== 0 || this.disabled() || this.readonly() || this.drag) return
    event.preventDefault()
    event.stopPropagation()
    const field = this.element
    const { style } = this.page.body
    const listening = new AbortController()
    const drag: Scrub = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      startX: event.clientX,
      startY: event.clientY,
      pending: 0,
      base: this.inField(),
      startValue: this.current(),
      startDraft: this.draft(),
      startInvalid: this.draftInvalid(),
      asked: this.current(),
      moved: false,
      alt: event.altKey,
      direction: scrubDirection(field),
      cursor: style.cursor,
      userSelect: style.userSelect,
      listening,
    }
    this.drag = drag
    this.scrubbing.set(true)
    field.readOnly = true
    // Blur would leave typed text behind in an unfocused field, and the focus after a click would drop it.
    if (drag.startDraft === null && event.target === field && this.page.activeElement === field) field.blur()
    this.page.body.style.cursor = "ew-resize"
    style.userSelect = "none"

    const { signal } = listening
    const end = (pointer: PointerEvent) => {
      if (pointer.pointerId !== drag.pointerId) return
      this.reach(drag, pointer)
      this.release(false)
      // A press without a drag is a click: it focuses the field to type.
      if (!drag.moved && pointer.type !== "pointercancel") field.focus()
    }
    this.page.addEventListener("pointermove", (pointer) => this.scrubTo(drag, pointer), { signal })
    this.page.addEventListener("pointerup", end, { signal })
    this.page.addEventListener("pointercancel", end, { signal })
    this.page.addEventListener(
      "keydown",
      (key) => {
        if (key.key !== "Escape") return
        key.preventDefault()
        key.stopPropagation()
        this.release(true)
      },
      { capture: true, signal },
    )
    try {
      this.root().nativeElement.setPointerCapture(event.pointerId)
    } catch {
      // A pointer made by a script has nothing to capture.
    }
  }
  // Once past the click slop the press is a drag, also if the pointer comes back.
  private reach(drag: Scrub, pointer: PointerEvent) {
    drag.moved ||= Math.abs(pointer.clientX - drag.startX) >= SCRUB_CLICK_SLOP || Math.abs(pointer.clientY - drag.startY) >= SCRUB_CLICK_SLOP
  }
  private scrubTo(drag: Scrub, pointer: PointerEvent) {
    if (pointer.pointerId !== drag.pointerId) return
    this.reach(drag, pointer)
    if (pointer.altKey !== drag.alt) {
      drag.pending = 0
      drag.alt = pointer.altKey
    }
    const deltaX = pointer.clientX - drag.lastX
    drag.lastX = pointer.clientX
    if (deltaX === 0) return
    // Travel past a bound is not owed: it would have to be dragged back before the value moved again.
    if (drag.base === (drag.pending > 0 ? this.max() : this.min())) drag.pending = 0
    drag.pending += (deltaX * drag.direction) / scrubPixelsPerStep(pointer.shiftKey, pointer.clientY - drag.startY)
    const whole = Math.trunc(drag.pending)
    if (whole === 0) return
    drag.pending -= whole
    const next = this.normalize((drag.base ?? this.min() ?? 0) + whole * scrubStepSize(drag.alt, this.actualStep(), this.actualLargeStep()), true)
    if (Object.is(next, drag.base)) {
      drag.pending = 0
      return
    }
    drag.base = next
    drag.asked = next
    this.settle(next)
  }
  private release(revert: boolean) {
    const { drag } = this
    if (!drag) return
    this.drag = null
    drag.listening.abort()
    const { style } = this.page.body
    style.cursor = drag.cursor
    style.userSelect = drag.userSelect
    this.element.readOnly = this.readonly()
    this.scrubbing.set(false)
    if (!revert) return
    // A drag that never asked for another value has none to undo, unless the app changed it meanwhile.
    if (drag.asked !== drag.startValue || this.current() !== drag.startValue) this.value.set(drag.startValue)
    this.setDraft(drag.startDraft, drag.startInvalid)
  }
}
