<script setup lang="ts">
import { Comment, Fragment, Text, computed, h, provide, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  conversationListKey,
  conversationListListClassName,
  conversationListRootClassName,
  defaultConversationListUnread,
  type ConversationListProps,
} from "."

const { label, labels, class: className } = defineProps<ConversationListProps>()
const slots = defineSlots<{ default?: () => VNode[] }>()
provide(
  conversationListKey,
  computed(() => ({ unread: labels?.unread ?? defaultConversationListUnread, typing: labels?.typing ?? "Typing" })),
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
// Each row sits in its own list item.
const Items = () => flatten(slots.default?.() ?? []).map((node, index) => h("li", { key: node.key ?? index, class: "flex" }, [node]))
</script>

<template>
  <nav data-slot="conversation-list" :aria-label="label" :class="cn(conversationListRootClassName, className)">
    <ul data-slot="conversation-list-list" :class="conversationListListClassName"><Items /></ul>
  </nav>
</template>
