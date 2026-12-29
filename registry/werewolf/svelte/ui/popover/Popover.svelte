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
    open = next
    onOpenChange?.(next)
  }
  let anchor = $state<HTMLElement | null>(null)
  let trigger = $state<HTMLElement | null>(null)
  $effect(() => {
    if (!modal || !isOpen || !trigger) return
    const el = trigger
    const prev = el.style.pointerEvents
    // Modal sets pointer-events: none on body, so keep the trigger clickable to toggle the panel directly.
    el.style.pointerEvents = "auto"
    return () => {
      el.style.pointerEvents = prev
    }
  })
  setContext<PopoverContext>(popoverKey, {
    get modal() {
      return modal
    },
    get open() {
      return isOpen
    },
    get anchor() {
      return anchor
    },
    set anchor(element) {
      anchor = element
    },
    get trigger() {
      return trigger
    },
    set trigger(element) {
      trigger = element
    },
  })
</script>

<PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>{@render children?.()}</PopoverPrimitive.Root>
