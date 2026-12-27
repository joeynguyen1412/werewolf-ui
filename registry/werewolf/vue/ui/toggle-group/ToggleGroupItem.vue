<script setup lang="ts">
// In a single group each item is a radio (aria-checked); in a multiple group a toggle button (aria-pressed).
import { computed, inject } from "vue"
import { ToggleGroupItem } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { toggleVariants } from "@/registry/werewolf/vue/ui/toggle"
import { toggleGroupItemClassName, toggleGroupKey, toggleGroupSlidingItemClassName, type ToggleGroupItemProps } from "."

const { value, variant, size, iconOnly = false, disabled, class: className } = defineProps<ToggleGroupItemProps>()
const group = inject(
  toggleGroupKey,
  computed(() => ({ variant: "default" as const, size: "md" as const, single: false, isOn: () => false })),
)
const itemVariant = computed(() => variant ?? group.value.variant)
const itemSize = computed(() => size ?? group.value.size)
</script>

<template>
  <ToggleGroupItem
    data-slot="toggle-group-item"
    :data-variant="itemVariant"
    :data-size="itemSize"
    :data-icon-only="iconOnly || undefined"
    :data-value="value"
    :role="group.single ? 'radio' : undefined"
    :aria-checked="group.single ? group.isOn(value) : undefined"
    :aria-pressed="group.single ? undefined : group.isOn(value)"
    :value="value"
    :disabled="disabled"
    :class="cn(toggleVariants({ variant: itemVariant, size: itemSize, iconOnly }), toggleGroupItemClassName, toggleGroupSlidingItemClassName, className)"
  >
    <slot />
  </ToggleGroupItem>
</template>
