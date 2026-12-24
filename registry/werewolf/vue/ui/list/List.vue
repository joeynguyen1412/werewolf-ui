<script setup lang="ts">
import { Comment, Fragment, Text, computed, h, provide, type FunctionalComponent, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Separator } from "@/registry/werewolf/vue/ui/separator"
import { listCardRowClassName, listGroupedEdgeClassName, listKey, listRootClassName, listVariantClassNames, type ListProps } from "."

const { label, variant = "grouped", selectionMode = false, class: className } = defineProps<ListProps>()
defineSlots<{ default?: () => VNode[] }>()
provide(
  listKey,
  computed(() => ({ selectionMode })),
)

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment
      ? flatten(node.children as VNode[])
      : node.type === Comment || (node.type === Text && !String(node.children).trim())
        ? []
        : [node],
  )
}
// The rows come through this component's own slot, so they follow the slot when it changes.
// Each row sits in its own list item; in a grouped list a Separator draws the line above every row but the first.
const Rows: FunctionalComponent = (_, { slots }) =>
  flatten(slots.default?.() ?? []).map((row, index) =>
    h(
      "li",
      {
        key: row.key ?? index,
        "data-slot": "list-row",
        class: cn("flex min-w-0 flex-col", variant === "cards" ? listCardRowClassName : listGroupedEdgeClassName),
      },
      [variant === "grouped" && index > 0 ? h(Separator) : null, row],
    ),
  )
</script>

<template>
  <ul data-slot="list" :data-variant="variant" :aria-label="label" :class="cn(listRootClassName, listVariantClassNames[variant], className)">
    <Rows><slot /></Rows>
  </ul>
</template>
