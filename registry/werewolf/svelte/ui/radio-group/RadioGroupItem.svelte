<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { useInitial, usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { LabelRow } from "@/registry/werewolf/svelte/ui/label"
  import { radioGroupCardClassName, radioGroupIndicatorClassName, radioGroupItemClassName, radioGroupKey, type RadioGroupContext, type RadioGroupItemProps } from "."

  let { value, label, description, disabled: disabledProp = false, id: idProp, "aria-describedby": ariaDescribedBy, class: className, onclick, onkeydown, ...rest }: RadioGroupItemProps = $props()
  const group = getContext<RadioGroupContext>(radioGroupKey)
  const checked = $derived(group.value === value)
  const disabled = $derived(group.disabled || disabledProp)
  const initial = useInitial(() => checked)
  const indicator = usePresence(() => checked)

  const uid = $props.id()
  const descriptionId = `${uid}-description`
  const labelled = $derived(Boolean(label))
  const described = $derived(labelled && Boolean(description))
  const id = $derived(idProp ?? (labelled ? uid : undefined))
  const describedBy = $derived([ariaDescribedBy, described ? descriptionId : undefined].filter(Boolean).join(" ") || undefined)
  const entry = {
    get value() {
      return value
    },
    get disabled() {
      return disabled
    },
  }
  $effect(() => group.register(entry))

  function press(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onclick?.(event)
    if (!event.defaultPrevented && !disabled) group.select(value)
  }
  // A radio does not take Enter (WAI-ARIA): Space picks it, as the button does natively.
  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    onkeydown?.(event)
    if (event.key === "Enter") event.preventDefault()
  }
</script>

{#snippet radio(extraClass?: RadioGroupItemProps["class"])}
  <button
    data-slot="radio-group-item"
    {...rest}
    type="button"
    role="radio"
    aria-checked={checked}
    data-state={checked ? "checked" : "unchecked"}
    data-disabled={disabled ? "" : undefined}
    disabled={disabled || undefined}
    {value}
    {id}
    aria-describedby={describedBy}
    tabindex={(checked && !disabled) || group.isTabStop(entry) ? 0 : -1}
    data-orientation={group.orientation}
    class={cn(radioGroupItemClassName, extraClass)}
    onclick={press}
    onkeydown={keydown}
  >
    {#if indicator.present}
      <span {@attach indicator.attach} data-state={checked ? "checked" : "unchecked"} data-disabled={disabled ? "" : undefined} data-slot="radio-group-indicator" data-initial={initial.current || undefined} class={radioGroupIndicatorClassName}></span>
    {/if}
  </button>
  <!-- Takes part in a form like a native radio: the button is what people press. -->
  <input
    type="radio"
    aria-hidden="true"
    tabindex="-1"
    style="position:absolute;pointer-events:none;opacity:0;margin:0;transform:translateX(-100%)"
    name={group.name}
    {value}
    {checked}
    defaultChecked={group.initialValue === value}
    required={group.required}
    {disabled}
  />
{/snippet}

{#if labelled}
  <LabelRow id={id!} {label} {description} {descriptionId} {disabled} class={cn(group.variant === "card" && radioGroupCardClassName, className)}>{@render radio()}</LabelRow>
{:else}
  {@render radio(className)}
{/if}
