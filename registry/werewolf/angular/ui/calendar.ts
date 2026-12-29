import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, booleanAttribute, computed, effect, inject, input, linkedSignal, model, numberAttribute, signal, untracked, viewChild } from "@angular/core"
import IconChevronDown from "@tabler/icons-angular/icons/IconChevronDown"
import IconChevronLeft from "@tabler/icons-angular/icons/IconChevronLeft"
import IconChevronRight from "@tabler/icons-angular/icons/IconChevronRight"
import { addDays, addMonths, addWeeks, addYears, differenceInCalendarDays, differenceInCalendarMonths, endOfMonth, endOfWeek, endOfYear, format, isSameDay, isSameMonth, isToday, max, min, setMonth, setYear, startOfDay, startOfMonth, startOfWeek, startOfYear, type Locale } from "date-fns"
import { enUS } from "date-fns/locale"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/calendar.spec.json. A thin month grid: a caption row with the previous and next
// month buttons over it, month and year selects in the caption, a row of weekday names, then the weeks of days.
// Picks one date, or a range with mode range. The grid, its labels and its keyboard follow the React component's
// date library, so both render the same markup and read the same to a screen reader.
export const calendarRootClassName = "relative w-fit p-md font-sans text-text-primary"

// Several months sit side by side from sm and stack below it.
export const calendarMonthsClassName = "flex flex-col gap-xl sm:flex-row"

// A month paged in with the previous or next button starts faded out and spacing-lg toward the side it comes from
// (data-paging, set for one frame), then settles into place over duration-medium with ease-enter. It only fades under
// reduced motion. Paging from the keyboard changes the month at once.
export const calendarMonthClassName = [
  "flex flex-col gap-sm",
  "transition-[opacity,translate] duration-medium ease-enter data-paging:transition-none data-paging:opacity-0",
  "motion-safe:ltr:data-[paging=next]:translate-x-(--spacing-lg) motion-safe:ltr:data-[paging=previous]:-translate-x-(--spacing-lg)",
  "motion-safe:rtl:data-[paging=next]:-translate-x-(--spacing-lg) motion-safe:rtl:data-[paging=previous]:translate-x-(--spacing-lg)",
].join(" ")

// The caption row; the navigation buttons are laid over it, from edge to edge of the padding.
export const calendarCaptionClassName = "flex h-element-md items-center justify-center"

// The month and year shown in the caption. In a select this is the visible stand-in: the native select sits on top
// of it, invisible, so the operating system draws the option list. pointer-events-none lets that select take the click.
export const calendarCaptionLabelClassName =
  "pointer-events-none inline-flex items-center gap-2xs text-sm font-medium text-text-primary [&_svg]:text-icon-secondary"

export const calendarDropdownsClassName =
  "flex items-center justify-center gap-xs [&>span]:text-sm [&>span]:font-medium [&>span]:text-text-primary"

// As tall as the caption row. min-w keeps two selects from sharing one touch target. The date library always writes
// data-disabled, as "false" when navigation is on, so the disabled styles match the value, not the attribute.
export const calendarDropdownRootClassName = [
  "relative inline-flex h-element-md min-w-(--size-target-min) items-center justify-center rounded-element px-xs",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:overlay-hover active:overlay-pressed",
  "has-focus-visible:focus-ring",
  "data-[disabled=true]:pointer-events-none data-[disabled=true]:[&_svg]:text-icon-disabled",
].join(" ")

// The select fills the row and, on touch, grows to size-target-min without changing the row's height.
export const calendarDropdownClassName = [
  "absolute top-1/2 left-0 h-full w-full min-h-(--size-target-min) -translate-y-1/2 cursor-pointer opacity-0 outline-hidden",
].join(" ")

// As tall as the caption row, so the sm navigation buttons center on the month name (on touch too, where md grows).
export const calendarNavClassName =
  "pointer-events-none absolute inset-x-md top-md flex h-element-md items-center justify-between"

// An icon button under 44px keeps its look and grows its target to size-target-min, like Button.
export const calendarNavButtonClassName = [
  "pointer-events-auto relative inline-flex aspect-square h-element-sm items-center justify-center rounded-element",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring hover:overlay-hover active:overlay-pressed",
  "aria-disabled:pointer-events-none",
  // The svg carries its own color class, so the disabled color targets the svg too.
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary aria-disabled:[&_svg]:text-icon-disabled",
].join(" ")

export const calendarGridClassName = "w-full border-collapse"

export const calendarWeekdayClassName = "p-0 pb-xs text-center text-xs font-medium text-text-secondary"

// The grid cell of one day. The cell carries the selected fill (aria-selected is on the cell, not the button).
export const calendarDayClassName = [
  "p-0 text-center align-middle",
  "rounded-element",
  "aria-selected:bg-accent aria-selected:text-text-on-accent",
].join(" ")

// The button inside the day cell: the md control height, square. Inside a selected cell the hover and pressed
// overlays are the accent solid's own, not the neutral ones. Today's border follows the text color so it remains
// visible on selected and range fills, with the keyboard focus ring outside it.
export const calendarDayButtonBase = [
  "inline-flex aspect-square h-element-md items-center justify-center rounded-element border border-transparent font-medium text-sm",
  "[[data-today]_&]:border-current",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
]

export const calendarDayButtonClassName = [
  ...calendarDayButtonBase,
  "[[data-selected]_&]:hover:overlay-hover-on-accent [[data-selected]_&]:active:overlay-pressed-on-accent",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

// Range mode. Every day in a range has aria-selected and data-selected, so the fills come from the range modifier
// classes below, one fill per cell, and the cell has no corners of its own. The on-accent overlays read the
// data-range-end attribute CalendarDayButton sets on the two ends (and on a start that has no end yet); the muted
// middle keeps the neutral overlays.
export const calendarRangeDayClassName = "p-0 text-center align-middle"

export const calendarRangeDayButtonClassName = [
  ...calendarDayButtonBase,
  "data-range-end:hover:overlay-hover-on-accent data-range-end:active:overlay-pressed-on-accent",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

// The ends: the accent solid, rounded on the outer side and square toward the band. A one-day range gets both.
export const calendarRangeStartClassName = "rounded-s-element bg-accent text-text-on-accent"

export const calendarRangeEndClassName = "rounded-e-element bg-accent text-text-on-accent"

// The days between the ends: one continuous band, square at both ends of each week row.
export const calendarRangeMiddleClassName = "bg-accent-muted text-text-on-muted"

// The start before an end is picked looks like a single pick.
export const calendarRangeAnchorClassName = "rounded-element bg-accent text-text-on-accent"

/** A function disables single days; true disables the whole calendar. */
export type DateDisabled = boolean | ((date: Date) => boolean)

/** 0 is Sunday, 1 is Monday. */
export type WeekStartsOn = 0 | 1

// The public captionLayout values. Hyphenated names stay object keys: a quoted value would be read as a class.
export const CAPTION_LAYOUT = {
  label: true,
  dropdown: true,
  "dropdown-months": true,
  "dropdown-years": true,
} as const

/** label is the month and year as text. The other three put a select on the month, the year, or both. */
export type CaptionLayout = keyof typeof CAPTION_LAYOUT

export const YEAR_CAPTION = {
  dropdown: true,
  "dropdown-years": true,
} as const satisfies Partial<Record<CaptionLayout, true>>

// A year select needs a start and an end. Without them the date library stops at the end of this year, so the grid
// could not move into a later year. One hundred years each way covers a lifetime and a long booking horizon.
// minDate and maxDate replace either side.
export const CAPTION_YEAR_SPAN = 100

export function captionNavigation(minDate: Date | undefined, maxDate: Date | undefined, captionLayout: CaptionLayout) {
  const years = captionLayout in YEAR_CAPTION
  const today = new Date()
  return {
    startMonth: minDate ? startOfMonth(minDate) : years ? startOfYear(addYears(today, -CAPTION_YEAR_SPAN)) : undefined,
    endMonth: maxDate ? endOfMonth(maxDate) : years ? endOfYear(addYears(today, CAPTION_YEAR_SPAN)) : undefined,
  }
}

export type DateRange = { from: Date | undefined; to?: Date | undefined }

// Joins words with a hyphen: the class check reads every hyphenated word in a string as a Tailwind class.
const DASH = String.fromCharCode(45)

const hyphenated = (words: string) => words.split(" ").map((word) => word.replace("_", DASH))

// Locales that write the year before the month: their caption puts the year select first too.
const YEAR_FIRST_LOCALES = new Set(hyphenated("eu hu ja ja_Hira ja_JP ko ko_KR lt lt_LT lv lv_LV mn mn_MN zh zh_CN zh_HK zh_TW"))

/** The class name prefix of the date library the React component uses, kept so both render the same classes. */
export const RDP = `rdp${DASH}`

// The layouts that put a month select, or a year select, in the caption.
export const MONTH_CAPTION = {
  dropdown: true,
  "dropdown-months": true,
} as const satisfies Partial<Record<CaptionLayout, true>>

/** The date library's settings for one calendar: its locale and the first day of the week. */
export type DateOptions = { locale: Locale; weekStartsOn: WeekStartsOn }

export function dateOptions(locale: Locale | undefined, weekStartsOn: WeekStartsOn | undefined): DateOptions {
  const lang = locale ?? enUS
  return { locale: lang, weekStartsOn: weekStartsOn ?? ((lang.options?.weekStartsOn ?? 0) as WeekStartsOn) }
}

export const yearFirst = (options: DateOptions) => YEAR_FIRST_LOCALES.has(options.locale.code ?? "")

/** The caption and the name of a month grid: "December 2026", or the locale's own order for year-first locales. */
export function formatMonthYear(date: Date, options: DateOptions): string {
  const code = options.locale.code
  if (code && YEAR_FIRST_LOCALES.has(code)) {
    try {
      return new Intl.DateTimeFormat(code, { month: "long", year: "numeric" }).format(date)
    } catch {
      // Falls back to the pattern below.
    }
  }
  return format(date, yearFirst(options) ? "y LLLL" : "LLLL y", options)
}

/** One day cell: its date, the month whose grid it sits in, and whether it belongs to a neighboring month. */
export type CalendarDay = { date: Date; displayMonth: Date; outside: boolean; key: string }

export type CalendarMonth = { date: Date; weeks: CalendarDay[][] }

/** The weeks of each displayed month, each from the first day of its week to the last. */
export function buildMonths(first: Date, count: number, options: DateOptions): CalendarMonth[] {
  return Array.from({ length: count }, (_, index) => {
    const month = addMonths(first, index)
    const start = startOfWeek(startOfMonth(month), options)
    const end = endOfWeek(endOfMonth(month), options)
    const weeks: CalendarDay[][] = []
    for (let day = start; day <= end; day = addDays(day, 1)) {
      if (weeks.length === 0 || weeks[weeks.length - 1].length === 7) weeks.push([])
      weeks[weeks.length - 1].push({ date: day, displayMonth: month, outside: !isSameMonth(day, month), key: `${isoDay(day)}_${isoMonth(month)}` })
    }
    return { date: month, weeks }
  })
}

export const isoDay = (date: Date) => format(date, ["yyyy", "MM", "dd"].join(DASH))

export const isoMonth = (date: Date) => format(date, ["yyyy", "MM"].join(DASH))

/** The seven weekday dates of the week this calendar starts on, for the header row. */
export function weekdays(options: DateOptions): Date[] {
  const start = startOfWeek(new Date(), options)
  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

/** True when the day can't be picked: before minDate, after maxDate, or disabled by the caller. */
export function isDisabledDay(date: Date, disabled: DateDisabled | undefined, minDate: Date | undefined, maxDate: Date | undefined): boolean {
  if (minDate && differenceInCalendarDays(date, minDate) < 0) return true
  if (maxDate && differenceInCalendarDays(date, maxDate) > 0) return true
  if (disabled === true) return true
  return typeof disabled === "function" ? disabled(date) : false
}

/** Whether a date falls in a range; without its ends when excludeEnds is true. */
export function rangeIncludes(range: DateRange | undefined, date: Date, excludeEnds = false): boolean {
  const { from, to } = range ?? {}
  if (from && to) {
    const [a, b] = differenceInCalendarDays(to, from) < 0 ? [to, from] : [from, to]
    const inside = differenceInCalendarDays(date, a) >= 0 && differenceInCalendarDays(b, date) >= 0
    return excludeEnds ? inside && !isSameDay(date, a) && !isSameDay(date, b) : inside
  }
  if (!excludeEnds && (from || to)) return isSameDay(date, (from ?? to)!)
  return false
}

/** The first month shown: the picked date's, kept inside the months the calendar can navigate to. */
export function initialMonth(selected: Date | undefined, navStart: Date | undefined, navEnd: Date | undefined, count: number): Date {
  let month = startOfMonth(selected ?? new Date())
  if (navEnd && differenceInCalendarMonths(navEnd, month) < count - 1) month = addMonths(navEnd, -(count - 1))
  if (navStart && differenceInCalendarMonths(month, navStart) < 0) month = navStart
  return startOfMonth(month)
}

/** The month the previous button goes to, or undefined at the first month the calendar can show. */
export function previousMonth(first: Date, navStart: Date | undefined): Date | undefined {
  if (navStart && differenceInCalendarMonths(first, navStart) <= 0) return undefined
  return addMonths(first, -1)
}

/** The month the next button goes to, or undefined when the last month the calendar can show is already in view. */
export function nextMonth(first: Date, navEnd: Date | undefined, count: number): Date | undefined {
  if (navEnd && differenceInCalendarMonths(navEnd, first) < count) return undefined
  return addMonths(first, 1)
}

export type MoveBy = "day" | "week" | "month" | "year" | "startOfWeek" | "endOfWeek"

/**
 * The day a key moves focus to from refDate: by a day, a week, a month or a year, or to the start or end of the week,
 * skipping disabled days, and never past the months the calendar can navigate to.
 */
export function nextFocus(moveBy: MoveBy, after: boolean, refDate: Date, navStart: Date | undefined, navEnd: Date | undefined, isDisabled: (date: Date) => boolean, options: DateOptions): Date | undefined {
  let date = refDate
  for (let attempt = 0; attempt <= 365; attempt++) {
    const step = after ? 1 : -1
    const moved = {
      day: () => addDays(date, step),
      week: () => addWeeks(date, step),
      month: () => addMonths(date, step),
      year: () => addYears(date, step),
      startOfWeek: () => startOfWeek(date, options),
      endOfWeek: () => endOfWeek(date, options),
    }[moveBy]()
    date = startOfDay(!after && navStart ? max([navStart, moved]) : after && navEnd ? min([navEnd, moved]) : moved)
    if (!isDisabled(date)) return date
  }
  return undefined
}

export function monthOptions(month: Date, navStart: Date | undefined, navEnd: Date | undefined, options: DateOptions) {
  return Array.from({ length: 12 }, (_, value) => {
    const date = new Date(month.getFullYear(), value, 1)
    return {
      value,
      label: format(date, "LLLL", options),
      disabled: Boolean((navStart && date < startOfMonth(navStart)) || (navEnd && date > startOfMonth(navEnd))),
    }
  })
}

export function yearOptions(navStart: Date | undefined, navEnd: Date | undefined, options: DateOptions) {
  if (!navStart || !navEnd) return []
  const years: { value: number; label: string; disabled: boolean }[] = []
  for (let year = startOfYear(navStart).getFullYear(); year <= endOfYear(navEnd).getFullYear(); year++)
    years.push({ value: year, label: format(new Date(year, 0, 1), "yyyy", options), disabled: false })
  return years
}

type Modifiers = Record<"focused" | "disabled" | "hidden" | "outside" | "today" | "rangeAnchor" | "selected" | "range_start" | "range_end" | "range_middle", boolean>

const RANGE_CLASSES: Partial<Record<keyof Modifiers, string>> = {
  rangeAnchor: calendarRangeAnchorClassName,
  range_start: calendarRangeStartClassName,
  range_end: calendarRangeEndClassName,
  range_middle: calendarRangeMiddleClassName,
}

const KEYS: Record<string, [MoveBy, boolean, MoveBy?]> = {
  ArrowLeft: ["day", false, "month"],
  ArrowRight: ["day", true, "month"],
  ArrowUp: ["week", false, "year"],
  ArrowDown: ["week", true, "year"],
  PageUp: ["month", false, "year"],
  PageDown: ["month", true, "year"],
  Home: ["startOfWeek", false],
  End: ["endOfWeek", true],
}

/** A month to pick a date or a range in: `<ww-calendar [(value)]="date" />`, `<ww-calendar mode="range" [(value)]="stay" />`. */
@Component({
  selector: "ww-calendar",
  imports: [Icon, Rest],
  template: `
    <div #root [class]="classes()" [attr.lang]="options().locale.code" [attr.data-mode]="mode()" [attr.data-multiple-months]="numberOfMonths() > 1 || null" data-slot="calendar" [wwRest]="rest">
      <div [class]="monthsClasses">
        <nav [class]="navClasses" aria-label="Navigation bar">
          <button type="button" [class]="navButtonClasses" [attr.tabindex]="previous() ? null : -1" aria-label="Go to the Previous Month" [attr.aria-disabled]="previous() ? null : 'true'" (click)="page('previous', $event)">
            <svg [wwIcon]="IconChevronLeft" size="16" aria-hidden="true" class="pointer-events-none"></svg>
          </button>
          <button type="button" [class]="navButtonClasses" [attr.tabindex]="next() ? null : -1" aria-label="Go to the Next Month" [attr.aria-disabled]="next() ? null : 'true'" (click)="page('next', $event)">
            <svg [wwIcon]="IconChevronRight" size="16" aria-hidden="true" class="pointer-events-none"></svg>
          </button>
        </nav>
        @for (month of shown(); track month.key) {
          <div [class]="monthClasses">
            <div [class]="captionClasses">
              @if (captionLayout() === "label") {
                <span [class]="captionLabelClasses" role="status" aria-live="polite">{{ month.label }}</span>
              } @else {
                <div [class]="dropdownsClasses">
                  @for (control of month.controls; track control.kind) {
                    @if (control.select) {
                      <span data-disabled="false" [class]="dropdownRootClasses">
                        <select #select [class]="dropdownClasses" [attr.aria-label]="control.kind === 'month' ? 'Choose the Month' : 'Choose the Year'" (change)="goTo(control.kind, month.date, select.value)">
                          @for (option of control.options; track option.value) {<option [value]="option.value" [disabled]="option.disabled" [selected]="option.value === control.value">{{ option.label }}</option>}
                        </select>
                        <span [class]="captionLabelClasses" aria-hidden="true">{{ control.label }}<svg [wwIcon]="IconChevronDown" size="16" aria-hidden="true" class="pointer-events-none"></svg></span>
                      </span>
                    } @else {
                      <span>{{ control.label }}</span>
                    }
                  }
                  <!-- The live region that reads the month out when it changes, hidden as the React component's date library hides it. -->
                  <span role="status" aria-live="polite" style="border: 0; clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; width: 1px; white-space: nowrap; word-wrap: normal">{{ month.label }}</span>
                </div>
              }
            </div>
            <table role="grid" [attr.aria-multiselectable]="mode() === 'range'" [attr.aria-label]="month.label" [class]="gridClasses">
              <thead aria-hidden="true">
                <tr [class]="names.weekdays">
                  @for (weekday of weekdays(); track weekday.name) {<th [attr.aria-label]="weekday.name" [class]="weekdayClasses" scope="col">{{ weekday.short }}</th>}
                </tr>
              </thead>
              <tbody [class]="names.weeks">
                @for (week of month.weeks; track week[0].key) {
                  <tr [class]="names.week">
                    @for (day of week; track day.key) {
                      @let m = day.modifiers;
                      <td
                        role="gridcell"
                        [class]="day.classes"
                        [attr.aria-selected]="m.selected || null"
                        [attr.data-day]="day.iso"
                        [attr.data-month]="day.outside ? day.isoMonth : null"
                        [attr.data-selected]="m.selected || null"
                        [attr.data-disabled]="m.disabled || null"
                        [attr.data-hidden]="m.hidden || null"
                        [attr.data-outside]="m.outside || null"
                        [attr.data-focused]="m.focused || null"
                        [attr.data-today]="m.today || null"
                      >
                        @if (!m.hidden) {
                          <button
                            type="button"
                            [class]="dayButtonClasses()"
                            [disabled]="m.disabled && !m.focused"
                            [attr.aria-disabled]="(m.focused && m.disabled) || null"
                            [attr.tabindex]="day.iso === tabStop() ? 0 : -1"
                            [attr.data-range-end]="m.range_start || m.range_end || m.rangeAnchor ? '' : null"
                            [attr.aria-label]="day.label"
                            (click)="pick(day)"
                            (focus)="focused.set(day.date)"
                            (blur)="leaveDay(day.date)"
                            (keydown)="keydown($event, day.date)"
                          >{{ day.number }}</button>
                        }
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Calendar extends Part {
  /** single picks one date; range picks a start and an end. */
  readonly mode = input<"single" | "range">("single")
  /** The picked date, or `{ from, to }` in range mode: bind it with [(value)]. Setting it to undefined clears the pick. */
  readonly value = model<Date | DateRange>()
  /** true disables every day; a function receives a date and returns whether that day is disabled. */
  readonly disabled = input<DateDisabled | undefined, DateDisabled | "" | undefined>(undefined, { transform: (value) => (typeof value === "function" ? value : value === undefined ? undefined : booleanAttribute(value)) })
  /** No day before this date can be picked or navigated to. */
  readonly minDate = input<Date>()
  /** No day after this date can be picked or navigated to. */
  readonly maxDate = input<Date>()
  /** A date-fns Locale object for month and weekday names. The default is enUS. */
  readonly locale = input<Locale>()
  /** The first day of the week: 0 Sunday or 1 Monday. Follows the locale when not set. */
  readonly weekStartsOn = input<WeekStartsOn | undefined, WeekStartsOn | "0" | "1" | undefined>(undefined, { transform: (value) => (value === undefined ? undefined : (Number(value) as WeekStartsOn)) })
  /** How many months show at once, side by side from sm and stacked below it. Two suit ranges that cross a month. */
  readonly numberOfMonths = input(1, { transform: (value: number | string | undefined) => numberAttribute(value, 1) })
  /**
   * How the caption moves between months. dropdown is a month select and a year select. dropdown-months and
   * dropdown-years show one select and leave the other as text. label is the month and year as text.
   */
  readonly captionLayout = input<CaptionLayout, CaptionLayout | undefined>("dropdown", { transform: (value) => value ?? "dropdown" })
  /** Words a screen reader hears after the day that starts a range. */
  readonly rangeStartLabel = input("start of range")
  /** Words a screen reader hears after the day that ends a range. */
  readonly rangeEndLabel = input("end of range")
  readonly autofocus = input(false, { transform: booleanAttribute })

  private readonly root = viewChild.required<ElementRef<HTMLElement>>("root")
  private readonly injector = inject(Injector)
  private readonly range = computed(() => (this.mode() === "range" ? (this.value() as DateRange | undefined) : undefined))
  private readonly single = computed(() => (this.mode() === "single" ? (this.value() as Date | undefined) : undefined))
  protected readonly options = computed(() => dateOptions(this.locale(), this.weekStartsOn()))
  private readonly bounds = computed(() => captionNavigation(this.minDate(), this.maxDate(), this.captionLayout()))
  // Starts at the picked month, and from then on only the person moves it.
  private readonly firstMonth = linkedSignal<null, Date>({
    source: () => null,
    computation: () => {
      return untracked(() => initialMonth(this.range()?.from ?? this.single(), this.bounds().startMonth, this.bounds().endMonth, this.numberOfMonths()))
    },
  })
  private readonly months = computed(() => buildMonths(this.firstMonth(), this.numberOfMonths(), this.options()))
  protected readonly previous = computed(() => previousMonth(this.firstMonth(), this.bounds().startMonth))
  protected readonly next = computed(() => nextMonth(this.firstMonth(), this.bounds().endMonth, this.numberOfMonths()))
  protected readonly focused = signal<Date | null>(null)
  private readonly lastFocused = signal<Date | null>(null)

  protected readonly weekdays = computed(() => {
    const options = this.options()
    return weekdays(options).map((day) => ({ name: format(day, "cccc", options), short: format(day, "cccccc", options) }))
  })
  /** The months as they are drawn: everything a cell shows, worked out once each time something changes. */
  protected readonly shown = computed(() => {
    const options = this.options()
    return this.months().map((month) => ({
      key: isoMonth(month.date),
      date: month.date,
      label: formatMonthYear(month.date, options),
      controls: this.captionControls(month.date),
      weeks: month.weeks.map((week) =>
        week.map((day) => {
          const modifiers = this.modifiersOf(day)
          return { ...day, modifiers, iso: isoDay(day.date), isoMonth: isoMonth(day.date), number: format(day.date, "d", options), label: this.dayLabel(day, modifiers), classes: this.dayClasses(modifiers) }
        }),
      ),
    }))
  })
  // The one day in the grid that takes Tab: the focused one, then the last focused, a picked one, today, or the first day
  // that can be picked.
  protected readonly tabStop = computed(() => {
    const [focused, last] = [this.focused(), this.lastFocused()]
    const days = this.months()
      .flatMap((month) => month.weeks.flat())
      .filter((day) => !day.outside && !this.isDisabled(day.date))
      .map((day) => day.date)
    const found = (focused && days.find((day) => isSameDay(focused, day))) ?? (last && days.find((day) => isSameDay(last, day))) ?? days.find((day) => this.isSelected(day)) ?? days.find((day) => isToday(day)) ?? days[0]
    return found ? isoDay(found) : null
  })

  protected readonly classes = computed(() => cn(`${RDP}root`, calendarRootClassName, this.class()))
  protected readonly dayButtonClasses = computed(() => (this.mode() === "range" ? calendarRangeDayButtonClassName : calendarDayButtonClassName))
  protected readonly dropdownClasses = cn(calendarDropdownClassName, "cursor-pointer")
  protected readonly monthsClasses = calendarMonthsClassName
  protected readonly monthClasses = calendarMonthClassName
  protected readonly navClasses = calendarNavClassName
  protected readonly navButtonClasses = calendarNavButtonClassName
  protected readonly captionClasses = calendarCaptionClassName
  protected readonly captionLabelClasses = calendarCaptionLabelClassName
  protected readonly dropdownsClasses = calendarDropdownsClassName
  protected readonly dropdownRootClasses = calendarDropdownRootClassName
  protected readonly gridClasses = calendarGridClassName
  protected readonly weekdayClasses = calendarWeekdayClassName
  protected readonly names = { weekdays: `${RDP}weekdays`, weeks: `${RDP}weeks`, week: `${RDP}week` }
  protected readonly IconChevronDown = IconChevronDown
  protected readonly IconChevronLeft = IconChevronLeft
  protected readonly IconChevronRight = IconChevronRight

  constructor() {
    super()
    afterNextRender(() => {
      if (this.autofocus()) this.root().nativeElement.querySelector<HTMLButtonElement>('td button[tabindex="0"]')?.focus()
    })
    effect(() => {
      const { startMonth, endMonth } = this.bounds()
      const current = untracked(() => this.firstMonth())
      const clamped = initialMonth(current, startMonth, endMonth, this.numberOfMonths())
      if (!isSameMonth(clamped, current)) this.firstMonth.set(clamped)
      const active = untracked(() => this.focused())
      if (active && this.isDisabled(active)) this.focused.set(null)
    })
  }

  private isDisabled(date: Date) {
    return isDisabledDay(date, this.disabled(), this.minDate(), this.maxDate())
  }
  private isSelected(date: Date) {
    const single = this.single()
    return this.mode() === "range" ? rangeIncludes(this.range(), date) : Boolean(single && isSameDay(single, date))
  }

  private modifiersOf({ date, outside }: CalendarDay): Modifiers {
    const { from, to } = this.range() ?? {}
    const focused = this.focused()
    return {
      focused: !outside && Boolean(focused && isSameDay(focused, date)),
      disabled: this.isDisabled(date),
      // Days of the neighboring months take their place in the grid, empty.
      hidden: outside,
      outside,
      today: isToday(date),
      // The start of a range that has no end yet looks like a single pick.
      rangeAnchor: Boolean(from && !to && isSameDay(from, date)),
      selected: this.isSelected(date),
      range_start: Boolean(from && to && isSameDay(date, from)),
      range_end: Boolean(from && to && isSameDay(date, to)),
      range_middle: rangeIncludes(this.range(), date, true),
    }
  }
  private dayClasses(modifiers: Modifiers) {
    const range = this.mode() === "range"
    const names = [range ? calendarRangeDayClassName : calendarDayClassName]
    for (const [key, on] of Object.entries(modifiers) as [keyof Modifiers, boolean][]) if (on) names.push((range && RANGE_CLASSES[key]) || RDP + key)
    return names.join(" ")
  }
  private dayLabel({ date }: CalendarDay, m: Modifiers) {
    let label = format(date, "PPPP", this.options())
    if (m.today) label = `Today, ${label}`
    if (m.selected) label = `${label}, selected`
    if (m.range_start || m.rangeAnchor) label = `${label}, ${this.rangeStartLabel()}`
    if (m.range_end) label = `${label}, ${this.rangeEndLabel()}`
    return label
  }
  /** The month and year controls of a caption, in the locale's order. */
  private captionControls(month: Date) {
    const options = this.options()
    const { startMonth, endMonth } = this.bounds()
    const controls = [
      { kind: "month" as const, select: this.captionLayout() in MONTH_CAPTION, label: format(month, "LLLL", options), value: month.getMonth(), options: monthOptions(month, startMonth, endMonth, options) },
      { kind: "year" as const, select: this.captionLayout() in YEAR_CAPTION, label: format(month, "yyyy", options), value: month.getFullYear(), options: yearOptions(startMonth, endMonth, options) },
    ]
    return yearFirst(options) ? controls.reverse() : controls
  }

  private goToMonth(date: Date) {
    const { startMonth, endMonth } = this.bounds()
    let month = startOfMonth(date)
    if (startMonth && month < startOfMonth(startMonth)) month = startOfMonth(startMonth)
    if (endMonth && month > startOfMonth(endMonth)) month = startOfMonth(endMonth)
    this.firstMonth.set(month)
  }
  protected goTo(kind: "month" | "year", month: Date, value: string) {
    this.goToMonth(kind === "month" ? setMonth(startOfMonth(month), Number(value)) : setYear(startOfMonth(month), Number(value)))
  }
  // Paging with the previous and next buttons: each month starts from the side it comes from (data-paging, see
  // calendarMonthClassName), then transitions to its place. From the keyboard (detail 0) the month changes at once.
  protected page(direction: "next" | "previous", event: MouseEvent) {
    const target = direction === "next" ? this.next() : this.previous()
    if (!target) return
    this.goToMonth(target)
    if (event.detail === 0) return
    requestAnimationFrame(() => {
      const root = this.root().nativeElement
      const months = Array.from(root.querySelectorAll("table"), (grid) => grid.parentElement!)
      for (const month of months) month.dataset["paging"] = direction
      root.getBoundingClientRect()
      for (const month of months) delete month.dataset["paging"]
    })
  }

  private rangeHasDisabled(from: Date, to: Date) {
    for (let offset = 0; offset <= differenceInCalendarDays(to, from); offset++) if (this.isDisabled(addDays(from, offset))) return true
    return false
  }
  protected pick({ date, modifiers }: CalendarDay & { modifiers: Modifiers }) {
    if (modifiers.disabled) return
    if (this.mode() === "single") {
      const single = this.single()
      return this.value.set(single && isSameDay(single, date) ? undefined : date)
    }
    const { from, to } = this.range() ?? {}
    let picked: DateRange | undefined
    // The first click only ever sets the start, and a click after a complete range starts a new one.
    if ((from && to) || !from) picked = from && to && isSameDay(from, to) && isSameDay(date, from) ? undefined : { from: date, to: undefined }
    else picked = differenceInCalendarDays(date, from) < 0 ? { from: date, to: from } : { from, to: date }
    // A range never spans a disabled day; such a second click starts a new range instead.
    if (picked?.from && picked.to && this.rangeHasDisabled(picked.from, picked.to)) picked = { from: date, to: undefined }
    this.value.set(picked)
  }

  protected leaveDay(date: Date) {
    this.focused.set(null)
    this.lastFocused.set(date)
  }
  protected keydown(event: KeyboardEvent, date: Date) {
    const move = KEYS[event.key]
    if (!move) return
    event.preventDefault()
    event.stopPropagation()
    const [by, after, withShift] = move
    const root = this.root().nativeElement
    const flip = (event.key === "ArrowLeft" || event.key === "ArrowRight") && (root.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir") || getComputedStyle(root).direction) === "rtl"
    const { startMonth, endMonth } = this.bounds()
    const target = nextFocus(event.shiftKey && withShift ? withShift : by, flip ? !after : after, date, startMonth, endMonth, (day) => this.isDisabled(day), this.options())
    if (!target) return
    const months = this.months()
    if (target < months[0].date) this.goToMonth(target)
    else if (startOfMonth(target) > months[months.length - 1].date) this.goToMonth(addMonths(target, 1 - this.numberOfMonths()))
    this.focused.set(target)
    afterNextRender(() => root.querySelector<HTMLElement>(`td[data-day="${isoDay(target)}"]:not([data-outside]) button`)?.focus(), { injector: this.injector })
  }
}
