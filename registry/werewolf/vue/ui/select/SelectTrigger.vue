<script setup lang="ts">
import { SelectIcon, SelectTrigger } from "reka-ui"
import { IconSelector } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { selectLeadingClassName, selectLeadingGaps, selectLeadingIconSizes, selectTriggerVariants, type SelectTriggerProps } from "."

const { size = "md", invalid, ariaInvalid, disabled, class: className } = defineProps<SelectTriggerProps>()
// leading-icon: a decorative icon before the value (a globe for language). Hidden from screen readers.
const slots = defineSlots<{ default?(): unknown; "leading-icon"?(): unknown }>()
</script>

<template>
  <SelectTrigger
    data-slot="select-trigger"
    :data-size="size"
    :disabled="disabled"
    :aria-invalid="invalid ? true : ariaInvalid"
    :class="cn(selectTriggerVariants({ size }), className)"
  >
    <span v-if="slots['leading-icon']" :class="cn(selectLeadingClassName, selectLeadingGaps[size])">
      <span data-slot="select-leading-icon" aria-hidden="true" :class="cn('flex shrink-0', selectLeadingIconSizes[size])"><slot name="leading-icon" /></span>
      <slot />
    </span>
    <slot v-else />
    <!-- 16px in sm, md and lg controls, 20px in xl. -->
    <SelectIcon as-child><IconSelector :size="size === 'xl' ? 20 : 16" /></SelectIcon>
  </SelectTrigger>
</template>
