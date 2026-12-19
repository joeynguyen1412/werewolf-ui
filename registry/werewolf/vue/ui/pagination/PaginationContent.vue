<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { paginationContentClassName, type PaginationPartProps } from "."

const { class: className } = defineProps<PaginationPartProps>()
</script>

<template>
  <ul data-slot="pagination-content" :class="cn(paginationContentClassName, className)"><slot /></ul>
</template>
