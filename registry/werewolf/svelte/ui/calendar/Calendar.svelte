<script lang="ts">
  import { onMount, tick, untrack } from "svelte"
  import { addMonths, differenceInCalendarDays, format, isSameDay, isSameMonth, isToday, setMonth, setYear, startOfMonth } from "date-fns"
  import IconChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down"
  import IconChevronLeft from "@tabler/icons-svelte-runes/icons/chevron-left"
  import IconChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right"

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

  let {
    mode = "single",
    value = $bindable(),
    defaultValue,
    onValueChange,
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
    ...rest
  }: CalendarProps = $props()

  // svelte-ignore state_referenced_locally
  let own = $state.raw<Date | DateRange | undefined>(defaultValue)
  const selected = $derived(value ?? own)
  const range = $derived(mode === "range" ? (selected as DateRange | undefined) : undefined)
  const single = $derived(mode === "single" ? (selected as Date | undefined) : undefined)

  const options = $derived(dateOptions(locale, weekStartsOn))
  const nav = $derived(captionNavigation(minDate, maxDate, captionLayout))
  let root = $state<HTMLDivElement | null>(null)
  // svelte-ignore state_referenced_locally
  const initialTarget = selected
  // svelte-ignore state_referenced_locally
  let firstMonth = $state(
    initialMonth(
      mode === "range" ? (initialTarget as DateRange | undefined)?.from : (initialTarget as Date | undefined),
      nav.startMonth,
      nav.endMonth,
      numberOfMonths,
    ),
  )
  const months = $derived(buildMonths(firstMonth, numberOfMonths, options))
  const previous = $derived(previousMonth(firstMonth, nav.startMonth))
  const next = $derived(nextMonth(firstMonth, nav.endMonth, numberOfMonths))
  let focused = $state<Date | null>(null)
  let lastFocused = $state<Date | null>(null)

  const isDisabled = (date: Date) => isDisabledDay(date, disabled, minDate, maxDate)

  function isSelected(date: Date) {
    return mode === "range" ? rangeIncludes(range, date) : Boolean(single && isSameDay(single, date))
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
    const { from, to } = range ?? {}
    const both = Boolean(from && to)
    return {
      focused: !day.outside && Boolean(focused && isSameDay(focused, day.date)),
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
      range_middle: mode === "range" && rangeIncludes(range, day.date, true),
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
    let label = format(day.date, "PPPP", options)
    if (m.today) label = `Today, ${label}`
    if (m.selected) label = `${label}, selected`
    if (m.range_start || m.rangeAnchor) label = `${label}, ${rangeStartLabel}`
    if (m.range_end) label = `${label}, ${rangeEndLabel}`
    return label
  }

  // The one day in the grid that takes Tab: the focused one, then the last focused, a picked one, today, or the first
  // day that can be picked.
  const focusTarget = $derived.by(() => {
    let target: Date | undefined
    let priority = -1
    let first: Date | undefined
    for (const month of months)
      for (const week of month.weeks)
        for (const day of week) {
          if (day.outside || isDisabled(day.date)) continue
          first ??= day.date
          const date = day.date
          if (focused && isSameDay(focused, date) && priority < 3) [target, priority] = [date, 3]
          else if (lastFocused && isSameDay(lastFocused, date) && priority < 2) [target, priority] = [date, 2]
          else if (isSelected(date) && priority < 1) [target, priority] = [date, 1]
          else if (isToday(date) && priority < 0) [target, priority] = [date, 0]
        }
    return target ?? first
  })

  function goToMonth(date: Date) {
    let month = startOfMonth(date)
    if (nav.startMonth && month < startOfMonth(nav.startMonth)) month = startOfMonth(nav.startMonth)
    if (nav.endMonth && month > startOfMonth(nav.endMonth)) month = startOfMonth(nav.endMonth)
    firstMonth = month
  }

  $effect(() => {
    const clamped = initialMonth(untrack(() => firstMonth), nav.startMonth, nav.endMonth, numberOfMonths)
    if (!isSameMonth(clamped, untrack(() => firstMonth))) firstMonth = clamped
    const currentFocus = untrack(() => focused)
    if (currentFocus && isDisabled(currentFocus)) focused = null
  })

  // Paging with the previous and next buttons: each month starts from the side it comes from (data-paging, see
  // calendarMonthClassName), then transitions to its place. From the keyboard (detail 0) the month changes at once.
  function page(direction: "next" | "previous", event: MouseEvent) {
    const target = direction === "next" ? next : previous
    if (!target) return
    goToMonth(target)
    if (event.detail === 0) return
    requestAnimationFrame(() => {
      const monthElements = [...(root?.querySelectorAll("table") ?? [])].flatMap((grid) => grid.parentElement ?? [])
      for (const month of monthElements) month.dataset.paging = direction
      root?.getBoundingClientRect()
      for (const month of monthElements) delete month.dataset.paging
    })
  }

  function rangeHasDisabled(from: Date, to: Date) {
    for (let offset = 0; offset <= differenceInCalendarDays(to, from); offset++) if (isDisabled(new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset))) return true
    return false
  }

  function pick(date: Date) {
    let picked: Date | DateRange | undefined
    if (mode === "single") picked = single && isSameDay(single, date) ? undefined : date
    else {
      const current = range
      const from = current?.from
      const to = current?.to
      // The first click only ever sets the start, and a click after a complete range starts a new one.
      if ((from && to) || !from) picked = from && to && isSameDay(from, to) && isSameDay(date, from) ? undefined : { from: date, to: undefined }
      else if (isSameDay(from, date)) picked = { from, to: date }
      else picked = differenceInCalendarDays(date, from) < 0 ? { from: date, to: from } : { from, to: date }
      // A range never spans a disabled day; such a second click starts a new range instead.
      if (picked?.from && picked.to && rangeHasDisabled(picked.from, picked.to)) picked = { from: date, to: undefined }
    }
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = undefined
    value = picked
    onValueChange?.(picked)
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
      root &&
        (root.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir") ||
          (typeof getComputedStyle !== "undefined" && getComputedStyle(root).direction)) === "rtl",
    )
    const flip = rtl && (event.key === "ArrowLeft" || event.key === "ArrowRight")
    const target = nextFocus(event.shiftKey && withShift ? withShift : by, flip ? !after : after, date, nav.startMonth, nav.endMonth, isDisabled, options)
    if (!target) return
    const shown = months
    if (target < shown[0].date) goToMonth(target)
    else if (startOfMonth(target) > shown[shown.length - 1].date) goToMonth(addMonths(target, -(numberOfMonths - 1)))
    focused = target
    const iso = isoDay(target)
    tick().then(() => [...(root?.querySelectorAll("td") ?? [])].find((cell) => cell.dataset.day === iso && cell.dataset.outside === undefined)?.querySelector("button")?.focus())
  }

  function onDayFocus(date: Date) {
    focused = date
  }
  function onDayBlur(date: Date) {
    focused = null
    lastFocused = date
  }

  onMount(() => {
    if (autoFocus) root?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus()
  })

  const multiSelectable = $derived(mode === "range")
  // The month and year controls of each caption, in the locale's order.
  function captionControls(month: Date) {
    const monthSelect = captionLayout in MONTH_CAPTION
    const yearSelect = captionLayout in YEAR_CAPTION
    const controls = [
      { kind: "month" as const, select: monthSelect, label: format(month, "LLLL", options), value: month.getMonth(), options: monthOptions(month, nav.startMonth, nav.endMonth, options) },
      { kind: "year" as const, select: yearSelect, label: format(month, "yyyy", options), value: month.getFullYear(), options: yearOptions(nav.startMonth, nav.endMonth, options) },
    ]
    return yearFirst(options) ? controls.reverse() : controls
  }
  function onSelectChange(kind: "month" | "year", month: Date, event: Event) {
    const picked = Number((event.currentTarget as HTMLSelectElement).value)
    goToMonth(kind === "month" ? setMonth(startOfMonth(month), picked) : setYear(startOfMonth(month), picked))
  }
  const sameMonth = isSameMonth
</script>

<div
  bind:this={root}
  {...rest}
  class={cn(RDP + "root", calendarRootClassName, className)}
  lang={options.locale.code}
  data-mode={mode}
  data-multiple-months={numberOfMonths > 1 ? "true" : undefined}
  data-slot="calendar"
>
  <div class={calendarMonthsClassName}>
    <nav class={calendarNavClassName} aria-label="Navigation bar">
      <button
        type="button"
        class={calendarNavButtonClassName}
        tabindex={previous ? undefined : -1}
        aria-label="Go to the Previous Month"
        aria-disabled={previous ? undefined : "true"}
        onclick={(event) => page("previous", event)}
      >
        <IconChevronLeft size={16} aria-hidden="true" class="pointer-events-none" />
      </button>
      <button type="button" class={calendarNavButtonClassName} tabindex={next ? undefined : -1} aria-label="Go to the Next Month" aria-disabled={next ? undefined : "true"} onclick={(event) => page("next", event)}>
        <IconChevronRight size={16} aria-hidden="true" class="pointer-events-none" />
      </button>
    </nav>
    {#each months as month (isoMonth(month.date))}
      <div class={calendarMonthClassName}>
        <div class={calendarCaptionClassName}>
          {#if captionLayout === "label"}
            <span class={calendarCaptionLabelClassName} role="status" aria-live="polite">{formatMonthYear(month.date, options)}</span>
          {:else}
            <div class={calendarDropdownsClassName}>
              {#each captionControls(month.date) as control (control.kind)}
                {#if control.select}
                  <span data-disabled="false" class={calendarDropdownRootClassName}>
                    <select class={cn(calendarDropdownClassName, "cursor-pointer")} aria-label={control.kind === "month" ? "Choose the Month" : "Choose the Year"} onchange={(event) => onSelectChange(control.kind, month.date, event)}>
                      {#each control.options as option (option.value)}
                        <option value={option.value} disabled={option.disabled || undefined} selected={option.value === control.value}>{option.label}</option>
                      {/each}
                    </select>
                    <span class={calendarCaptionLabelClassName} aria-hidden="true">{control.label}<IconChevronDown size={16} aria-hidden="true" class="pointer-events-none" /></span>
                  </span>
                {:else}
                  <span>{control.label}</span>
                {/if}
              {/each}
              <!-- The live region that reads the month out when it changes, hidden as the React component's date library hides it. -->
              <span role="status" aria-live="polite" style="border: 0; clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; width: 1px; white-space: nowrap; word-wrap: normal">{formatMonthYear(month.date, options)}</span>
            </div>
          {/if}
        </div>
        <table role="grid" aria-multiselectable={multiSelectable ? "true" : "false"} aria-label={formatMonthYear(month.date, options)} class={calendarGridClassName}>
          <thead aria-hidden="true">
            <tr class={RDP + "weekdays"}>
              {#each weekdays(options) as weekday (weekday.getDay())}
                <th aria-label={format(weekday, "cccc", options)} class={calendarWeekdayClassName} scope="col">{format(weekday, "cccccc", options)}</th>
              {/each}
            </tr>
          </thead>
          <tbody class={RDP + "weeks"}>
            {#each month.weeks as week (isoDay(week[0].date))}
              <tr class={RDP + "week"}>
                {#each week as day (day.key)}
                  {#each [modifiersOf(day)] as m (day.key)}
                    <td
                      class={dayClass(m)}
                      role="gridcell"
                      aria-selected={m.selected || undefined}
                      data-day={isoDay(day.date)}
                      data-month={day.outside ? isoMonth(day.date) : undefined}
                      data-selected={m.selected || undefined}
                      data-disabled={m.disabled || undefined}
                      data-hidden={m.hidden || undefined}
                      data-outside={m.outside || undefined}
                      data-focused={m.focused || undefined}
                      data-today={m.today || undefined}
                    >
                      {#if !m.hidden}
                        <button
                          class={mode === "range" ? calendarRangeDayButtonClassName : calendarDayButtonClassName}
                          type="button"
                          disabled={(m.disabled && !m.focused) || undefined}
                          aria-disabled={(m.focused && m.disabled) || undefined}
                          tabindex={focusTarget && sameMonth(day.date, month.date) && isoDay(focusTarget) === isoDay(day.date) ? 0 : -1}
                          data-range-end={m.range_start || m.range_end || m.rangeAnchor ? "" : undefined}
                          aria-label={dayLabel(day, m)}
                          onclick={() => (m.disabled ? undefined : pick(day.date))}
                          onfocus={() => onDayFocus(day.date)}
                          onblur={() => onDayBlur(day.date)}
                          onkeydown={(event) => onDayKeyDown(event, day.date)}
                        >
                          {format(day.date, "d", options)}
                        </button>
                      {/if}
                    </td>
                  {/each}
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/each}
  </div>
</div>
