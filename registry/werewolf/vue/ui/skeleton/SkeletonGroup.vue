<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { skeletonGroupClassName, skeletonGroupStatusClassName, type SkeletonGroupProps } from "."

defineOptions({ inheritAttrs: false })
const { label = "Loading", class: className } = defineProps<SkeletonGroupProps>()
</script>

<!-- The status sits next to the busy region, not inside it: some screen readers hold back what changes inside an
     aria-busy region until it is done. -->
<template>
  <span data-slot="skeleton-group-status" role="status" aria-live="polite" :class="skeletonGroupStatusClassName">{{ label }}</span>
  <div v-bind="$attrs" data-slot="skeleton-group" aria-busy="true" :class="cn(skeletonGroupClassName, className)"><slot /></div>
</template>
