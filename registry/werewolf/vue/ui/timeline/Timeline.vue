<script setup lang="ts">
import { Comment, Fragment, cloneVNode, computed, onBeforeUnmount, provide, ref, watch, type FunctionalComponent, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { DEFAULT_STATUS_LABELS, TimelineItem, timelineKey, timelineRootClassNames, timelineScrollClassName, type TimelineProps } from "."

defineOptions({ inheritAttrs: false })
const { orientation = "vertical", size = "md", statusLabels, scrollLabel = "Timeline", class: className } = defineProps<TimelineProps>()
defineSlots<{ default?: () => VNode[] }>()
provide(
  timelineKey,
  computed(() => ({ orientation, size, labels: { ...DEFAULT_STATUS_LABELS, ...statusLabels } })),
)

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => (node.type === Fragment ? flatten(node.children as VNode[]) : node.type === Comment ? [] : [node]))
}
// The last item draws no line and keeps no space after it. The items come through the slot of Items, so they follow it
// when it changes.
const Items: FunctionalComponent = (_, { slots }) => {
  const nodes = flatten(slots.default?.() ?? [])
  return nodes.map((node, index) => (node.type === TimelineItem ? cloneVNode(node, { last: index === nodes.length - 1 }) : node))
}

// True while the scroll region is wider inside than out, so it can scroll sideways.
const scroll = ref<HTMLElement | null>(null)
const overflows = ref(false)
let observer: ResizeObserver | undefined
watch(
  [scroll, () => orientation],
  ([node]) => {
    observer?.disconnect()
    observer = undefined
    if (!node || orientation !== "horizontal") return
    const measure = () => {
      overflows.value = node.scrollWidth > node.clientWidth
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    observer = new ResizeObserver(measure)
    observer.observe(node)
    if (node.firstElementChild) observer.observe(node.firstElementChild)
  },
  { flush: "post" },
)
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <!-- Keyboard users only need a tab stop when there is something to scroll. -->
  <div
    v-if="orientation === 'horizontal'"
    ref="scroll"
    data-slot="timeline-scroll"
    role="region"
    :aria-label="scrollLabel"
    :tabindex="overflows ? 0 : undefined"
    :class="timelineScrollClassName"
  >
    <ol v-bind="$attrs" data-slot="timeline" :data-orientation="orientation" :data-size="size" :class="cn(timelineRootClassNames[orientation], className)"><Items><slot /></Items></ol>
  </div>
  <ol v-else v-bind="$attrs" data-slot="timeline" :data-orientation="orientation" :data-size="size" :class="cn(timelineRootClassNames[orientation], className)"><Items><slot /></Items></ol>
</template>
