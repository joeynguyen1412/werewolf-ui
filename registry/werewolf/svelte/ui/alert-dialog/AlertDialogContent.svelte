<script lang="ts">
  import { AlertDialog as AlertDialogPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { layerControl, useAgentControl } from "@/registry/werewolf/svelte/lib/agent-control"
  import { dialogOverlayClassName, keepTakenEscape } from "@/registry/werewolf/svelte/ui/dialog"
  import { alertDialogContentClassName, alertDialogSizeClassNames, type AlertDialogContentProps } from "."

  // The primitive gives role="alertdialog", the focus trap, Escape to cancel and no close on a scrim click. No corner
  // close: Cancel or Escape are the way out.
  let { size = "md", class: className, onEscapeKeydown: escapeKeydown, children, ...rest }: AlertDialogContentProps = $props()
  let panel = $state<HTMLElement | null>(null)
  useAgentControl(() => layerControl(() => panel, { kind: "alertdialog" }))
  const escape = keepTakenEscape(() => escapeKeydown)

  // Focus goes to Cancel when it opens, so a stray Enter loses nothing.
  function onOpenAutoFocus(event: Event) {
    const cancel = panel?.querySelector<HTMLElement>('[data-slot="alert-dialog-cancel"]')
    if (!cancel) return
    event.preventDefault()
    setTimeout(() => cancel.isConnected && cancel.focus())
  }
</script>

<svelte:document onkeydown={escape.note} />

<AlertDialogPrimitive.Portal>
  <AlertDialogPrimitive.Overlay data-slot="alert-dialog-overlay" class={dialogOverlayClassName} />
  <AlertDialogPrimitive.Content
    data-slot="alert-dialog-content"
    {...rest}
    bind:ref={panel}
    data-size={size}
    class={cn(alertDialogContentClassName, alertDialogSizeClassNames[size], className)}
    {onOpenAutoFocus}
    onEscapeKeydown={escape.onEscapeKeydown}
  >
    {@render children?.()}
  </AlertDialogPrimitive.Content>
</AlertDialogPrimitive.Portal>
