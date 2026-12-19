<script setup lang="ts">
import { DropdownMenuItem } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import DropdownMenuShortcut from "./DropdownMenuShortcut.vue"
import {
  dropdownMenuInsetClassName,
  dropdownMenuItemClassName,
  dropdownMenuItemDestructiveClassName,
  type DropdownMenuItemProps,
} from "."

const { asChild, disabled = false, textValue, destructive = false, inset = false, shortcut, class: className } = defineProps<DropdownMenuItemProps>()
const emit = defineEmits<{ select: [event: Event] }>()
defineSlots<{ default?: () => unknown; "leading-icon"?: () => unknown }>()
</script>

<template>
  <DropdownMenuItem
    data-slot="dropdown-menu-item"
    :as-child="asChild"
    :disabled="disabled"
    :text-value="textValue"
    :data-text-value="textValue"
    :data-destructive="destructive || undefined"
    :class="cn(dropdownMenuItemClassName, destructive && dropdownMenuItemDestructiveClassName, inset && dropdownMenuInsetClassName, className)"
    @select="emit('select', $event)"
  >
    <slot v-if="asChild" />
    <template v-else>
      <slot name="leading-icon" />
      <slot />
      <DropdownMenuShortcut v-if="shortcut">{{ shortcut }}</DropdownMenuShortcut>
    </template>
  </DropdownMenuItem>
</template>
