<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { dialogDescriptionClassName, type DialogDescriptionProps } from "."

  let { class: className, children, ...rest }: DialogDescriptionProps = $props()
</script>

<DialogPrimitive.Description data-slot="dialog-description" {...rest} class={cn(dialogDescriptionClassName, className)}>
  {#snippet child({ props })}
    <p {...omitProps(props, ["data-state"])}>{@render children?.()}</p>
  {/snippet}
</DialogPrimitive.Description>
