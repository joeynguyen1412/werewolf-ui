<script lang="ts">
  import { setContext } from "svelte"
  import { Dialog as DialogPrimitive } from "bits-ui"

  import { dialogModalKey, type DialogProps } from "."

  let { open = $bindable(), defaultOpen = false, onOpenChange, modal = true, children }: DialogProps = $props()
  // Uncontrolled, the dialog starts from defaultOpen and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  function setOpen(next: boolean) {
    own = next
    if (open !== undefined) open = next
    onOpenChange?.(next)
  }
  // The content reads it: a dialog that is not modal neither traps focus nor locks the page's scroll.
  setContext(dialogModalKey, () => modal)
</script>

<DialogPrimitive.Root open={isOpen} onOpenChange={setOpen}>{@render children?.()}</DialogPrimitive.Root>
