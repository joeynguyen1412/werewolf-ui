<script lang="ts">
  import { tick } from "svelte"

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
  // svelte-ignore state_referenced_locally
  const initialChecked = on
  const labelled = $derived(Boolean(label))
  const described = $derived(labelled && Boolean(description))
  const id = $derived(idProp ?? (labelled ? uid : undefined))
  const describedBy = $derived([ariaDescribedBy, described ? descriptionId : undefined].filter(Boolean).join(" ") || undefined)
  const dataState = $derived(on ? "checked" : "unchecked")
  let button = $state<HTMLButtonElement | null>(null)
  let input = $state<HTMLInputElement | null>(null)
  useAgentControl(() => toggleControl(() => button, { kind: "switch" }))

  function toggle(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    onclick?.(event)
    if (event.defaultPrevented) return
    set(!on)
    announce()
  }
  // A form that listens for input or change hears a pick, as it would from a native control.
  async function announce() {
    await tick()
    for (const type of ["input", "change"]) input?.dispatchEvent(new Event(type, { bubbles: true }))
  }
  function set(next: boolean) {
    // From here on the prop holds it, so an app that sets the prop back to undefined clears it.
    own = false
    checked = next
    onCheckedChange?.(next)
  }
  // A form reset puts it back to what it started with, as a native control goes back to its default.
  $effect(() => {
    const page = button?.getRootNode()
    const reset = (event: Event) => {
      if (event.defaultPrevented || event.target !== button?.form) return
      if (on !== initialChecked) set(initialChecked)
    }
    page?.addEventListener("reset", reset)
    return () => page?.removeEventListener("reset", reset)
  })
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
    bind:this={input}
    type="checkbox"
    aria-hidden="true"
    tabindex="-1"
    style="position:absolute;pointer-events:none;opacity:0;margin:0;transform:translateX(-100%)"
    {name}
    {value}
    checked={on}
    defaultChecked={initialChecked}
    {required}
    {disabled}
  />
{/snippet}

{#if labelled}
  <LabelRow id={id!} {label} {description} {descriptionId} {required} {requiredText} {disabled} size={size === "xl" ? "lg" : size} class={className}>{@render track()}</LabelRow>
{:else}
  {@render track(className)}
{/if}
