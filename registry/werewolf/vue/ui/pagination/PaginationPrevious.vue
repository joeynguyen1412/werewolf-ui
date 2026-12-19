<script setup lang="ts">
import { IconChevronLeft } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { PaginationLink, paginationStepVariants, type PaginationLinkProps } from "."

const { class: className, ...rest } = defineProps<PaginationLinkProps>()
</script>

<template>
  <PaginationLink v-bind="rest" :class="cn(paginationStepVariants(), 'gap-xs', className)">
    <IconChevronLeft :size="16" class="rtl:rotate-180" />
    <slot>Previous</slot>
  </PaginationLink>
</template>
