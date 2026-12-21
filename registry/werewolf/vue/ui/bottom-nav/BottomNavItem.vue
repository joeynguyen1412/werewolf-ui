<script setup lang="ts">
import { Comment, Fragment, Text, computed, inject, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/vue/ui/badge"
import {
  bottomNavBadgeClassName,
  bottomNavDotClassName,
  bottomNavIconClassName,
  bottomNavIconsClassName,
  bottomNavItemClassName,
  bottomNavKey,
  bottomNavLabelClassName,
  type BottomNavItemProps,
} from "."

defineOptions({ inheritAttrs: false })
const { href, label, active = false, count, dot = false, class: className } = defineProps<BottomNavItemProps>()
const slots = defineSlots<{
  /** The icon of an item that is not selected. */
  icon?(): unknown
  /** The filled icon of the selected item. Both stay mounted and cross-fade. */
  "active-icon"?(): unknown
}>()
const context = inject(bottomNavKey)
if (!context) throw new Error("BottomNavItem must be used inside BottomNav")

function hasNodes(nodes: unknown): boolean {
  if (!Array.isArray(nodes)) return nodes != null
  return (nodes as VNode[]).some((node) =>
    node.type === Fragment ? hasNodes(node.children) : node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
}
const hasActiveIcon = () => Boolean(slots["active-icon"] && hasNodes(slots["active-icon"]()))

const selected = computed(() => (context.value.value === undefined ? active : context.value.value === href))
const shown = computed(() => (count !== undefined && count > 0 ? count : 0))
const dotted = computed(() => dot && shown.value === 0)
const accessibleLabel = computed(() =>
  shown.value > 0 ? context.value.countLabel(label, shown.value) : dotted.value ? context.value.dotLabel(label) : undefined,
)
</script>

<template>
  <li :data-active="selected ? 'true' : undefined" class="min-w-0 flex-1">
    <a
      data-slot="bottom-nav-item"
      v-bind="$attrs"
      :href="href"
      :aria-current="selected ? 'page' : undefined"
      :aria-label="($attrs['aria-label'] as string | undefined) ?? accessibleLabel"
      :class="cn(bottomNavItemClassName, className)"
    >
      <span :class="bottomNavIconClassName" :data-active="selected ? 'true' : undefined" aria-hidden="true">
        <!-- Both icons stay mounted in one cell and cross-fade, so the outline leaves as the fill arrives instead of
             swapping in one frame (DESIGN.md 11, text and marks change in place). -->
        <span v-if="hasActiveIcon()" data-slot="bottom-nav-icons" :class="bottomNavIconsClassName">
          <span :class="cn('inline-flex', selected && 'opacity-0')"><slot name="icon" /></span>
          <span :class="cn('inline-flex', !selected && 'opacity-0')"><slot name="active-icon" /></span>
        </span>
        <slot v-else name="icon" />
        <Badge v-if="shown > 0" aria-hidden="true" variant="destructive" :class="bottomNavBadgeClassName">{{ count }}</Badge>
        <Badge v-if="dotted" dot variant="destructive" data-slot="bottom-nav-dot" :class="bottomNavDotClassName" />
      </span>
      <span data-slot="bottom-nav-label" :class="cn(bottomNavLabelClassName, !context.showLabels && 'sr-only')">{{ label }}</span>
    </a>
  </li>
</template>
