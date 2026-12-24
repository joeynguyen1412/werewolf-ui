<script lang="ts">
  import IconMinus from "@tabler/icons-svelte-runes/icons/minus"
  import IconPlus from "@tabler/icons-svelte-runes/icons/plus"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { numberControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { counterStepButtonClassName, counterValueClassName, counterVariants, formatCount, parseCount, roundedToStep, type CounterProps } from "."

  let {
    size = "md",
    id: idProp,
    value = $bindable(),
    defaultValue = 0,
    onValueChange,
    min = 0,
    max,
    step = 1,
    disabled = false,
    readOnly = false,
    invalid = false,
    required = false,
    name,
    decrementLabel = "Decrease",
    incrementLabel = "Increase",
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
    "aria-invalid": ariaInvalid,
    class: className,
  }: CounterProps = $props()

  $effect.pre(() => {
    if (step <= 0) throw new RangeError("Counter step must be greater than 0")
    if (max !== undefined && max <= min) throw new RangeError("Counter max must be greater than min")
  })

  const generatedId = $props.id()
  const id = $derived(idProp ?? generatedId)
  const clamp = (next: number) => {
    const low = Math.max(min, roundedToStep(next, step, min))
    return max === undefined ? low : Math.min(max, low)
  }
  // svelte-ignore state_referenced_locally
  let own = $state(clamp(defaultValue))
  const current = $derived(clamp(value ?? own))
  let draft = $state<string | null>(null)
  let input = $state<HTMLInputElement | null>(null)

  const iconSize = $derived(size === "xl" ? 20 : 16)
  const iconClassName = $derived(size === "xl" ? "size-icon-lg" : "size-icon-md")
  const inputMode = $derived(Number.isInteger(step) && min >= 0 ? "numeric" : "decimal")
  const isInvalid = $derived(invalid || ariaInvalid === true || ariaInvalid === "true")
  const atMin = $derived(current <= min)
  const atMax = $derived(max !== undefined && current >= max)

  function apply(next: number) {
    const resolved = clamp(next)
    draft = null
    if (Object.is(resolved, current)) return
    own = resolved
    value = resolved
    onValueChange?.(resolved)
  }

  function commit(text: string) {
    const parsed = parseCount(text)
    if (parsed == null || Number.isNaN(parsed)) {
      draft = null
      return
    }
    apply(parsed)
  }

  function stepBy(direction: -1 | 1) {
    const parsed = draft == null ? current : parseCount(draft)
    apply((parsed == null || Number.isNaN(parsed) ? current : parsed) + direction * step)
  }

  useAgentControl(() =>
    numberControl({
      kind: "counter",
      element: () => input,
      input: () => input,
      value: current,
      min,
      max,
      step,
      readOnly,
      set: (next) => {
        if (next !== null) apply(next)
      },
      stepBy,
      clearable: false,
    }),
  )

  function onKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    if (disabled || readOnly) return
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault()
      stepBy(event.key === "ArrowUp" ? 1 : -1)
    } else if (event.key === "Home") {
      event.preventDefault()
      apply(min)
    } else if (event.key === "End" && max !== undefined) {
      event.preventDefault()
      apply(max)
    } else if (event.key === "Enter") {
      event.preventDefault()
      commit(event.currentTarget.value)
    }
  }
</script>

{#snippet stepButton(direction: -1 | 1)}
  {#if !readOnly}
    <button
      type="button"
      data-slot={direction < 0 ? "decrement" : "increment"}
      aria-label={direction < 0 ? decrementLabel : incrementLabel}
      aria-controls={id}
      tabindex="-1"
      disabled={disabled || (direction < 0 ? atMin : atMax)}
      class={cn(counterStepButtonClassName, direction < 0 ? "rounded-s-inner" : "rounded-e-inner", size === "xl" && "[&_svg]:size-icon-lg")}
      onpointerdown={(event) => {
        event.preventDefault()
        input?.focus()
      }}
      onclick={() => stepBy(direction)}
    >
      {#if direction < 0}<IconMinus size={iconSize} aria-hidden="true" class={iconClassName} />{:else}<IconPlus size={iconSize} aria-hidden="true" class={iconClassName} />{/if}
    </button>
  {/if}
{/snippet}

<div data-slot="counter" data-size={size} data-disabled={disabled || undefined} data-read-only={readOnly || undefined} class={cn(counterVariants({ size }), className)}>
  {@render stepButton(-1)}
  <!-- defaultValue follows the value, so a form reset leaves the text in step with what is submitted. -->
  <input
    {id}
    bind:this={input}
    data-slot="counter-value"
    data-size={size}
    type="text"
    inputmode={inputMode}
    role="spinbutton"
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledby}
    aria-describedby={ariaDescribedby}
    aria-invalid={isInvalid || undefined}
    aria-valuenow={current}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuetext={formatCount(current)}
    class={counterValueClassName}
    value={draft ?? formatCount(current)}
    defaultValue={draft ?? formatCount(current)}
    {disabled}
    readonly={readOnly}
    required={required || undefined}
    oninput={(event) => (draft = event.currentTarget.value)}
    onblur={(event) => commit(event.currentTarget.value)}
    onkeydown={onKeydown}
  />
  {@render stepButton(1)}
  {#if name}<input type="hidden" {name} value={current} disabled={disabled || undefined} />{/if}
</div>
