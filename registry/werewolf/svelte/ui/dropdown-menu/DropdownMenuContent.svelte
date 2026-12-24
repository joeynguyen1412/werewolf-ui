<script lang="ts">
  import { getContext } from "svelte"
  import { DropdownMenu as MenuPrimitive } from "bits-ui"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { DROPDOWN_MENU_COLLISION_PADDING, DROPDOWN_MENU_SIDE_OFFSET, dropdownMenuContentClassName, dropdownMenuModalKey, type DropdownMenuContentProps } from "."

  // Attributes (an aria-label, a data-slot of a menu built on this one) go on the menu, not on the portal around it.
  let {
    side = "bottom",
    align = "start",
    sideOffset = DROPDOWN_MENU_SIDE_OFFSET,
    alignOffset = 0,
    collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
    avoidCollisions = true,
    loop = false,
    forceMount,
    class: className,
    children,
    ...rest
  }: DropdownMenuContentProps = $props()
  const modal = getContext<(() => boolean) | undefined>(dropdownMenuModalKey) ?? (() => true)
</script>

<MenuPrimitive.Portal>
  <MenuPrimitive.Content
    data-slot="dropdown-menu-content"
    preventScroll={modal()}
    strategy="fixed"
    {...rest}
    {side}
    {align}
    {sideOffset}
    {alignOffset}
    {collisionPadding}
    {avoidCollisions}
    {loop}
    forceMount={forceMount || undefined}
    class={cn(dropdownMenuContentClassName, className)}
  >
    {@render children?.()}
  </MenuPrimitive.Content>
</MenuPrimitive.Portal>
