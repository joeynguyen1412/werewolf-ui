<script lang="ts">
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { DROPDOWN_MENU_COLLISION_PADDING, DROPDOWN_MENU_SUB_ALIGN_OFFSET, DROPDOWN_MENU_SUB_SIDE_OFFSET, dropdownMenuContentClassName, type DropdownMenuSubContentProps } from "."

  // Attributes go on the submenu, not on the portal around it.
  let {
    sideOffset = DROPDOWN_MENU_SUB_SIDE_OFFSET,
    alignOffset = DROPDOWN_MENU_SUB_ALIGN_OFFSET,
    collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
    avoidCollisions = true,
    loop = false,
    forceMount,
    class: className,
    children,
    ...rest
  }: DropdownMenuSubContentProps = $props()
</script>

<MenuPrimitive.Portal>
  <MenuPrimitive.SubContent
    data-slot="dropdown-menu-sub-content"
    {...rest}
    {sideOffset}
    {alignOffset}
    {collisionPadding}
    {avoidCollisions}
    {loop}
    forceMount={forceMount || undefined}
    class={cn(dropdownMenuContentClassName, className)}
  >
    {@render children?.()}
  </MenuPrimitive.SubContent>
</MenuPrimitive.Portal>
