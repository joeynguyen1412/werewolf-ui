<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { dialogDescriptionClassName, omitProps, type DialogDescriptionProps } from "."

  let { class: className, children, ...rest }: DialogDescriptionProps = $props()
</script>

<DialogPrimitive.Description {...rest} data-slot="dialog-description" class={cn(dialogDescriptionClassName, className)}>
  {#snippet child({ props })}
    <p {...omitProps(props, ["data-state"])}>{@render children?.()}</p>
  {/snippet}
</DialogPrimitive.Description>
