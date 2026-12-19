<script setup lang="ts">
import { inject, type FunctionalComponent } from "vue"
import { TooltipContent, TooltipPortal, TooltipProvider, TooltipRoot, TooltipTrigger } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { TOOLTIP_DELAY, TOOLTIP_SIDE_OFFSET, tooltipContentClassName, tooltipGroupKey, type TooltipProps } from "."

const {
  content,
  side = "top",
  align = "center",
  sideOffset = TOOLTIP_SIDE_OFFSET,
  delayDuration,
  disabled = false,
  defaultOpen,
  class: className,
} = defineProps<TooltipProps>()
// The default slot is the element the tooltip describes. It must take focus (a button or a link), so keyboard users
// get the hint too.
defineSlots<{ default(): unknown; content?(): unknown }>()
const open = defineModel<boolean | undefined>("open", { default: undefined })
const grouped = inject(tooltipGroupKey, false)
// In a group the root renders as is, under the group's own provider.
const GroupedRoot: FunctionalComponent = (_, { slots }) => slots.default?.()
GroupedRoot.inheritAttrs = false
</script>

<template>
  <slot v-if="disabled" />
  <!-- Inside a TooltipGroup the tooltip shares the group's timing; on its own it keeps its own. -->
  <component :is="grouped ? GroupedRoot : TooltipProvider" v-else :delay-duration="delayDuration ?? TOOLTIP_DELAY">
    <TooltipRoot v-model:open="open" :default-open="defaultOpen" :delay-duration="delayDuration">
      <TooltipTrigger as-child><slot /></TooltipTrigger>
      <TooltipPortal>
        <TooltipContent data-slot="tooltip" :side="side" :align="align" :side-offset="sideOffset" :collision-padding="TOOLTIP_SIDE_OFFSET" :class="cn(tooltipContentClassName, className)">
          <slot name="content">{{ content }}</slot>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </component>
</template>
