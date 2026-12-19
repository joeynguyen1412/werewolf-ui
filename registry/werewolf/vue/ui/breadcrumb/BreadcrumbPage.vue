<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { breadcrumbPageClassName, type BreadcrumbPartProps } from "."

// The page the user is on: text, not a link.
const { class: className } = defineProps<BreadcrumbPartProps>()
</script>

<template>
  <span data-slot="breadcrumb-page" aria-current="page" :class="cn(breadcrumbPageClassName, className)"><slot /></span>
</template>
