<script setup lang="ts">
import { DropdownMenuLabel } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dropdownMenuInsetClassName, dropdownMenuLabelClassName, type DropdownMenuLabelProps } from "."

const { inset = false, asChild, class: className } = defineProps<DropdownMenuLabelProps>()
</script>

<template>
  <DropdownMenuLabel data-slot="dropdown-menu-label" :as-child="asChild" :class="cn(dropdownMenuLabelClassName, inset && dropdownMenuInsetClassName, className)">
    <slot />
  </DropdownMenuLabel>
</template>
