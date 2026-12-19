<script setup lang="ts">
import { useId } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import type { EmptyStateProps } from "."

const { title, description, class: className, ariaLabel, ariaLabelledby: ariaLabelledBy } = defineProps<EmptyStateProps>()
// icon, title, description and action are slots; title and description also take a string prop.
const slots = defineSlots<{ icon?(): unknown; title?(): unknown; description?(): unknown; action?(): unknown }>()
const titleId = useId()
</script>

<template>
  <section
    data-slot="empty-state"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledBy ?? (ariaLabel ? undefined : titleId)"
    :class="cn('flex flex-col items-center gap-lg p-2xl text-center font-sans', className)"
  >
    <span v-if="slots.icon" data-slot="empty-state-icon" aria-hidden="true" class="inline-flex shrink-0 [&_svg]:text-icon-secondary"><slot name="icon" /></span>
    <h3 :id="titleId" data-slot="empty-state-title" class="text-md font-medium text-text-primary"><slot name="title">{{ title }}</slot></h3>
    <div v-if="slots.description || description != null" data-slot="empty-state-description" class="max-w-sm text-sm text-text-secondary"><slot name="description">{{ description }}</slot></div>
    <div v-if="slots.action" data-slot="empty-state-actions" class="flex flex-wrap items-center justify-center gap-sm"><slot name="action" /></div>
  </section>
</template>
