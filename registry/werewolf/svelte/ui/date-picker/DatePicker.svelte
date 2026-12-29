<script lang="ts">
  import IconCalendar from "@tabler/icons-svelte-runes/icons/calendar"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { datePickerControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { Calendar, type DateRange } from "@/registry/werewolf/svelte/ui/calendar"
  import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/svelte/ui/popover"
  import { datePickerTriggerClassNames, formatValue, isEmpty, type DatePickerProps } from "."

  // Token bindings mirror components/date-picker.spec.json. A field-looking trigger that opens a Calendar in a Popover.
  // Attributes go on the trigger.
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
    numberOfMonths,
    captionLayout,
    rangeStartLabel,
    rangeEndLabel,
    placeholder = "Pick a date",
    modal,
    size = "md",
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    class: className,
    ...rest
  }: DatePickerProps = $props()

  // svelte-ignore state_referenced_locally
  let own = $state.raw<Date | DateRange | undefined>(defaultValue)
  const current = $derived(value ?? own)
  let open = $state(false)
  // Range mode only: the range being picked while the popover is open. The app hears about it once it is complete.
  let draft = $state.raw<DateRange | undefined>(undefined)
  const valueId = $props.id()
  const contentId = `${valueId}p`
  // A label (for, aria-label or aria-labelledby) replaces the button's text as its name, so the picked date joins the
  // description, ahead of the caller's hint. Without one the text is the name already.
  const labeled = $derived(rest.id !== undefined || ariaLabel !== undefined || ariaLabelledby !== undefined)
  const describedBy = $derived([labeled ? valueId : undefined, ariaDescribedby].filter(Boolean).join(" ") || undefined)
  const empty = $derived(isEmpty(current))
  let skipCloseFocus = false

  function commit(next: Date | DateRange | undefined) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = undefined
    value = next
    const before = document.activeElement
    onValueChange?.(next)
    const content = document.getElementById(contentId)
    if (document.activeElement !== before && !content?.contains(document.activeElement)) skipCloseFocus = true
  }

  function onOpenAutoFocus(event: Event) {
    event.preventDefault()
    document.getElementById(contentId)?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus()
  }

  function onCloseAutoFocus(event: Event) {
    if (!skipCloseFocus) return
    skipCloseFocus = false
    event.preventDefault()
  }

  // Opening starts the draft from the value; closing (Escape, an outside click) drops it, so a start without an end
  // never reaches the app.
  function onOpenChange(next: boolean) {
    if (next) draft = current as DateRange | undefined
    open = next
  }

  function onRangeChange(next: Date | DateRange | undefined) {
    const picked = next as DateRange | undefined
    draft = picked
    if (picked === undefined) {
      // Clicking the day of a one-day range clears it.
      commit(undefined)
    } else if (picked.from && picked.to) {
      // A complete range is the answer; close so the popover never needs a Done button.
      commit(picked)
      open = false
    }
  }

  function onSingleChange(next: Date | DateRange | undefined) {
    commit(next)
    // A picked date is the answer; close so the popover never needs a Done button.
    if (next) open = false
  }

  let trigger = $state<HTMLButtonElement | null>(null)
  useAgentControl(() =>
    datePickerControl({
      trigger: () => trigger,
      mode,
      value: current,
      placeholder,
      minDate,
      maxDate,
      disabled,
      onCommit: (next) => {
        commit(next)
        draft = next instanceof Date ? undefined : next
        if (open) open = false
      },
    }),
  )
</script>

<Popover {open} {onOpenChange} {modal}>
  <PopoverTrigger>
    {#snippet child({ props })}
      <button
        {...props}
        data-slot="date-picker-trigger"
        {...rest}
        bind:this={trigger}
        type="button"
        data-placeholder={empty ? "" : undefined}
        disabled={disabled === true}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={describedBy}
        class={cn(datePickerTriggerClassNames[size], className)}
      >
        <IconCalendar size={size === "xl" ? 20 : 16} aria-hidden="true" data-slot="date-picker-icon" />
        <span id={valueId} class={empty && disabled !== true ? "truncate text-text-secondary" : "truncate"}>
          {current && !empty ? formatValue(current, locale) : placeholder}
        </span>
      </button>
    {/snippet}
  </PopoverTrigger>
  <PopoverContent id={contentId} align="start" aria-label={ariaLabel ?? placeholder} class="w-auto p-0" {onOpenAutoFocus} {onCloseAutoFocus}>
    {#if mode === "range"}
      <Calendar {disabled} {minDate} {maxDate} {locale} {weekStartsOn} {numberOfMonths} {captionLayout} mode="range" value={draft} {rangeStartLabel} {rangeEndLabel} onValueChange={onRangeChange} />
    {:else}
      <Calendar {disabled} {minDate} {maxDate} {locale} {weekStartsOn} {numberOfMonths} {captionLayout} value={current as Date | undefined} onValueChange={onSingleChange} />
    {/if}
  </PopoverContent>
</Popover>
