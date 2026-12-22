<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { toggleControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { LabelRow } from "@/registry/werewolf/svelte/ui/label"
  import { switchThumbVariants, switchVariants, type SwitchProps } from "."

  let {
    size = "lg",
    label,
    description,
    requiredText,
    defaultChecked = false,
    checked = $bindable(),
    onCheckedChange,
    disabled,
    required,
    name,
    value = "on",
    id: idProp,
    "aria-describedby": ariaDescribedBy,
    class: className,
    onclick,
    ...rest
  }: SwitchProps = $props()

  const uid = $props.id()
  const descriptionId = `${uid}-description`
  // Uncontrolled, the switch starts from defaultChecked and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultChecked)
  const on = $derived(checked ?? own)
  const labelled = $derived(Boolean(label))
  const described = $derived(labelled && Boolean(description))
  const id = $derived(idProp ?? (labelled ? uid : undefined))
  const describedBy = $derived([ariaDescribedBy, described ? descriptionId : undefined].filter(Boolean).join(" ") || undefined)
  const dataState = $derived(on ? "checked" : "unchecked")
  let button = $state<HTMLButtonElement | null>(null)
  useAgentControl(() => toggleControl(() => button, { kind: "switch" }))

  function toggle(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    onclick?.(event)
    if (event.defaultPrevented) return
    own = !on
    if (checked !== undefined) checked = !on
    onCheckedChange?.(own)
  }
</script>

{#snippet track(extraClass?: SwitchProps["class"])}
  <button
    data-slot="switch"
    {...rest}
    bind:this={button}
    type="button"
    role="switch"
    aria-checked={on}
    aria-required={required}
    data-state={dataState}
    data-disabled={disabled ? "" : undefined}
    {disabled}
    {value}
    data-size={size}
    {id}
    aria-describedby={describedBy}
    class={cn(switchVariants({ size }), extraClass)}
    onclick={toggle}
  >
    <span data-state={dataState} data-disabled={disabled ? "" : undefined} data-slot="switch-thumb" class={switchThumbVariants({ size })}></span>
  </button>
  <!-- Takes part in a form like a native checkbox: the button is what people press. -->
  <input
    type="checkbox"
    aria-hidden="true"
    tabindex="-1"
    style="position:absolute;pointer-events:none;opacity:0;margin:0;transform:translateX(-100%)"
    {name}
    {value}
    checked={on}
    {required}
    {disabled}
  />
{/snippet}

{#if labelled}
  <LabelRow id={id!} {label} {description} {descriptionId} {required} {requiredText} {disabled} size={size === "xl" ? "lg" : size} class={className}>{@render track()}</LabelRow>
{:else}
  {@render track(className)}
{/if}
