<script setup lang="ts">
import { Comment, Fragment, Text, computed, h, provide, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Separator } from "@/registry/werewolf/vue/ui/separator"
import { listCardRowClassName, listGroupedEdgeClassName, listKey, listRootClassName, listVariantClassNames, type ListProps } from "."

const { label, variant = "grouped", selectionMode = false, class: className } = defineProps<ListProps>()
const slots = defineSlots<{ default?: () => VNode[] }>()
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
// Each row sits in its own list item; in a grouped list a Separator draws the line above every row but the first.
const Rows = () =>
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
    <Rows />
  </ul>
</template>
