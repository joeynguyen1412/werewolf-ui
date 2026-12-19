<script setup lang="ts">
import { IconDots } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { breadcrumbEllipsisClassName, type BreadcrumbPartProps } from "."

// Stands for the steps left out of a long path. Put it in a menu trigger to list them; the trigger takes the name.
const { class: className } = defineProps<BreadcrumbPartProps>()
</script>

<template>
  <span data-slot="breadcrumb-ellipsis" aria-hidden="true" :class="cn(breadcrumbEllipsisClassName, className)">
    <IconDots :size="16" />
  </span>
</template>
