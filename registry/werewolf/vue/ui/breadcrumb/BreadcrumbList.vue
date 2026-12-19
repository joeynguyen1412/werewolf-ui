<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { breadcrumbListClassName, type BreadcrumbPartProps } from "."

const { class: className } = defineProps<BreadcrumbPartProps>()
</script>

<template>
  <ol data-slot="breadcrumb-list" :class="cn(breadcrumbListClassName, className)"><slot /></ol>
</template>
