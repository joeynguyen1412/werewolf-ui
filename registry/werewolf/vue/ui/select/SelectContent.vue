<script setup lang="ts">
import { SelectContent, SelectPortal, SelectScrollDownButton, SelectScrollUpButton, SelectViewport } from "reka-ui"
import { IconChevronDown, IconChevronUp } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { selectContentClassName, selectScrollButtonClassName, type SelectContentProps } from "."

// The list opens over the trigger with the current option aligned to it, at least as wide as the trigger.
defineOptions({ inheritAttrs: false })
const { position, side, align, sideOffset, class: className } = defineProps<SelectContentProps>()
</script>

<template>
  <SelectPortal>
    <SelectContent data-slot="select-content" v-bind="$attrs" :position="position" :side="side" :align="align" :side-offset="sideOffset" :class="cn(selectContentClassName, className)">
      <SelectScrollUpButton data-slot="select-scroll-up" :class="selectScrollButtonClassName"><IconChevronUp :size="16" /></SelectScrollUpButton>
      <SelectViewport><slot /></SelectViewport>
      <SelectScrollDownButton data-slot="select-scroll-down" :class="selectScrollButtonClassName"><IconChevronDown :size="16" /></SelectScrollDownButton>
    </SelectContent>
  </SelectPortal>
</template>
