import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, booleanAttribute, computed, effect, input, model, numberAttribute, output, signal, viewChild } from "@angular/core"
import IconClock from "@tabler/icons-angular/icons/IconClock"

import { useAgentControl, type AgentControl } from "@/registry/werewolf/angular/lib/agent-control"
import { FormPart, useFormReset } from "@/registry/werewolf/angular/lib/form"
import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { useId } from "@/registry/werewolf/angular/lib/id"
import { Rest } from "@/registry/werewolf/angular/lib/part"
import { Popover, PopoverContent, PopoverTrigger, Portal } from "@/registry/werewolf/angular/ui/popover"
import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
  fieldDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/time-picker.spec.json. The trigger matches DatePicker: a field that opens a popover.
export const timePickerTriggerBase = [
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
  "aria-invalid:border-border-danger",
].join(" ")

export const timePickerTriggerClassNames = {
  sm: cn(timePickerTriggerBase, "h-element-sm px-md"),
  md: cn(timePickerTriggerBase, "h-element-md px-md"),
  lg: cn(timePickerTriggerBase, "h-element-lg px-md"),
  xl: cn(timePickerTriggerBase, "h-element-xl px-lg"),
}

export type TimePickerSize = keyof typeof timePickerTriggerClassNames

export const timePickerOptionClassName = [
  "flex h-element-sm w-full shrink-0 items-center justify-center rounded-item px-sm",
  "font-sans text-sm text-text-primary tabular-nums",
  "outline-hidden hover:overlay-hover focus-visible:focus-ring",
  "aria-selected:bg-accent aria-selected:text-text-on-accent",
  "transition-control duration-fast ease-standard",
].join(" ")

export const MINUTE_STEPS = [1, 5, 15, 30] as const

export type TimePickerMinuteStep = (typeof MINUTE_STEPS)[number]

export type TimePickerParts = { hour: number; minute: number }

const TIME_VALUE = /^([01]\d|2[0-3]):([0-5]\d)$/

export function parseTime(value: string | undefined): TimePickerParts | undefined {
  if (!value) return undefined
  const match = TIME_VALUE.exec(value)
  if (!match) return undefined
  return { hour: Number(match[1]), minute: Number(match[2]) }
}

export function formatTime(hour: number, minute: number) {
  return padTime(hour) + String.fromCharCode(58) + padTime(minute)
}

export function padTime(value: number) {
  return String(value).padStart(2, "0")
}

export function minuteSteps(step: number) {
  const values: number[] = []
  for (let value = 0; value < 60; value += step) values.push(value)
  return values
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

/** The hours, or the minutes, to pick from. */
@Component({
  selector: "div[wwTimePickerColumn]",
  template: `
    <span [id]="headingId" class="px-sm text-xs font-medium text-text-secondary">{{ label() }}</span>
    <div #list role="listbox" [attr.aria-labelledby]="headingId" [attr.data-slot]="part()" class="flex max-h-48 flex-col overflow-y-auto" (keydown)="keydown($event)">
      @for (value of values(); track value) {
        <button type="button" role="option" [attr.aria-selected]="value === selected()" [attr.tabindex]="value === tabStop() ? 0 : -1" [class]="optionClasses" (focus)="active.set(value)" (click)="pick.emit(value)">{{ padTime(value) }}</button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "flex w-16 flex-col gap-2xs" },
})
export class TimePickerColumn {
  readonly label = input.required<string>()
  readonly values = input.required<readonly number[]>()
  readonly selected = input<number>()
  readonly part = input.required<"hour" | "minute">()
  readonly pick = output<number>()

  private readonly list = viewChild.required<ElementRef<HTMLElement>>("list")
  protected readonly headingId = useId("time-picker-column")
  protected readonly active = signal<number | undefined>(undefined)
  protected readonly tabStop = computed(() => {
    const values = this.values()
    const active = this.active()
    if (active !== undefined && values.includes(active)) return active
    const selected = this.selected()
    return selected !== undefined && values.includes(selected) ? selected : values[0]
  })
  protected readonly optionClasses = timePickerOptionClassName
  protected readonly padTime = padTime

  constructor() {
    // The hour column takes the focus when the panel opens: the picked hour, or 00. The picked option scrolls into view.
    afterNextRender(() => {
      const options = this.options()
      const selected = this.selected()
      const picked = selected === undefined ? undefined : options[this.values().indexOf(selected)]
      if (this.part() === "hour") (picked ?? options[0])?.focus()
      picked?.scrollIntoView?.({ block: "nearest" })
    })
  }

  private options() {
    return Array.from(this.list().nativeElement.querySelectorAll<HTMLButtonElement>('[role="option"]'))
  }
  protected keydown(event: KeyboardEvent) {
    const list = this.list().nativeElement
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const rtl = getComputedStyle(list).direction === "rtl"
      const targetPart = (event.key === "ArrowRight") !== rtl ? "minute" : "hour"
      if (targetPart !== this.part()) {
        const panel = list.parentElement?.parentElement
        const target =
          panel?.querySelector<HTMLButtonElement>(`[data-slot="${targetPart}"] [role="option"][tabindex="0"]`) ??
          panel?.querySelector<HTMLButtonElement>(`[data-slot="${targetPart}"] [role="option"]`)
        if (target) {
          event.preventDefault()
          target.focus()
        }
      }
      return
    }
    const items = this.options()
    const index = items.indexOf(event.target as HTMLButtonElement)
    const last = items.length - 1
    const next = event.key === "Home" ? 0 : event.key === "End" ? last : event.key === "ArrowDown" ? Math.min(index + 1, last) : event.key === "ArrowUp" ? Math.max(index - 1, 0) : null
    if (next === null) return
    event.preventDefault()
    this.active.set(this.values()[next])
    items[next]?.focus()
  }
}

/** A time of day, as "HH:mm": `<ww-time-picker id="start" name="start" [(value)]="start" />`. */
@Component({
  selector: "ww-time-picker",
  imports: [Icon, Popover, PopoverContent, PopoverTrigger, Portal, Rest, TimePickerColumn],
  template: `
    <ng-container wwPopover [open]="open()" [modal]="modal()" (openChange)="setOpen($event)">
      <button
        #trigger
        type="button"
        wwPopoverTrigger
        data-slot="time-picker-trigger"
        [attr.id]="id()"
        [attr.data-placeholder]="current() ? null : ''"
        [disabled]="disabled()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="showInvalid()"
        [class]="classes()"
        [wwRest]="rest"
        (blur)="left()"
      >
        <svg [wwIcon]="IconClock" [size]="size() === 'xl' ? 20 : 16" aria-hidden="true" data-slot="time-picker-icon"></svg>
        <span [id]="valueId" [class]="!current() && !disabled() ? 'truncate text-text-secondary' : 'truncate'">{{ time() || placeholder() }}</span>
      </button>
      <ww-popover-content *wwPortal align="start" [attr.aria-label]="ariaLabel() ?? placeholder()" class="w-auto">
        <div class="flex gap-sm">
          <div wwTimePickerColumn part="hour" [label]="hourLabel()" [values]="hours" [selected]="draft().hour" (pick)="pick('hour', $event)"></div>
          <div wwTimePickerColumn part="minute" [label]="minuteLabel()" [values]="minutes()" [selected]="draft().minute" (pick)="pick('minute', $event)"></div>
        </div>
      </ww-popover-content>
    </ng-container>
    @if (name()) {<input type="hidden" [attr.name]="name()" [value]="time()" [disabled]="disabled()" />}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimePicker extends FormPart {
  /** The time as "HH:mm": bind it with [(value)]. */
  readonly value = model<string>()
  /** Minutes go in steps of 1, 5, 15 or 30. */
  readonly minuteStep = input(5, { transform: numberAttribute })
  readonly placeholder = input("Pick a time")
  readonly modal = input(false, { transform: booleanAttribute })
  readonly size = input<TimePickerSize>("md")
  readonly hourLabel = input("Hours")
  readonly minuteLabel = input("Minutes")

  protected readonly open = signal(false)
  /** What is picked so far while the panel is open. */
  protected readonly draft = signal<Partial<TimePickerParts>>({})
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>("trigger")
  protected readonly valueId = useId("time-picker")
  protected readonly hours = HOURS
  protected readonly minutes = computed(() => minuteSteps(this.minuteStep()))
  protected readonly current = computed(() => parseTime(this.value()))
  protected readonly time = computed(() => {
    const current = this.current()
    return current ? formatTime(current.hour, current.minute) : ""
  })
  // A label replaces the button's text as its name, so the picked time joins the description, ahead of the caller's hint.
  protected readonly describedBy = computed(() => {
    const labeled = this.id() !== undefined || this.ariaLabel() !== null || this.ariaLabelledby() !== null
    return [labeled && this.valueId, this.ariaDescribedby()].filter(Boolean).join(" ") || null
  })
  protected readonly classes = computed(() => cn(timePickerTriggerClassNames[this.size()], this.class()))
  protected readonly IconClock = IconClock

  constructor() {
    super()
    const element = () => this.trigger().nativeElement
    effect(() => {
      if (!MINUTE_STEPS.includes(this.minuteStep() as TimePickerMinuteStep)) throw new RangeError("TimePicker minuteStep must be 1, 5, 15 or 30")
    })
    useFormReset(element, this.value, (initial) => this.value.set(initial))
    useAgentControl((): AgentControl => ({
      kind: "timepicker",
      element,
      state: () => ({ value: this.time() || null, minuteStep: this.minuteStep() }),
      actions: {
        // The same value a person's hour and minute picks commit, so the time has to fall on the minute step.
        setValue: ({ value }) => {
          const parts = typeof value === "string" ? parseTime(value.trim()) : undefined
          if (!parts) throw new Error(`${String(value)} is not a time of day in hours and minutes.`)
          if (parts.minute % this.minuteStep() !== 0) throw new Error(`Minutes go in steps of ${this.minuteStep()}.`)
          this.value.set(formatTime(parts.hour, parts.minute))
        },
      },
    }))
  }

  /** Moves focus to the field. */
  focus(options?: FocusOptions) {
    this.trigger().nativeElement.focus(options)
  }

  protected setOpen(open: boolean) {
    if (open) this.draft.set({ ...this.current() })
    this.open.set(open)
    if (!open) this.leave()
  }
  protected left() {
    if (!this.open()) this.leave()
  }

  protected pick(part: "hour" | "minute", picked: number) {
    const draft = { ...this.draft(), [part]: picked }
    this.draft.set(draft)
    if (draft.hour === undefined || draft.minute === undefined) return
    this.value.set(formatTime(draft.hour, draft.minute))
    if (part === "minute") this.setOpen(false)
  }
}
