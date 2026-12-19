<script setup lang="ts">
import { DropdownMenuSeparator } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dropdownMenuSeparatorClassName, type DropdownMenuClassProps } from "."

const { class: className } = defineProps<DropdownMenuClassProps>()
</script>

<template>
  <DropdownMenuSeparator data-slot="dropdown-menu-separator" aria-orientation="horizontal" :class="cn(dropdownMenuSeparatorClassName, className)" />
</template>
