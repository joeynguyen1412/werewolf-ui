<script setup lang="ts">
import { PopoverContent, PopoverPortal } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { POPOVER_COLLISION_PADDING, POPOVER_SIDE_OFFSET, popoverContentClassName, type PopoverContentProps } from "."

const { side = "bottom", align = "center", sideOffset = POPOVER_SIDE_OFFSET, collisionPadding = POPOVER_COLLISION_PADDING, class: className } = defineProps<PopoverContentProps>()
</script>

<template>
  <PopoverPortal>
    <PopoverContent data-slot="popover-content" :side="side" :align="align" :side-offset="sideOffset" :collision-padding="collisionPadding" :class="cn(popoverContentClassName, className)">
      <slot />
    </PopoverContent>
  </PopoverPortal>
</template>
