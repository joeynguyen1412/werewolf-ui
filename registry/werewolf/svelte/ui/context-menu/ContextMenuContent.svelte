<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { DropdownMenuContent } from "@/registry/werewolf/svelte/ui/dropdown-menu"
  import { contextMenuContentClassName, contextMenuKey, type ContextMenuContentProps, type ContextMenuContext } from "."

  let { class: className, onCloseAutoFocus, children, ...rest }: ContextMenuContentProps = $props()
  const context = getContext<ContextMenuContext>(contextMenuKey)

  // Focus goes back to the area that opened the menu, not to the point it opened from.
  function closeAutoFocus(event: Event) {
    onCloseAutoFocus?.(event)
    if (!event.defaultPrevented) context.trigger?.focus()
    event.preventDefault()
  }
</script>

<!-- Each opening has a menu of its own. One reopened while it leaves would be the same element, which nothing focuses
     and which does not lock the page again. -->
{#key context.opened}
  <DropdownMenuContent
    data-slot="context-menu-content"
    {...rest}
    side="bottom"
    align="start"
    sideOffset={0}
    class={cn(contextMenuContentClassName, className)}
    onCloseAutoFocus={closeAutoFocus}
  >
    {@render children?.()}
  </DropdownMenuContent>
{/key}
