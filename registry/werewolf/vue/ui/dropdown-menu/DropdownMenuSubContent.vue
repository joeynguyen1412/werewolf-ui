<script setup lang="ts">
import { DropdownMenuPortal, DropdownMenuSubContent, injectDropdownMenuRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  DROPDOWN_MENU_COLLISION_PADDING,
  DROPDOWN_MENU_SUB_ALIGN_OFFSET,
  DROPDOWN_MENU_SUB_SIDE_OFFSET,
  dropdownMenuContentClassName,
  tabFromTrigger,
  type DropdownMenuSubContentProps,
} from "."

// Attributes go on the submenu, not on the portal around it.
defineOptions({ inheritAttrs: false })
const {
  sideOffset = DROPDOWN_MENU_SUB_SIDE_OFFSET,
  alignOffset = DROPDOWN_MENU_SUB_ALIGN_OFFSET,
  collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
  avoidCollisions = true,
  loop = false,
  forceMount,
  class: className,
} = defineProps<DropdownMenuSubContentProps>()
const root = injectDropdownMenuRootContext()
</script>

<template>
  <DropdownMenuPortal>
    <DropdownMenuSubContent
      data-slot="dropdown-menu-sub-content"
      v-bind="$attrs"
      :side-offset="sideOffset"
      :align-offset="alignOffset"
      :collision-padding="collisionPadding"
      :avoid-collisions="avoidCollisions"
      :loop="loop"
      :force-mount="forceMount || undefined"
      :class="cn(dropdownMenuContentClassName, className)"
      @keydown="tabFromTrigger($event, root)"
    >
      <slot />
    </DropdownMenuSubContent>
  </DropdownMenuPortal>
</template>
