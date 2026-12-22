<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui"

  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import type { DialogTriggerProps } from "."

  // child puts the close behavior on your own Button: spread the props it gets.
  let { child: own, children, ...rest }: DialogTriggerProps = $props()
</script>

<!-- A plain button, as in React: type="button", and the open state stays on the panel. -->
<DialogPrimitive.Close {...rest} data-slot="dialog-close">
  {#snippet child({ props })}
    {#if own}{@render own({ props })}{:else}<button {...omitProps(props, ["data-state"])} type="button">{@render children?.()}</button>{/if}
  {/snippet}
</DialogPrimitive.Close>
