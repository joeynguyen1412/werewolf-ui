<script lang="ts">
  import { getContext } from "svelte"
  import { Select as SelectPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { selectCollectKey, selectLabelClassName, type SelectPartProps } from "."

  let { class: className, children, ...rest }: SelectPartProps = $props()
  const collecting = getContext<boolean | undefined>(selectCollectKey)
</script>

{#if collecting}
  <div data-slot="select-label">{@render children?.()}</div>
{:else}
  <SelectPrimitive.GroupHeading data-slot="select-label" {...rest} class={cn(selectLabelClassName, className)}>{@render children?.()}</SelectPrimitive.GroupHeading>
{/if}
