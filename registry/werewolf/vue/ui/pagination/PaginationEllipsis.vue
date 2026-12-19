<script setup lang="ts">
import { IconDots } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { paginationEllipsisClassName, type PaginationPartProps } from "."

// Stands for the pages left out. Decorative: the page numbers around it say where the gap is.
const { class: className } = defineProps<PaginationPartProps>()
</script>

<template>
  <span data-slot="pagination-ellipsis" aria-hidden="true" :class="cn(paginationEllipsisClassName, className)"><IconDots :size="16" /></span>
</template>
