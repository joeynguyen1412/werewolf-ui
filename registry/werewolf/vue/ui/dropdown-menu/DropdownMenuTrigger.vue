<script setup lang="ts">
import { DropdownMenuTrigger } from "reka-ui"

import type { DropdownMenuTriggerProps } from "."

// Opens on press, so the menu is already there when the button is released, on Enter or Space, and on ArrowDown.
const { asChild, disabled } = defineProps<DropdownMenuTriggerProps>()
</script>

<template>
  <DropdownMenuTrigger data-slot="dropdown-menu-trigger" :as-child="asChild" :disabled="disabled" :data-disabled="disabled ? '' : undefined">
    <slot />
  </DropdownMenuTrigger>
</template>
