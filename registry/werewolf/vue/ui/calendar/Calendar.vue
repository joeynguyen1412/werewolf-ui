<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onMounted, ref, watch, type CSSProperties } from "vue"
import { addMonths, differenceInCalendarDays, format, isSameDay, isSameMonth, isToday, setMonth, setYear, startOfMonth } from "date-fns"
import { IconChevronDown, IconChevronLeft, IconChevronRight } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  buildMonths,
  calendarCaptionClassName,
  calendarCaptionLabelClassName,
  calendarDayButtonClassName,
  calendarDayClassName,
  calendarDropdownClassName,
  calendarDropdownRootClassName,
  calendarDropdownsClassName,
  calendarGridClassName,
  calendarMonthClassName,
  calendarMonthsClassName,
  calendarNavButtonClassName,
  calendarNavClassName,
  calendarRangeAnchorClassName,
  calendarRangeDayButtonClassName,
  calendarRangeDayClassName,
  calendarRangeEndClassName,
  calendarRangeMiddleClassName,
  calendarRangeStartClassName,
  calendarRootClassName,
  calendarWeekdayClassName,
  captionNavigation,
  dateOptions,
  formatMonthYear,
  initialMonth,
  isDisabledDay,
  isoDay,
  isoMonth,
  monthOptions,
  nextFocus,
  nextMonth,
  previousMonth,
  rangeIncludes,
  weekdays,
  yearFirst,
  yearOptions,
  MONTH_CAPTION,
  RDP,
  YEAR_CAPTION,
  type CalendarDay,
  type CalendarProps,
  type DateRange,
  type MoveBy,
} from "."

const {
  mode = "single",
  value: valueProp,
  defaultValue,
  disabled,
  minDate,
  maxDate,
  locale,
  weekStartsOn,
  numberOfMonths = 1,
  captionLayout = "dropdown",
  rangeStartLabel = "start of range",
  rangeEndLabel = "end of range",
  autoFocus = false,
  class: className,
} = defineProps<CalendarProps>()
const emit = defineEmits<{ "update:value": [value: Date | DateRange | undefined] }>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}
const internal = ref<Date | DateRange | undefined>(defaultValue)
const selected = computed(() => (isControlled() ? valueProp : internal.value))
const range = computed(() => (mode === "range" ? (selected.value as DateRange | undefined) : undefined))
const single = computed(() => (mode === "single" ? (selected.value as Date | undefined) : undefined))

const options = computed(() => dateOptions(locale, weekStartsOn))
const nav = computed(() => captionNavigation(minDate, maxDate, captionLayout))
const root = ref<HTMLElement | null>(null)
const initialTarget = selected.value
const firstMonth = ref(
  initialMonth(
    mode === "range" ? (initialTarget as DateRange | undefined)?.from : (initialTarget as Date | undefined),
    nav.value.startMonth,
    nav.value.endMonth,
    numberOfMonths,
  ),
)
const months = computed(() => buildMonths(firstMonth.value, numberOfMonths, options.value))
const previous = computed(() => previousMonth(firstMonth.value, nav.value.startMonth))
const next = computed(() => nextMonth(firstMonth.value, nav.value.endMonth, numberOfMonths))
const focused = ref<Date | null>(null)
const lastFocused = ref<Date | null>(null)

const isDisabled = (date: Date) => isDisabledDay(date, disabled, minDate, maxDate)

function isSelected(date: Date) {
  return mode === "range" ? rangeIncludes(range.value, date) : Boolean(single.value && isSameDay(single.value, date))
}

type Modifiers = {
  focused: boolean
  disabled: boolean
  hidden: boolean
  outside: boolean
  today: boolean
  rangeAnchor: boolean
  selected: boolean
  range_start: boolean
  range_end: boolean
  range_middle: boolean
}

function modifiersOf(day: CalendarDay): Modifiers {
  const { from, to } = range.value ?? {}
  const both = Boolean(from && to)
  return {
    focused: !day.outside && Boolean(focused.value && isSameDay(focused.value, day.date)),
    disabled: isDisabled(day.date),
    // Days of the neighboring months take their place in the grid, empty.
    hidden: day.outside,
    outside: day.outside,
    today: isToday(day.date),
    // The start of a range that has no end yet looks like a single pick.
    rangeAnchor: mode === "range" && Boolean(from && !to && isSameDay(from, day.date)),
    selected: isSelected(day.date),
    range_start: mode === "range" && both && isSameDay(day.date, from!),
    range_end: mode === "range" && both && isSameDay(day.date, to!),
    range_middle: mode === "range" && rangeIncludes(range.value, day.date, true),
  }
}

const RANGE_CLASSES: Partial<Record<keyof Modifiers, string>> = {
  rangeAnchor: calendarRangeAnchorClassName,
  range_start: calendarRangeStartClassName,
  range_end: calendarRangeEndClassName,
  range_middle: calendarRangeMiddleClassName,
}
function dayClass(m: Modifiers) {
  const names = [mode === "range" ? calendarRangeDayClassName : calendarDayClassName]
  for (const [key, active] of Object.entries(m) as [keyof Modifiers, boolean][]) {
    if (!active) continue
    const own = mode === "range" ? RANGE_CLASSES[key] : undefined
    if (own) names.push(own)
    else if (key !== "rangeAnchor" && !key.startsWith("range_")) names.push(RDP + key)
  }
  return names.join(" ")
}

function dayLabel(day: CalendarDay, m: Modifiers) {
  let label = format(day.date, "PPPP", options.value)
  if (m.today) label = `Today, ${label}`
  if (m.selected) label = `${label}, selected`
  if (m.range_start || m.rangeAnchor) label = `${label}, ${rangeStartLabel}`
  if (m.range_end) label = `${label}, ${rangeEndLabel}`
  return label
}

// The one day in the grid that takes Tab: the focused one, then the last focused, a picked one, today, or the first
// day that can be picked.
const focusTarget = computed(() => {
  let target: Date | undefined
  let priority = -1
  let first: Date | undefined
  for (const month of months.value)
    for (const week of month.weeks)
      for (const day of week) {
        if (day.outside || isDisabled(day.date)) continue
        first ??= day.date
        const date = day.date
        if (focused.value && isSameDay(focused.value, date) && priority < 3) [target, priority] = [date, 3]
        else if (lastFocused.value && isSameDay(lastFocused.value, date) && priority < 2) [target, priority] = [date, 2]
        else if (isSelected(date) && priority < 1) [target, priority] = [date, 1]
        else if (isToday(date) && priority < 0) [target, priority] = [date, 0]
      }
  return target ?? first
})

function goToMonth(date: Date) {
  let month = startOfMonth(date)
  if (nav.value.startMonth && month < startOfMonth(nav.value.startMonth)) month = startOfMonth(nav.value.startMonth)
  if (nav.value.endMonth && month > startOfMonth(nav.value.endMonth)) month = startOfMonth(nav.value.endMonth)
  firstMonth.value = month
}

watch([() => nav.value.startMonth?.getTime(), () => nav.value.endMonth?.getTime(), () => numberOfMonths], () => {
  const clamped = initialMonth(firstMonth.value, nav.value.startMonth, nav.value.endMonth, numberOfMonths)
  if (!isSameMonth(clamped, firstMonth.value)) firstMonth.value = clamped
  if (focused.value && isDisabled(focused.value)) focused.value = null
})

// Paging with the previous and next buttons: each month starts from the side it comes from (data-paging, see
// calendarMonthClassName), then transitions to its place. From the keyboard (detail 0) the month changes at once.
function page(direction: "next" | "previous", event: MouseEvent) {
  const target = direction === "next" ? next.value : previous.value
  if (!target) return
  goToMonth(target)
  if (event.detail === 0) return
  requestAnimationFrame(() => {
    const monthElements = [...(root.value?.querySelectorAll("table") ?? [])].flatMap((grid) => grid.parentElement ?? [])
    for (const month of monthElements) month.dataset.paging = direction
    root.value?.getBoundingClientRect()
    for (const month of monthElements) delete month.dataset.paging
  })
}

function rangeHasDisabled(from: Date, to: Date) {
  for (let offset = 0; offset <= differenceInCalendarDays(to, from); offset++) if (isDisabled(new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset))) return true
  return false
}

function pick(date: Date) {
  let picked: Date | DateRange | undefined
  if (mode === "single") picked = single.value && isSameDay(single.value, date) ? undefined : date
  else {
    const current = range.value
    const from = current?.from
    const to = current?.to
    // The first click only ever sets the start, and a click after a complete range starts a new one.
    if ((from && to) || !from) picked = from && to && isSameDay(from, to) && isSameDay(date, from) ? undefined : { from: date, to: undefined }
    else if (isSameDay(from, date)) picked = { from, to: date }
    else picked = differenceInCalendarDays(date, from) < 0 ? { from: date, to: from } : { from, to: date }
    // A range never spans a disabled day; such a second click starts a new range instead.
    if (picked?.from && picked.to && rangeHasDisabled(picked.from, picked.to)) picked = { from: date, to: undefined }
  }
  if (!isControlled()) internal.value = picked
  emit("update:value", picked)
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
function onDayKeyDown(event: KeyboardEvent, date: Date) {
  const move = KEYS[event.key]
  if (!move) return
  event.preventDefault()
  event.stopPropagation()
  const [by, after, withShift] = move
  const rtl = Boolean(
    root.value &&
      (root.value.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir") ||
        (typeof getComputedStyle !== "undefined" && getComputedStyle(root.value).direction)) === "rtl",
  )
  const flip = rtl && (event.key === "ArrowLeft" || event.key === "ArrowRight")
  const target = nextFocus(event.shiftKey && withShift ? withShift : by, flip ? !after : after, date, nav.value.startMonth, nav.value.endMonth, isDisabled, options.value)
  if (!target) return
  const shown = months.value
  if (target < shown[0].date) goToMonth(target)
  else if (startOfMonth(target) > shown[shown.length - 1].date) goToMonth(addMonths(target, -(numberOfMonths - 1)))
  focused.value = target
  const iso = isoDay(target)
  nextTick(() => [...(root.value?.querySelectorAll("td") ?? [])].find((cell) => cell.dataset.day === iso && cell.dataset.outside === undefined)?.querySelector("button")?.focus())
}

function onDayFocus(date: Date) {
  focused.value = date
}
function onDayBlur(date: Date) {
  focused.value = null
  lastFocused.value = date
}

onMounted(() => {
  if (autoFocus) root.value?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus()
})

const multiSelectable = computed(() => mode === "range")
// The month and year controls of each caption, in the locale's order.
function captionControls(month: Date) {
  const monthSelect = captionLayout in MONTH_CAPTION
  const yearSelect = captionLayout in YEAR_CAPTION
  const controls = [
    { kind: "month" as const, select: monthSelect, label: format(month, "LLLL", options.value), value: month.getMonth(), options: monthOptions(month, nav.value.startMonth, nav.value.endMonth, options.value) },
    { kind: "year" as const, select: yearSelect, label: format(month, "yyyy", options.value), value: month.getFullYear(), options: yearOptions(nav.value.startMonth, nav.value.endMonth, options.value) },
  ]
  return yearFirst(options.value) ? controls.reverse() : controls
}
function onSelectChange(kind: "month" | "year", month: Date, event: Event) {
  const picked = Number((event.target as HTMLSelectElement).value)
  goToMonth(kind === "month" ? setMonth(startOfMonth(month), picked) : setYear(startOfMonth(month), picked))
}
// The live region that reads the month out when it changes, hidden as the React component's date library hides it.
const liveRegion: { style: CSSProperties } = { style: { border: 0, clip: "rect(0 0 0 0)", height: "1px", margin: "-1px", overflow: "hidden", padding: 0, position: "absolute", width: "1px", whiteSpace: "nowrap", wordWrap: "normal" } }
const sameMonth = isSameMonth
</script>

<template>
  <div
    ref="root"
    :class="cn(RDP + 'root', calendarRootClassName, className)"
    :lang="options.locale.code"
    :data-mode="mode"
    :data-multiple-months="numberOfMonths > 1 ? 'true' : undefined"
    data-slot="calendar"
  >
    <div :class="calendarMonthsClassName">
      <nav :class="calendarNavClassName" aria-label="Navigation bar">
        <button
          type="button"
          :class="calendarNavButtonClassName"
          :tabindex="previous ? undefined : -1"
          aria-label="Go to the Previous Month"
          :aria-disabled="previous ? undefined : 'true'"
          @click="page('previous', $event)"
        >
          <IconChevronLeft :size="16" aria-hidden="true" class="pointer-events-none" />
        </button>
        <button
          type="button"
          :class="calendarNavButtonClassName"
          :tabindex="next ? undefined : -1"
          aria-label="Go to the Next Month"
          :aria-disabled="next ? undefined : 'true'"
          @click="page('next', $event)"
        >
          <IconChevronRight :size="16" aria-hidden="true" class="pointer-events-none" />
        </button>
      </nav>
      <div v-for="month in months" :key="isoMonth(month.date)" :class="calendarMonthClassName">
        <div :class="calendarCaptionClassName">
          <span v-if="captionLayout === 'label'" :class="calendarCaptionLabelClassName" role="status" aria-live="polite">{{ formatMonthYear(month.date, options) }}</span>
          <div v-else :class="calendarDropdownsClassName">
            <template v-for="control in captionControls(month.date)" :key="control.kind">
              <span v-if="control.select" data-disabled="false" :class="calendarDropdownRootClassName">
                <select
                  :class="cn(calendarDropdownClassName, 'cursor-pointer')"
                  :aria-label="control.kind === 'month' ? 'Choose the Month' : 'Choose the Year'"
                  @change="onSelectChange(control.kind, month.date, $event)"
                >
                  <option v-for="option in control.options" :key="option.value" :value="option.value" :disabled="option.disabled || undefined" :selected="option.value === control.value">
                    {{ option.label }}
                  </option>
                </select>
                <span :class="calendarCaptionLabelClassName" aria-hidden="true">{{ control.label }}<IconChevronDown :size="16" aria-hidden="true" class="pointer-events-none" /></span>
              </span>
              <span v-else>{{ control.label }}</span>
            </template>
            <span role="status" aria-live="polite" :style="liveRegion.style">{{ formatMonthYear(month.date, options) }}</span>
          </div>
        </div>
        <table role="grid" :aria-multiselectable="multiSelectable ? 'true' : 'false'" :aria-label="formatMonthYear(month.date, options)" :class="calendarGridClassName">
          <thead aria-hidden="true">
            <tr :class="RDP + 'weekdays'">
              <th v-for="weekday in weekdays(options)" :key="weekday.getDay()" :aria-label="format(weekday, 'cccc', options)" :class="calendarWeekdayClassName" scope="col">
                {{ format(weekday, "cccccc", options) }}
              </th>
            </tr>
          </thead>
          <tbody :class="RDP + 'weeks'">
            <tr v-for="week in month.weeks" :key="isoDay(week[0].date)" :class="RDP + 'week'">
              <template v-for="day in week" :key="day.key">
                <td
                  v-for="m in [modifiersOf(day)]"
                  :key="day.key"
                  :class="dayClass(m)"
                  role="gridcell"
                  :aria-selected="m.selected || undefined"
                  :data-day="isoDay(day.date)"
                  :data-month="day.outside ? isoMonth(day.date) : undefined"
                  :data-selected="m.selected || undefined"
                  :data-disabled="m.disabled || undefined"
                  :data-hidden="m.hidden || undefined"
                  :data-outside="m.outside || undefined"
                  :data-focused="m.focused || undefined"
                  :data-today="m.today || undefined"
                >
                  <button
                    v-if="!m.hidden"
                    :class="mode === 'range' ? calendarRangeDayButtonClassName : calendarDayButtonClassName"
                    type="button"
                    :disabled="(m.disabled && !m.focused) || undefined"
                    :aria-disabled="(m.focused && m.disabled) || undefined"
                    :tabindex="focusTarget && sameMonth(day.date, month.date) && isoDay(focusTarget) === isoDay(day.date) ? 0 : -1"
                    :data-range-end="m.range_start || m.range_end || m.rangeAnchor ? '' : undefined"
                    :aria-label="dayLabel(day, m)"
                    @click="m.disabled ? undefined : pick(day.date)"
                    @focus="onDayFocus(day.date)"
                    @blur="onDayBlur(day.date)"
                    @keydown="onDayKeyDown($event, day.date)"
                  >
                    {{ format(day.date, "d", options) }}
                  </button>
                </td>
              </template>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
