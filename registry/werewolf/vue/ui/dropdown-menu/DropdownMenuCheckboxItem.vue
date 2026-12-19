<script setup lang="ts">
import { DropdownMenuCheckboxItem } from "reka-ui"
import { IconCheck } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { dropdownMenuIndicatorClassName, dropdownMenuInsetClassName, dropdownMenuItemClassName, type DropdownMenuCheckboxItemProps } from "."

const { disabled = false, textValue, class: className } = defineProps<Omit<DropdownMenuCheckboxItemProps, "checked">>()
// The indicator's slot stays in place when the item is off, so checked and unchecked labels line up.
const checked = defineModel<boolean | "indeterminate">("checked", { default: false })
const emit = defineEmits<{ select: [event: Event] }>()
</script>

<template>
  <DropdownMenuCheckboxItem
    v-model="checked"
    data-slot="dropdown-menu-checkbox-item"
    :disabled="disabled"
    :text-value="textValue"
    :data-text-value="textValue"
    :class="cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)"
    @select="emit('select', $event)"
  >
    <span :class="dropdownMenuIndicatorClassName"><IconCheck v-if="checked !== false" :size="16" /></span>
    <slot />
  </DropdownMenuCheckboxItem>
</template>
