<script lang="ts">
  import { setContext } from "svelte"
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import { dropdownMenuModalKey, type DropdownMenuProps } from "."

  let { open = $bindable(), defaultOpen = false, onOpenChange, modal = true, dir, children }: DropdownMenuProps = $props()
  setContext(dropdownMenuModalKey, () => modal)
  // Left out, the menu keeps its own open state, starting from defaultOpen.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  function setOpen(next: boolean) {
    own = next
    open = next
    onOpenChange?.(next)
  }
</script>

<MenuPrimitive.Root open={isOpen} onOpenChange={setOpen} {dir}>{@render children?.()}</MenuPrimitive.Root>
