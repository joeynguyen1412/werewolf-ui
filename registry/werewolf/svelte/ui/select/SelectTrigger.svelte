<script lang="ts">
  import { Select as SelectPrimitive } from "bits-ui"
  import IconSelector from "@tabler/icons-svelte-runes/icons/selector"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { selectLeadingClassName, selectLeadingGaps, selectLeadingIconSizes, selectTriggerVariants, type SelectTriggerProps } from "."

  let { size = "md", invalid, "aria-invalid": ariaInvalid, class: className, children, leadingIcon, ...rest }: SelectTriggerProps = $props()
</script>

<SelectPrimitive.Trigger {...rest} data-slot="select-trigger" data-size={size} aria-invalid={invalid ? true : ariaInvalid} class={cn(selectTriggerVariants({ size }), className)}>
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
