<script lang="ts">
  import { getContext } from "svelte"
  import { Select as SelectPrimitive } from "bits-ui"
  import IconSelector from "@tabler/icons-svelte-runes/icons/selector"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { selectAgentKey, selectKey, selectLeadingClassName, selectLeadingGaps, selectLeadingIconSizes, selectTriggerVariants, type SelectAgent, type SelectContext, type SelectTriggerProps } from "."

  let { size = "md", invalid, "aria-invalid": ariaInvalid, class: className, children, leadingIcon, ...rest }: SelectTriggerProps = $props()
  let trigger = $state<HTMLElement | null>(null)
  const select = getContext<SelectContext>(selectKey)
  $effect(() => {
    select.trigger = trigger
  })
  const agent = getContext<SelectAgent | undefined>(selectAgentKey)
  if (agent) agent.trigger = () => trigger
</script>

<SelectPrimitive.Trigger data-slot="select-trigger" {...rest} bind:ref={trigger} data-size={size} aria-invalid={invalid ? true : ariaInvalid} class={cn(selectTriggerVariants({ size }), className)}>
  {#if leadingIcon}
    <span class={cn(selectLeadingClassName, selectLeadingGaps[size])}>
      <span data-slot="select-leading-icon" aria-hidden="true" class={cn("flex shrink-0", selectLeadingIconSizes[size])}>{@render leadingIcon()}</span>
      {@render children?.()}
    </span>
  {:else}
    {@render children?.()}
  {/if}
  <!-- 16px in sm, md and lg controls, 20px in xl. -->
  <IconSelector size={size === "xl" ? 20 : 16} aria-hidden="true" />
</SelectPrimitive.Trigger>
