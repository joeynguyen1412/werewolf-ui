<script lang="ts">
  import { AlertDialog as AlertDialogPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { dialogDescriptionClassName } from "@/registry/werewolf/svelte/ui/dialog"
  import type { AlertDialogDescriptionProps } from "."

  let { class: className, children, ...rest }: AlertDialogDescriptionProps = $props()
</script>

<AlertDialogPrimitive.Description data-slot="alert-dialog-description" {...rest} class={cn(dialogDescriptionClassName, className)}>
  {#snippet child({ props })}
    <p {...omitProps(props, ["data-state"])}>{@render children?.()}</p>
  {/snippet}
</AlertDialogPrimitive.Description>
