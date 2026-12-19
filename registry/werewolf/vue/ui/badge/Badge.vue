<script setup lang="ts">
import { Comment, Text, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { badgeDotClassName, badgeDotColors, badgeDotRingClassName, badgeVariants, type BadgeProps } from "."

const { variant = "default", size = "md", dot = false, ring = false, ariaLabel, class: className } = defineProps<BadgeProps>()
const slots = defineSlots<{ default?(): VNode[] }>()

// Called while rendering: a slot with only whitespace or comments is no label.
function hasLabel() {
  return (slots.default?.() ?? []).some(
    (node) => node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}
</script>

<!-- A dot with no label is the dot alone: no pill, padding or height. With aria-label it is an image with that name
     (a notification dot that means something); without one it is decorative, for a parent that names it. -->
<template>
  <span
    v-if="dot && !hasLabel()"
    data-slot="badge"
    :data-variant="variant"
    data-dot-only=""
    :role="ariaLabel ? 'img' : undefined"
    :aria-label="ariaLabel"
    :aria-hidden="ariaLabel ? undefined : 'true'"
    :class="cn(badgeDotClassName, 'inline-block', badgeDotColors[variant], ring && badgeDotRingClassName, className)"
  />
  <span v-else data-slot="badge" :data-variant="variant" :data-size="size" :aria-label="ariaLabel" :class="cn(badgeVariants({ variant, size }), className)">
    <span v-if="dot" data-slot="badge-dot" aria-hidden="true" :class="cn(badgeDotClassName, badgeDotColors[variant])" />
    <slot />
  </span>
</template>
