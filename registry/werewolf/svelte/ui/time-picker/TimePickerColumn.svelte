<script lang="ts">
  import { onMount, tick } from "svelte"

  import { padTime, timePickerOptionClassName } from "."

  let { label, values, selected, part, onSelect }: { label: string; values: number[]; selected: number | undefined; part: "hour" | "minute"; onSelect: (value: number) => void } = $props()
  const headingId = $props.id()
  let list = $state<HTMLDivElement | null>(null)
  let active = $state<number | undefined>(undefined)
  const tabStop = $derived(
    active !== undefined && values.includes(active)
      ? active
      : selected !== undefined && values.includes(selected)
        ? selected
        : values[0],
  )

  // The hour column takes the focus when the popover opens: the picked hour, or 00. The picked option scrolls into view.
  onMount(async () => {
    await tick()
    const options = [...(list?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])]
    const picked = selected === undefined ? undefined : options[values.indexOf(selected)]
    picked?.scrollIntoView?.({ block: "nearest" })
    if (part === "hour") (picked ?? options[0])?.focus()
  })

  function onKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
      const targetPart = (event.key === "ArrowRight") !== rtl ? "minute" : "hour"
      if (targetPart !== part) {
        const panel = event.currentTarget.parentElement?.parentElement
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
    const items = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]')]
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const vertical = event.key === "ArrowDown" || event.key === "ArrowUp"
    const next =
      index < 0 && vertical
        ? 0
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? items.length - 1
            : event.key === "ArrowDown"
              ? Math.min(index + 1, items.length - 1)
              : event.key === "ArrowUp"
                ? Math.max(index - 1, 0)
                : null
    if (next === null) return
    event.preventDefault()
    active = values[next]
    items[next]?.focus()
  }
</script>

<div class="flex w-16 flex-col gap-2xs">
  <span id={headingId} class="px-sm text-xs font-medium text-text-secondary">{label}</span>
  <!-- svelte-ignore a11y_interactive_supports_focus -->
  <div bind:this={list} role="listbox" aria-labelledby={headingId} data-slot={part} class="flex max-h-48 flex-col overflow-y-auto" onkeydown={onKeydown}>
    {#each values as value (value)}
      <button type="button" role="option" aria-selected={value === selected} tabindex={value === tabStop ? 0 : -1} class={timePickerOptionClassName} onfocus={() => (active = value)} onclick={() => onSelect(value)}>
        {padTime(value)}
      </button>
    {/each}
  </div>
</div>
