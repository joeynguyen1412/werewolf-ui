<script lang="ts">
  import { onMount, tick } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { useAgentControl, type AgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { rovingKeydown } from "@/registry/werewolf/svelte/lib/roving-focus"
  import RatingStar from "./RatingStar.svelte"
  import { defaultItemLabel, defaultValueText, ratingItemClassName, ratingOptionClassName, ratingRootClassName, type RatingProps } from "."

  let {
    value = $bindable(),
    defaultValue = 0,
    onValueChange,
    max = 5,
    size = "md",
    readOnly = false,
    disabled = false,
    name,
    required = false,
    itemLabel,
    valueText,
    allowHalf = false,
    locale,
    dir,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    class: className,
    onkeydown,
    onpointerleave,
    ...rest
  }: RatingProps = $props()

  $effect.pre(() => {
    if (!Number.isInteger(max) || max < 1 || max > 10) throw new RangeError("Rating max must be an integer from 1 to 10")
  })

  // svelte-ignore state_referenced_locally
  let own = $state(defaultValue)
  let hoverValue = $state<number | null>(null)
  let documentLocale = $state("en")
  let documentDirection = $state<"ltr" | "rtl">("ltr")
  let root = $state<HTMLDivElement | null>(null)

  onMount(() => {
    if (document.documentElement.lang) documentLocale = document.documentElement.lang
    const parent = root?.parentElement
    const direction = parent ? window.getComputedStyle(parent).direction : document.documentElement.dir
    documentDirection = direction === "rtl" ? "rtl" : "ltr"
  })

  const localeName = $derived(locale ?? documentLocale)
  const shownDir = $derived(dir ?? documentDirection)
  const stepSize = $derived(allowHalf ? 0.5 : 1)
  const isStepValid = (next: number) =>
    Number.isFinite(next) && next >= 0 && next <= max && Math.abs(next / stepSize - Math.round(next / stepSize)) < 1e-8
  const selected = $derived.by(() => {
    const current = value ?? own
    if (!isStepValid(current) && !readOnly) {
      throw new RangeError(`Rating value must be between 0 and ${max} in ${allowHalf ? "half" : "whole"} steps`)
    }
    if (!Number.isFinite(current) || current < 0 || current > max) throw new RangeError(`Rating value must be between 0 and ${max}`)
    return current
  })
  // svelte-ignore state_referenced_locally
  const initialValue = selected
  const values = $derived(Array.from({ length: max * (allowHalf ? 2 : 1) }, (_, index) => (index + 1) * stepSize))
  const starSize = $derived(size === "lg" ? 20 : 16)
  const formatItem = (next: number) => (itemLabel ? itemLabel(next, max) : defaultItemLabel(next, max, localeName))
  const formatValue = (next: number) => (valueText ? valueText(next, max) : defaultValueText(next, max, localeName))
  // The option that is picked holds the group's Tab stop, or the first one while nothing is picked.
  const tabStop = $derived(selected === 0 ? values[0] : selected)

  const stars = $derived(
    Array.from({ length: max }, (_, index) => {
      const starValue = index + 1
      const selectedFraction = Math.max(0, Math.min(1, selected - index))
      const shownFraction = Math.max(0, Math.min(1, (hoverValue ?? selected) - index))
      const checked = selectedFraction > 0 && shownFraction > 0
      const hovered = hoverValue !== null && shownFraction > 0
      const state =
        disabled && checked ? "checkeddisabled" : disabled ? "disabled" : checked && hovered ? "checkedhover" : hovered ? "hovered" : checked ? "checked" : "default"
      const options = values.filter((next) => Math.ceil(next) === starValue).map((next) => ({ next, lower: allowHalf && next < starValue }))
      return { index, starValue, shownFraction, state, options }
    }),
  )

  function pick(next: number) {
    if (next === selected) return
    commit(next)
    announce(next)
  }
  // A form that listens for input or change hears a pick, as it would from a native control.
  async function announce(next: number) {
    await tick()
    const input = [...(root?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [])].find((radio) => radio.value === String(next))
    for (const type of ["input", "change"]) input?.dispatchEvent(new Event(type, { bubbles: true }))
  }
  function commit(next: number) {
    if (next === selected) return
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = 0
    value = next
    onValueChange?.(next)
  }

  // A form reset puts it back to what it started with, as a native control goes back to its default.
  $effect(() => {
    const page = root?.getRootNode()
    const reset = (event: Event) => {
      if (event.defaultPrevented || event.target !== root?.closest("form")) return
      if (!readOnly) commit(initialValue)
    }
    page?.addEventListener("reset", reset)
    return () => page?.removeEventListener("reset", reset)
  })

  useAgentControl((): AgentControl => ({
    kind: "rating",
    element: () => root ?? null,
    state: () => ({ value: selected, max, step: stepSize, ...(readOnly ? { readOnly: true } : {}) }),
    actions: readOnly
      ? {}
      : {
          setValue: ({ value: next }) => {
            if (typeof next !== "number" || !isStepValid(next)) {
              throw new Error(`Expected a number from 0 to ${max} in ${allowHalf ? "half" : "whole"} steps.`)
            }
            commit(next)
          },
        },
  }))

  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event)
    if (event.defaultPrevented || disabled) return
    // The arrow keys, Home and End move between the choices and pick the one they land on, as native radios do.
    const option = rovingKeydown(event, event.currentTarget, { items: "[role=radio]", orientation: "both", loop: true, dir: shownDir })
    if (option) pick(Number((option as HTMLButtonElement).value))
  }
</script>

{#if readOnly}
  <div
    bind:this={root}
    {...rest}
    dir={shownDir}
    role="img"
    aria-label={formatValue(selected)}
    data-slot="rating"
    data-read-only="true"
    class={cn(ratingRootClassName, className)}
  >
    {#each stars as star (star.starValue)}
      <span data-slot="rating-item" class={cn(ratingItemClassName, size === "lg" && "size-5")} data-state={star.state}>
        <RatingStar index={star.index} fraction={star.shownFraction} size={starSize} rtl={shownDir === "rtl"} {disabled} />
      </span>
    {/each}
  </div>
{:else}
  <div
    bind:this={root}
    {...rest}
    role="radiogroup"
    aria-required={required}
    dir={shownDir}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledby}
    data-roving-group=""
    data-disabled={disabled ? "" : undefined}
    data-slot="rating"
    class={cn(ratingRootClassName, className)}
    onkeydown={keydown}
    onpointerleave={(event) => {
      onpointerleave?.(event)
      hoverValue = null
    }}
  >
    {#each stars as star (star.starValue)}
      <span data-slot="rating-item" class={cn(ratingItemClassName, size === "lg" && "size-5")} data-state={star.state}>
        <RatingStar index={star.index} fraction={star.shownFraction} size={starSize} rtl={shownDir === "rtl"} {disabled} />
        {#each star.options as option (option.next)}
          <button
            type="button"
            role="radio"
            aria-checked={selected === option.next}
            data-state={selected === option.next ? "checked" : "unchecked"}
            data-disabled={disabled ? "" : undefined}
            disabled={disabled || undefined}
            value={String(option.next)}
            aria-label={formatItem(option.next)}
            data-slot="rating-option"
            tabindex={tabStop === option.next ? 0 : -1}
            class={cn(ratingOptionClassName, option.lower ? "start-0" : "end-0", !allowHalf && "start-0 w-full")}
            onclick={() => !disabled && pick(option.next)}
            onkeydown={(event) => {
              // A radio does not take Enter (WAI-ARIA): Space picks it, as the button does natively.
              if (event.key === "Enter") event.preventDefault()
            }}
            onpointerenter={() => {
              if (!disabled) hoverValue = option.next
            }}
            onfocus={() => (hoverValue = null)}
          ></button>
          <!-- Takes part in a form like a native radio: the button is what people press. -->
          <input
            type="radio"
            aria-hidden="true"
            tabindex="-1"
            style="position:absolute;pointer-events:none;opacity:0;margin:0;transform:translateX(-100%)"
            {name}
            value={String(option.next)}
            checked={selected === option.next}
            defaultChecked={initialValue === option.next}
            {required}
            {disabled}
          />
        {/each}
      </span>
    {/each}
  </div>
{/if}
