<script lang="ts">
  import { getContext } from "svelte"
  import { Dialog as DialogPrimitive } from "bits-ui"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { dialogCloseClassName, dialogContentVariants, dialogModalKey, dialogOverlayClassName, omitProps, type DialogContentProps } from "."

  let { size = "md", showCloseButton = true, overlayClass, dismissible = true, closeLabel = "Close", class: className, children, ...rest }: DialogContentProps = $props()
  const modal = getContext<(() => boolean) | undefined>(dialogModalKey) ?? (() => true)

  function onInteractOutside(event: PointerEvent) {
    if (!dismissible) event.preventDefault()
  }
</script>

<DialogPrimitive.Portal>
  <DialogPrimitive.Overlay data-slot="dialog-overlay" class={cn(dialogOverlayClassName, overlayClass)} />
  <DialogPrimitive.Content
    {...rest}
    data-slot="dialog-content"
    data-size={size}
    data-dismissible={dismissible ? undefined : "false"}
    class={cn(dialogContentVariants({ size }), className)}
    trapFocus={modal()}
    preventScroll={modal()}
    {onInteractOutside}
  >
    {@render children?.()}
    {#if showCloseButton}
      <DialogPrimitive.Close>
        {#snippet child({ props })}
          <button {...omitProps(props, ["data-state"])} type="button" data-slot="dialog-close-button" class={dialogCloseClassName}>
            <IconX size={16} />
            <span class="sr-only">{closeLabel}</span>
          </button>
        {/snippet}
      </DialogPrimitive.Close>
    {/if}
  </DialogPrimitive.Content>
</DialogPrimitive.Portal>
