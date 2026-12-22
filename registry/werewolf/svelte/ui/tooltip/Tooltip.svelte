<script lang="ts">
  import { getContext } from "svelte"
  import { Tooltip as TooltipPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { TOOLTIP_DELAY, TOOLTIP_SIDE_OFFSET, tooltipContentClassName, tooltipGroupKey, type TooltipProps } from "."

  let {
    content,
    side = "top",
    align = "center",
    sideOffset = TOOLTIP_SIDE_OFFSET,
    delayDuration,
    disabled = false,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    class: className,
    child,
  }: TooltipProps = $props()
  const uid = $props.id()
  const contentId = `${uid}-tooltip`
  const grouped = getContext<boolean | undefined>(tooltipGroupKey) ?? false
  // Uncontrolled, the tooltip starts from defaultOpen and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  function setOpen(next: boolean) {
    own = next
    if (open !== undefined) open = next
    onOpenChange?.(next)
  }
</script>

{#snippet tooltip()}
  <TooltipPrimitive.Root open={isOpen} onOpenChange={setOpen} {delayDuration}>
    <TooltipPrimitive.Trigger>
      <!-- While the tooltip shows, the trigger is described by it, so a screen reader reads the hint with its name. -->
      {#snippet child({ props })}{@render triggerChild({ props: { ...props, "aria-describedby": isOpen ? contentId : undefined } })}{/snippet}
    </TooltipPrimitive.Trigger>
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content id={contentId} role="tooltip" data-slot="tooltip" {side} {align} {sideOffset} collisionPadding={TOOLTIP_SIDE_OFFSET} class={cn(tooltipContentClassName, className)}>
        {#if typeof content === "function"}{@render content()}{:else}{content}{/if}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  </TooltipPrimitive.Root>
{/snippet}

{#snippet triggerChild({ props }: { props: Record<string, unknown> })}{@render child({ props })}{/snippet}

{#if disabled}
  {@render child({ props: {} })}
{:else if grouped}
  <!-- Inside a TooltipGroup the tooltip shares the group's timing; on its own it keeps its own. -->
  {@render tooltip()}
{:else}
  <TooltipPrimitive.Provider delayDuration={delayDuration ?? TOOLTIP_DELAY}>{@render tooltip()}</TooltipPrimitive.Provider>
{/if}
