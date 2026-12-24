<script lang="ts">
  import IconClock from "@tabler/icons-svelte-runes/icons/clock"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/svelte/ui/popover"
  import TimePickerColumn from "./TimePickerColumn.svelte"
  import { MINUTE_STEPS, formatTime, minuteSteps, parseTime, timePickerTriggerClassNames, type TimePickerParts, type TimePickerProps } from "."

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    minuteStep = 5,
    placeholder = "Pick a time",
    disabled = false,
    modal,
    size = "md",
    hourLabel = "Hours",
    minuteLabel = "Minutes",
    name,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    class: className,
    ...rest
  }: TimePickerProps = $props()

  $effect.pre(() => {
    if (!MINUTE_STEPS.includes(Number(minuteStep) as (typeof MINUTE_STEPS)[number])) throw new RangeError("TimePicker minuteStep must be 1, 5, 15 or 30")
  })

  // svelte-ignore state_referenced_locally
  let own = $state(defaultValue)
  let open = $state(false)
  let draft = $state<Partial<TimePickerParts>>({})
  const current = $derived(parseTime(value ?? own))
  const valueId = $props.id()
  const labeled = $derived(rest.id !== undefined || ariaLabel !== undefined || ariaLabelledby !== undefined)
  const describedBy = $derived([labeled ? valueId : undefined, ariaDescribedby].filter(Boolean).join(" ") || undefined)
  const hours = Array.from({ length: 24 }, (_, hour) => hour)
  const minutes = $derived(minuteSteps(Number(minuteStep)))

  function commit(next: string) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = undefined
    value = next
    onValueChange?.(next)
  }

  let trigger = $state<HTMLButtonElement | null>(null)
  useAgentControl(() => ({
    kind: "timepicker",
    element: () => trigger,
    state: () => ({ value: current ? formatTime(current.hour, current.minute) : null, minuteStep: Number(minuteStep) }),
    actions: {
      // The same value a person's hour and minute picks commit, so the time has to fall on the minute step.
      setValue: ({ value: next }) => {
        const parts = typeof next === "string" ? parseTime(next.trim()) : undefined
        if (!parts) throw new Error(`${String(next)} is not a time of day in hours and minutes.`)
        if (parts.minute % Number(minuteStep) !== 0) throw new Error(`Minutes go in steps of ${Number(minuteStep)}.`)
        commit(formatTime(parts.hour, parts.minute))
      },
    },
  }))

  function onOpenChange(next: boolean) {
    if (next) draft = { ...(current ?? {}) }
    open = next
  }

  function pick(part: "hour" | "minute", picked: number) {
    const next = { ...draft, [part]: picked }
    draft = next
    if (next.hour === undefined || next.minute === undefined) return
    commit(formatTime(next.hour, next.minute))
    if (part === "minute") open = false
  }
</script>

<Popover {open} {onOpenChange} {modal}>
  <PopoverTrigger>
    {#snippet child({ props })}
      <button
        {...props}
        bind:this={trigger}
        type="button"
        data-slot="time-picker-trigger"
        data-placeholder={current ? undefined : ""}
        {disabled}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={describedBy}
        class={cn(timePickerTriggerClassNames[size], className)}
        {...rest}
      >
        <IconClock size={size === "xl" ? 20 : 16} aria-hidden="true" data-slot="time-picker-icon" />
        <span id={valueId} class={!current && disabled !== true ? "truncate text-text-secondary" : "truncate"}
          >{current ? formatTime(current.hour, current.minute) : placeholder}</span
        >
      </button>
    {/snippet}
  </PopoverTrigger>
  <PopoverContent align="start" aria-label={ariaLabel ?? placeholder} class="w-auto">
    <div class="flex gap-sm">
      <TimePickerColumn label={hourLabel} values={hours} selected={draft.hour} part="hour" onSelect={(hour) => pick("hour", hour)} />
      <TimePickerColumn label={minuteLabel} values={minutes} selected={draft.minute} part="minute" onSelect={(minute) => pick("minute", minute)} />
    </div>
  </PopoverContent>
</Popover>
{#if name}<input type="hidden" {name} value={current ? formatTime(current.hour, current.minute) : ""} disabled={disabled || undefined} />{/if}
