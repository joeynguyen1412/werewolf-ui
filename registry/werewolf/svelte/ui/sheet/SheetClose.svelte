<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui"

  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import type { SheetTriggerProps } from "."

  // child puts the close behavior on your own Button: spread the props it gets.
  let { child: own, children, ...rest }: SheetTriggerProps = $props()
</script>

<!-- A plain button, as in React: type="button", and the open state stays on the panel. -->
<DialogPrimitive.Close data-slot="sheet-close" {...rest}>
  {#snippet child({ props })}
    {#if own}{@render own({ props })}{:else}<button {...omitProps(props, ["data-state"])} type="button">{@render children?.()}</button>{/if}
  {/snippet}
</DialogPrimitive.Close>
