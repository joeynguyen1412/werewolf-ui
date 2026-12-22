<script lang="ts">
  import { setContext } from "svelte"
  import { Popover as PopoverPrimitive } from "bits-ui"

  import { popoverKey, type PopoverContext, type PopoverProps } from "."

  let { open = $bindable(), defaultOpen = false, onOpenChange, modal = false, children }: PopoverProps = $props()
  // Uncontrolled, the popover starts from defaultOpen and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  function setOpen(next: boolean) {
    own = next
    if (open !== undefined) open = next
    onOpenChange?.(next)
  }
  let anchor = $state<HTMLElement | null>(null)
  setContext<PopoverContext>(popoverKey, {
    get modal() {
      return modal
    },
    get anchor() {
      return anchor
    },
    set anchor(element) {
      anchor = element
    },
  })
</script>

<PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>{@render children?.()}</PopoverPrimitive.Root>
