<script setup lang="ts">
import { IconChevronRight } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { breadcrumbSeparatorClassName, type BreadcrumbPartProps } from "."

// Decorative: the list already tells screen readers where one step ends.
const { class: className } = defineProps<BreadcrumbPartProps>()
</script>

<template>
  <li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" :class="cn(breadcrumbSeparatorClassName, className)">
    <slot><IconChevronRight :size="16" /></slot>
  </li>
</template>
