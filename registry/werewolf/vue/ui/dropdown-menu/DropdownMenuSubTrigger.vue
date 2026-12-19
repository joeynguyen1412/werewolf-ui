<script setup lang="ts">
import { DropdownMenuSubTrigger } from "reka-ui"
import { IconChevronRight } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  dropdownMenuInsetClassName,
  dropdownMenuItemClassName,
  dropdownMenuSubTriggerClassName,
  type DropdownMenuSubTriggerProps,
} from "."

const { disabled = false, textValue, inset = false, class: className } = defineProps<DropdownMenuSubTriggerProps>()
defineSlots<{ default?: () => unknown; "leading-icon"?: () => unknown }>()
</script>

<template>
  <DropdownMenuSubTrigger
    data-slot="dropdown-menu-sub-trigger"
    :disabled="disabled"
    :text-value="textValue"
    :data-text-value="textValue"
    :class="cn(dropdownMenuItemClassName, dropdownMenuSubTriggerClassName, inset && dropdownMenuInsetClassName, className)"
  >
    <slot name="leading-icon" />
    <slot />
    <IconChevronRight data-slot="dropdown-menu-sub-icon" :size="16" class="ms-auto rtl:rotate-180" aria-hidden="true" />
  </DropdownMenuSubTrigger>
</template>
