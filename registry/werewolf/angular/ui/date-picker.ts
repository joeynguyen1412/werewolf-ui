import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, input, model, numberAttribute, signal, viewChild } from "@angular/core"
import IconCalendar from "@tabler/icons-angular/icons/IconCalendar"
import { format, isSameDay, type Locale } from "date-fns"

import { datePickerControl, useAgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { FieldPart } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { Calendar, type CaptionLayout, type DateDisabled, type DateRange, type WeekStartsOn } from "@/registry/werewolf/angular/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger, Portal } from "@/registry/werewolf/angular/ui/popover"
import { cn } from "@/registry/werewolf/lib/utils"
import { fieldDisabledClassName, fieldFocusClassName, fieldHoverClassName, fieldSurfaceClassName } from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/date-picker.spec.json. A field-looking trigger that opens a Calendar in a Popover.
// The trigger has the same field look as Input md: raised fill, light edge, input font size.
export const datePickerTriggerBase = [
  "relative inline-flex w-96 max-w-full min-w-0 items-center justify-start gap-sm",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "rounded-element",
  fieldSurfaceClassName,
  "font-sans text-input text-text-primary",
  "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  "outline-hidden",
  fieldHoverClassName,
  fieldFocusClassName,
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
  fieldDisabledClassName,
  "disabled:[&_svg]:text-icon-disabled",
  "data-placeholder:text-text-secondary",
  // Invalid draws the danger border, like Input, and keeps it while focused.
  "aria-invalid:border-border-danger",
].join(" ")

export const datePickerTriggerClassNames = {
  sm: cn(datePickerTriggerBase, "h-element-sm px-md"),
  md: cn(datePickerTriggerBase, "h-element-md px-md"),
  lg: cn(datePickerTriggerBase, "h-element-lg px-md"),
  xl: cn(datePickerTriggerBase, "h-element-xl px-lg"),
}

export type DatePickerSize = keyof typeof datePickerTriggerClassNames

// The trigger text: PPP for one date; PP for each end of a range, joined by an en dash. A one-day range shows one date.
export function formatValue(value: Date | DateRange, locale: Locale | undefined): string {
  if (value instanceof Date) return format(value, "PPP", { locale })
  const { from, to } = value
  if (!from) return ""
  if (!to || isSameDay(from, to)) return format(from, "PP", { locale })
  return `${format(from, "PP", { locale })} \u2013 ${format(to, "PP", { locale })}`
}

export function isEmpty(value: Date | DateRange | undefined): boolean {
  return value === undefined || (!(value instanceof Date) && !value.from)
}

/** A field that opens a Calendar: `<ww-date-picker id="due" [(value)]="due" />`, `<ww-date-picker mode="range" [(value)]="stay" />`. */
@Component({
  selector: "ww-date-picker",
  imports: [Calendar, Icon, Popover, PopoverContent, PopoverTrigger, Portal, Rest],
  template: `
    <ng-container wwPopover [open]="open()" [modal]="modal()" (openChange)="setOpen($event)">
      <button
        #trigger
        type="button"
        wwPopoverTrigger
        data-slot="date-picker-trigger"
        [attr.id]="id()"
        [attr.name]="nameInput()"
        [attr.data-placeholder]="empty() ? '' : null"
        [disabled]="off()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="showInvalid()"
        [class]="classes()"
        [wwRest]="rest"
        (blur)="left()"
      >
        <svg [wwIcon]="IconCalendar" [size]="size() === 'xl' ? 20 : 16" aria-hidden="true" data-slot="date-picker-icon"></svg>
        <span [id]="valueId" [class]="empty() && !off() ? 'truncate text-text-secondary' : 'truncate'">{{ shown() }}</span>
      </button>
      <ww-popover-content *wwPortal align="start" [attr.aria-label]="ariaLabel() ?? placeholder()" class="w-auto p-0">
        <ww-calendar
          autofocus
          [mode]="mode()"
          [value]="mode() === 'range' ? draft() : value()"
          [disabled]="disabled()"
          [minDate]="minDate()"
          [maxDate]="maxDate()"
          [locale]="locale()"
          [weekStartsOn]="weekStartsOn()"
          [numberOfMonths]="numberOfMonths()"
          [captionLayout]="captionLayout()"
          [rangeStartLabel]="rangeStartLabel()"
          [rangeEndLabel]="rangeEndLabel()"
          (valueChange)="pick($event)"
        />
      </ww-popover-content>
    </ng-container>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DatePicker extends FieldPart {
  readonly mode = input<"single" | "range">("single")
  /** The picked date, or `{ from, to }` in range mode, once it is complete: bind it with [(value)]. undefined clears it. */
  readonly value = model<Date | DateRange>()
  /** true disables the field; a function receives a date and returns whether that day is disabled. */
  readonly disabled = input<DateDisabled | undefined, DateDisabled | "" | undefined>(undefined, { transform: (value) => (typeof value === "function" || value === undefined ? value : booleanAttribute(value)) })
  /** No day before this date can be picked or navigated to. */
  readonly minDate = input<Date>()
  /** No day after this date can be picked or navigated to. */
  readonly maxDate = input<Date>()
  /** A date-fns Locale object for the value and for month and weekday names. The default is enUS. */
  readonly locale = input<Locale>()
  /** The first day of the week: 0 Sunday or 1 Monday. Follows the locale when not set. */
  readonly weekStartsOn = input<WeekStartsOn | "0" | "1">()
  readonly numberOfMonths = input(1, { transform: numberAttribute })
  readonly captionLayout = input<CaptionLayout>("dropdown")
  /** Words a screen reader hears after the day that starts a range. */
  readonly rangeStartLabel = input("start of range")
  /** Words a screen reader hears after the day that ends a range. */
  readonly rangeEndLabel = input("end of range")
  /** Text shown while nothing is picked. */
  readonly placeholder = input("Pick a date")
  /** Whether the popover blocks interaction outside it. */
  readonly modal = input(false, { transform: booleanAttribute })
  readonly size = input<DatePickerSize>("md")

  protected readonly open = signal(false)
  // Range mode only: the range being picked while the calendar is open. The app hears about it once it is complete.
  protected readonly draft = signal<DateRange | undefined>(undefined)
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>("trigger")
  protected readonly valueId = useId("date-picker")
  protected readonly off = computed(() => this.disabled() === true || Boolean(this.field?.disabled()))
  protected readonly empty = computed(() => isEmpty(this.value()))
  protected readonly shown = computed(() => {
    const value = this.value()
    return value && !isEmpty(value) ? formatValue(value, this.locale()) : this.placeholder()
  })
  // A label (for, aria-label or aria-labelledby) replaces the button's text as its name, so the picked date joins the
  // description, ahead of the caller's hint. Without one the text is the name already.
  protected readonly describedBy = computed(() => {
    const labeled = this.id() !== undefined || this.ariaLabel() !== null || this.ariaLabelledby() !== null
    return [labeled && this.valueId, this.ariaDescribedby()].filter(Boolean).join(" ") || null
  })
  protected readonly classes = computed(() => cn(datePickerTriggerClassNames[this.size()], this.class()))
  protected readonly IconCalendar = IconCalendar

  constructor() {
    super()
    useAgentControl(() =>
      datePickerControl({
        trigger: () => this.trigger().nativeElement,
        mode: this.mode(),
        value: this.value(),
        placeholder: this.placeholder(),
        minDate: this.minDate(),
        maxDate: this.maxDate(),
        disabled: this.off() || this.disabled(),
        onCommit: (next) => {
          this.value.set(next)
          this.open.set(false)
        },
      }),
    )
  }

  /** Moves focus to the field. */
  focus(options?: FocusOptions) {
    this.trigger().nativeElement.focus(options)
  }

  // Opening starts the draft from the value; closing (Escape, a press outside) drops it, so a start without an end never
  // reaches the app.
  protected setOpen(open: boolean) {
    if (open) this.draft.set(this.value() as DateRange | undefined)
    this.open.set(open)
    if (!open) this.leave()
  }
  protected left() {
    if (!this.open()) this.leave()
  }

  protected pick(next: Date | DateRange | undefined) {
    if (this.mode() === "range") this.draft.set(next as DateRange | undefined)
    const complete = next instanceof Date || Boolean(next?.from && next.to)
    // Clicking the picked day, or the day of a one-day range, clears it.
    if (complete || next === undefined) this.value.set(next)
    // A picked date, or a complete range, is the answer; close so the panel never needs a Done button.
    if (complete) this.setOpen(false)
  }
}
