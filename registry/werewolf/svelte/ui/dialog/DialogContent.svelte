<script lang="ts">
  import { getContext } from "svelte"
  import { Dialog as DialogPrimitive } from "bits-ui"
  import IconX from "@tabler/icons-svelte-runes/icons/x"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { layerControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { dialogCloseClassName, dialogContentVariants, dialogModalKey, keepTakenEscape, dialogOverlayClassName, type DialogContentProps } from "."

  let { size = "md", showCloseButton = true, overlayClass, dismissible = true, closeLabel = "Close", class: className, onInteractOutside: interactOutside, onEscapeKeydown: escapeKeydown, children, ...rest }: DialogContentProps = $props()
  const modal = getContext<(() => boolean) | undefined>(dialogModalKey) ?? (() => true)
  let panel = $state<HTMLElement | null>(null)
  useAgentControl(() => layerControl(() => panel, { kind: "dialog" }))
  const escape = keepTakenEscape(() => escapeKeydown)

  function onInteractOutside(event: PointerEvent) {
    interactOutside?.(event)
    if (!dismissible) event.preventDefault()
  }
</script>

<svelte:document onkeydown={escape.note} />

<DialogPrimitive.Portal>
  <!-- As in React, a dialog that is not modal has no scrim, and the page behind it still takes presses. -->
  {#if modal()}<DialogPrimitive.Overlay data-slot="dialog-overlay" class={cn(dialogOverlayClassName, overlayClass)} />{/if}
  <DialogPrimitive.Content
    {...rest}
    bind:ref={panel}
    data-slot="dialog-content"
    data-size={size}
    data-dismissible={dismissible ? undefined : "false"}
    class={cn(dialogContentVariants({ size }), className)}
    trapFocus={modal()}
    preventScroll={modal()}
    preventBodyPointerEvents={modal()}
    {onInteractOutside}
    onEscapeKeydown={escape.onEscapeKeydown}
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
