<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import DropdownMenuShortcut from "./DropdownMenuShortcut.svelte"
  import { dropdownMenuInsetClassName, dropdownMenuItemClassName, dropdownMenuItemDestructiveClassName, type DropdownMenuItemProps } from "."

  // child makes your own element (a link) the item, so the icon and shortcut can't be added around it.
  let { disabled = false, textValue, destructive = false, inset = false, leadingIcon, shortcut, class: className, child, children, ...rest }: DropdownMenuItemProps = $props()
</script>

<MenuPrimitive.Item
  {...rest}
  data-slot="dropdown-menu-item"
  {disabled}
  {textValue}
  data-text-value={textValue}
  data-destructive={destructive || undefined}
  class={cn(dropdownMenuItemClassName, destructive && dropdownMenuItemDestructiveClassName, inset && dropdownMenuInsetClassName, className)}
  {child}
>
  {@render leadingIcon?.()}
  {@render children?.()}
  {#if shortcut}<DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>{/if}
</MenuPrimitive.Item>
