<script setup lang="ts">
import { Comment, Fragment, computed, onBeforeUpdate, shallowRef, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { avatarVariants } from "@/registry/werewolf/vue/ui/avatar"
import { OVERLAP, avatarStackItemClassName, avatarStackRootClassName, type AvatarStackProps } from "."

const { max = 3, size: sizeProp, label, class: className } = defineProps<AvatarStackProps>()
// Avatars of the same size as size. alt="" on each when label or text nearby names them.
const slots = defineSlots<{ default?: () => VNode[] }>()
// Slots are not reactive: new slot content only re-renders this component. The version lets what reads the slot outside
// that render (a computed, a child) follow it.
const slotVersion = shallowRef(0)
onBeforeUpdate(() => {
  slotVersion.value++
})

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => (node.type === Fragment ? flatten(node.children as VNode[]) : node.type === Comment ? [] : [node]))
}

const layout = computed(() => {
  void slotVersion.value
  const items = flatten(slots.default?.() ?? [])
  const childSize = items[0]?.props?.size
  const size: "sm" | "md" | "lg" = sizeProp ?? (childSize === "sm" || childSize === "lg" ? childSize : "md")
  const shown = items.slice(0, Math.max(1, max))
  return { size, shown: [...shown].reverse(), rest: items.length - shown.length }
})
</script>

<template>
  <div
    data-slot="avatar-stack"
    :data-size="layout.size"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : true"
    :class="cn(avatarStackRootClassName, className)"
  >
    <span v-if="layout.rest > 0" data-slot="avatar-stack-item" :class="cn(avatarStackItemClassName, OVERLAP[layout.size])">
      <span data-slot="avatar-stack-more" :class="cn(avatarVariants({ size: layout.size, color: 'gray' }), 'tabular-nums')">+{{ layout.rest }}</span>
    </span>
    <span v-for="(child, index) in layout.shown" :key="child.key ?? index" data-slot="avatar-stack-item" :class="cn(avatarStackItemClassName, OVERLAP[layout.size])">
      <component :is="child" />
    </span>
  </div>
</template>
