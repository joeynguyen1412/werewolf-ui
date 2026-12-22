<script lang="ts">
  import { getContext } from "svelte"
  import { Select as SelectPrimitive } from "bits-ui"

  import { selectCollectKey, type SelectPartProps } from "."

  // Options under one heading. role="group", labelled by the SelectLabel inside it.
  let { children, ...rest }: SelectPartProps = $props()
  const collecting = getContext<boolean | undefined>(selectCollectKey)
</script>

{#if collecting}
  <div data-slot="select-group">{@render children?.()}</div>
{:else}
  <SelectPrimitive.Group data-slot="select-group" {...rest}>{@render children?.()}</SelectPrimitive.Group>
{/if}
