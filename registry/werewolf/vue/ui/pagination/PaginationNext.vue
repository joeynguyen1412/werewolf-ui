<script setup lang="ts">
import { IconChevronRight } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { PaginationLink, paginationStepVariants, type PaginationLinkProps } from "."

const { class: className, ...rest } = defineProps<PaginationLinkProps>()
</script>

<template>
  <PaginationLink v-bind="rest" :class="cn(paginationStepVariants(), 'gap-xs', className)">
    <slot>Next</slot>
    <IconChevronRight :size="16" class="rtl:rotate-180" />
  </PaginationLink>
</template>
