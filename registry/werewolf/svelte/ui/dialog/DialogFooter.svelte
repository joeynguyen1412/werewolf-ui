<script lang="ts">
  import { Dialog as DialogPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { Button } from "@/registry/werewolf/svelte/ui/button"
  import { dialogFooterClassName, type DialogFooterProps } from "."

  // Hide the corner close (showCloseButton={false} on DialogContent) only when the footer has a Cancel or Close.
  let { showCloseButton = false, closeLabel = "Close", class: className, children, ...rest }: DialogFooterProps = $props()
</script>

<div data-slot="dialog-footer" {...rest} class={cn(dialogFooterClassName, className)}>
  {@render children?.()}
  {#if showCloseButton}
    <DialogPrimitive.Close>
      {#snippet child({ props })}
        <Button {...omitProps(props, ["data-state"])} variant="secondary">{closeLabel}</Button>
      {/snippet}
    </DialogPrimitive.Close>
  {/if}
</div>
