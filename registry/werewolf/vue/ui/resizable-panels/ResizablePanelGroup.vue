<script setup lang="ts">
import { Comment, Fragment, Text, cloneVNode, computed, onBeforeUpdate, provide, ref, shallowRef, useId, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import ResizableHandle from "./ResizableHandle.vue"
import ResizablePanel from "./ResizablePanel.vue"
import {
  RESIZABLE_DEFAULT_MAX,
  RESIZABLE_DEFAULT_MIN,
  initialSizes,
  resizableGroupClassName,
  resizableGroupKey,
  resizePair,
  type ResizablePanelConfig,
  type ResizablePanelGroupProps,
} from "."

const { orientation = "horizontal", keyboardStep = 5, class: className } = defineProps<ResizablePanelGroupProps>()
const emit = defineEmits<{ layout: [sizes: number[]] }>()
const slots = defineSlots<{ default?: () => VNode[] }>()
// Slots are not reactive: new slot content only re-renders this component. The version lets what reads the slot outside
// that render (a computed, a child) follow it.
const slotVersion = shallowRef(0)
onBeforeUpdate(() => {
  slotVersion.value++
})
const baseId = useId()
const root = ref<HTMLElement | null>(null)

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment
      ? flatten(node.children as VNode[])
      : node.type === Comment || (node.type === Text && !String(node.children).trim())
        ? []
        : [node],
  )
}
// A prop read from a panel's vnode, written in camel or kebab case in a template. The hyphen is a char code so the class
// scanner, which reads quoted strings, does not take it for a class.
const read = (node: VNode, camel: string) =>
  (node.props?.[camel] ?? node.props?.[camel.replace(/[A-Z]/g, (letter) => String.fromCharCode(45) + letter.toLowerCase())]) as number | undefined
const panelNodes = () => {
  void slotVersion.value
  return flatten(slots.default?.() ?? []).filter((node) => node.type === ResizablePanel)
}

const panels = computed<ResizablePanelConfig[]>(() =>
  panelNodes().map((panel, index) => ({
    id: (panel.props?.id as string | undefined) ?? `${baseId}_panel${index}`,
    minSize: read(panel, "minSize") ?? RESIZABLE_DEFAULT_MIN,
    maxSize: read(panel, "maxSize") ?? RESIZABLE_DEFAULT_MAX,
  })),
)
const editedSizes = ref<number[] | null>(null)
const currentSizes = computed(() => {
  const nodes = panelNodes()
  if (editedSizes.value && editedSizes.value.length === nodes.length) return editedSizes.value
  return initialSizes(nodes.map((panel) => read(panel, "defaultSize")))
})

provide(
  resizableGroupKey,
  computed(() => ({
    orientation,
    sizes: currentSizes.value,
    panels: panels.value,
    keyboardStep,
    group: () => root.value,
    resize: (index: number, target: number) => {
      editedSizes.value = resizePair(currentSizes.value, index, target, panels.value)
    },
    commit: () => emit("layout", [...currentSizes.value]),
  })),
)

// Each panel and handle learns its place from its position among the group's children.
const Children = () => {
  void slotVersion.value
  let panelIndex = -1
  return flatten(slots.default?.() ?? []).map((node) => {
    if (node.type === ResizablePanel) panelIndex += 1
    return node.type === ResizablePanel || node.type === ResizableHandle ? cloneVNode(node, { index: Math.max(panelIndex, 0) }) : node
  })
}
</script>

<template>
  <div ref="root" data-slot="resizable-panel-group" :data-orientation="orientation" :class="cn(resizableGroupClassName, className)"><Children /></div>
</template>
