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
