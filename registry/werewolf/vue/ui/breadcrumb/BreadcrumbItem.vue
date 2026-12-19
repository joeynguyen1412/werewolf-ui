<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { breadcrumbItemClassName, type BreadcrumbPartProps } from "."

const { class: className } = defineProps<BreadcrumbPartProps>()
</script>

<template>
  <li data-slot="breadcrumb-item" :class="cn(breadcrumbItemClassName, className)"><slot /></li>
</template>
