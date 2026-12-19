<script setup lang="ts">
import { nextTick, ref, watch } from "vue"

import { treeGroupClassName } from "."

// The wrapper has no role, so the rows stay owned by the tree with their own aria-level. A closing branch is inert
// from its first frame: its rows leave the tab order and the accessibility tree while they shrink away. It stays
// mounted until its exit animation ends, so data-[state=closed]:animate-exit-collapse can play.
const props = defineProps<{ open: boolean }>()
const element = ref<HTMLDivElement>()
const mounted = ref(props.open)
const settled = ref(false)

watch(
  () => props.open,
  async (open) => {
    if (open) {
      mounted.value = true
      return
    }
    settled.value = false
    await nextTick()
    const node = element.value
    const animation = node ? getComputedStyle(node).animationName : ""
    if (!node || !animation || animation === "none") {
      mounted.value = false
      return
    }
    const done = (event: AnimationEvent) => {
      if (event.target !== node) return
      node.removeEventListener("animationend", done)
      node.removeEventListener("animationcancel", done)
      if (!props.open) mounted.value = false
    }
    node.addEventListener("animationend", done)
    node.addEventListener("animationcancel", done)
  },
)

function onTransitionEnd(event: TransitionEvent) {
  if (event.target === event.currentTarget && props.open) settled.value = true
}
</script>

<template>
  <div
    v-if="mounted"
    ref="element"
    data-slot="tree-group"
    :data-state="open ? 'open' : 'closed'"
    :data-settled="(open && settled) || undefined"
    :inert="!open || undefined"
    :class="treeGroupClassName"
    @transitionend="onTransitionEnd"
  >
    <slot />
  </div>
</template>
