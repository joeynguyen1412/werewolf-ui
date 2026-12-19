<script setup lang="ts">
import { DropdownMenuItemIndicator, DropdownMenuRadioItem } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  dropdownMenuIndicatorClassName,
  dropdownMenuInsetClassName,
  dropdownMenuItemClassName,
  dropdownMenuRadioDotClassName,
  type DropdownMenuRadioItemProps,
} from "."

const { value, disabled = false, textValue, class: className } = defineProps<DropdownMenuRadioItemProps>()
const emit = defineEmits<{ select: [event: Event] }>()
</script>

<template>
  <DropdownMenuRadioItem
    data-slot="dropdown-menu-radio-item"
    :value="value"
    :disabled="disabled"
    :text-value="textValue"
    :data-text-value="textValue"
    :class="cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)"
    @select="emit('select', $event)"
  >
    <span :class="dropdownMenuIndicatorClassName">
      <DropdownMenuItemIndicator as-child><span :class="dropdownMenuRadioDotClassName" /></DropdownMenuItemIndicator>
    </span>
    <slot />
  </DropdownMenuRadioItem>
</template>
