<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { collapsibleClassName, collapsibleKey, type CollapsibleContext, type CollapsibleProps } from "."

  let { open = $bindable(), defaultOpen = false, onOpenChange, disabled = false, class: className, children, ...rest }: CollapsibleProps = $props()
  // Uncontrolled, the section starts from defaultOpen and keeps its own state.
  // svelte-ignore state_referenced_locally
  let own = $state(defaultOpen)
  const isOpen = $derived(open ?? own)
  const uid = $props.id()

  setContext<CollapsibleContext>(collapsibleKey, {
    get open() {
      return isOpen
    },
    get disabled() {
      return disabled
    },
    contentId: `${uid}-content`,
    toggle() {
      if (disabled) return
      own = !isOpen
      open = own
      onOpenChange?.(own)
    },
  })
</script>

<div {...rest} data-slot="collapsible" data-state={isOpen ? "open" : "closed"} data-disabled={disabled ? "" : undefined} class={cn(collapsibleClassName, className)}>
  {@render children?.()}
</div>
