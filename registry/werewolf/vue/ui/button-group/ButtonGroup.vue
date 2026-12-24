<script setup lang="ts">
import { Fragment, cloneVNode, isVNode, type FunctionalComponent, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { GROUP_SHADOW, SECONDARY_SEAM, buttonGroupVariants, type ButtonGroupProps } from "."

const { orientation = "horizontal", attached = true, size = "lg", variant = "secondary", fullWidth = false, class: className } = defineProps<ButtonGroupProps>()
defineSlots<{ default?: () => VNode[] }>()

// size and variant reach the direct Button children as defaults. A Button wrapped in another element (a Tooltip, a menu
// trigger) sets its own size and variant.
function withDefaults(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => {
    if (node.type === Fragment && Array.isArray(node.children)) return withDefaults(node.children as VNode[])
    if (!isVNode(node) || node.type !== Button) return [node]
    return [cloneVNode(node, { size: node.props?.size ?? size, variant: node.props?.variant ?? variant })]
  })
}
// The buttons come through the slot of Items, so they follow it when it changes.
const Items: FunctionalComponent = (_, { slots }) => withDefaults(slots.default?.() ?? [])
</script>

<template>
  <div
    role="group"
    data-slot="button-group"
    :data-orientation="orientation"
    :data-attached="attached || undefined"
    :data-size="size"
    :data-variant="variant"
    :class="cn(buttonGroupVariants({ orientation, attached, fullWidth }), attached && GROUP_SHADOW[variant], attached && variant === 'secondary' && SECONDARY_SEAM[orientation], className)"
  >
    <Items><slot /></Items>
  </div>
</template>
