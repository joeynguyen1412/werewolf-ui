<script lang="ts">
  import { setContext } from "svelte"
  import { AlertDialog as AlertDialogPrimitive } from "bits-ui"

  import { alertDialogCloseKey, type AlertDialogProps } from "."

  let { open = $bindable(), defaultOpen = false, onOpenChange, children }: Omit<AlertDialogProps, "modal"> = $props()
  // Uncontrolled, the dialog starts from defaultOpen and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  function setOpen(next: boolean) {
    own = next
    if (open !== undefined) open = next
    onOpenChange?.(next)
  }
  // The Action closes the dialog once its own handler has run, as Cancel does.
  setContext(alertDialogCloseKey, () => setOpen(false))
</script>

<AlertDialogPrimitive.Root open={isOpen} onOpenChange={setOpen}>{@render children?.()}</AlertDialogPrimitive.Root>
