<script lang="ts">
  import { tick } from "svelte"
  import IconCheck from "@tabler/icons-svelte-runes/icons/check"
  import IconMinus from "@tabler/icons-svelte-runes/icons/minus"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { toggleControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { useInitial, usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { LabelRow } from "@/registry/werewolf/svelte/ui/label"
  import { checkboxClassName, checkboxIndicatorClassName, type CheckboxChecked, type CheckboxProps } from "."

  let {
    invalid = false,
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
    "aria-invalid": ariaInvalidAttr,
    class: className,
    onclick,
    onkeydown,
    ...rest
  }: CheckboxProps = $props()

  const uid = $props.id()
  const descriptionId = `${uid}-description`
  // Uncontrolled, the box starts from defaultChecked and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state<CheckboxChecked>(defaultChecked)
  const current = $derived<CheckboxChecked>(checked ?? own)
  // svelte-ignore state_referenced_locally
  const initialChecked = current
  const labelled = $derived(Boolean(label))
  const described = $derived(labelled && Boolean(description))
  const id = $derived(idProp ?? (labelled ? uid : undefined))
  const describedBy = $derived([ariaDescribedBy, described ? descriptionId : undefined].filter(Boolean).join(" ") || undefined)
  const dataState = $derived(current === "indeterminate" ? "indeterminate" : current ? "checked" : "unchecked")
  const initial = useInitial(() => Boolean(current))
  const indicator = usePresence(() => current !== false)
  let button = $state<HTMLButtonElement | null>(null)
  let input = $state<HTMLInputElement | null>(null)
  useAgentControl(() => toggleControl(() => button, { kind: "checkbox" }))

  function toggle(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    onclick?.(event)
    if (event.defaultPrevented) return
    const next = current === "indeterminate" ? true : !current
    set(next)
    announce()
  }
  // A form that listens for input or change hears a pick, as it would from a native control.
  async function announce() {
    await tick()
    for (const type of ["input", "change"]) input?.dispatchEvent(new Event(type, { bubbles: true }))
  }
  function set(next: CheckboxChecked) {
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
      if (current !== initialChecked) set(initialChecked)
    }
    page?.addEventListener("reset", reset)
    return () => page?.removeEventListener("reset", reset)
  })
  // A checkbox does not take Enter (WAI-ARIA): only Space presses it, as the button does natively.
  function keydown(event: KeyboardEvent & { currentTarget: HTMLButtonElement }) {
    onkeydown?.(event)
    if (event.key === "Enter") event.preventDefault()
  }
</script>

{#snippet box(extraClass?: CheckboxProps["class"])}
  <button
    data-slot="checkbox"
    {...rest}
    bind:this={button}
    type="button"
    role="checkbox"
    aria-checked={current === "indeterminate" ? "mixed" : current}
    aria-required={required}
    data-state={dataState}
    data-disabled={disabled ? "" : undefined}
    {disabled}
    {value}
    {id}
    aria-describedby={describedBy}
    aria-invalid={invalid ? true : ariaInvalidAttr}
    class={cn(checkboxClassName, extraClass)}
    onclick={toggle}
    onkeydown={keydown}
  >
    {#if indicator.present}
      <span
        {@attach indicator.attach}
        data-state={dataState}
        data-disabled={disabled ? "" : undefined}
        data-slot="checkbox-indicator"
        data-initial={initial.current || undefined}
        class={checkboxIndicatorClassName}
        style="pointer-events:none"
      >
        <!-- The indicator shows on and partly on; the box's data-state picks the glyph. Icons as in a 16px control. -->
        <IconCheck size={16} class="in-data-[state=indeterminate]:hidden" />
        <IconMinus size={16} class="hidden in-data-[state=indeterminate]:block" />
      </span>
    {/if}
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
    checked={current === true}
    defaultChecked={initialChecked === true}
    {required}
    {disabled}
  />
{/snippet}

{#if labelled}
  <LabelRow id={id!} {label} {description} {descriptionId} {required} {requiredText} {disabled} class={className}>{@render box()}</LabelRow>
{:else}
  {@render box(className)}
{/if}
