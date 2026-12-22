<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"

import { useInitial } from "@/registry/werewolf/vue/lib/presence"
import { treeGroupClassName } from "."

// The wrapper has no role, so the rows stay owned by the tree with their own aria-level. A closing branch is inert
// from its first frame: its rows leave the tab order and the accessibility tree while they shrink away. It stays
// mounted until its exit animation ends, so data-[state=closed]:animate-exit-collapse can play.
const props = defineProps<{ open: boolean }>()
const element = ref<HTMLDivElement>()
const mounted = ref(props.open)
const initial = useInitial(() => props.open)
const settled = ref(props.open)
let cancelExit: (() => void) | undefined

function checkSettled() {
  const node = element.value
  if (!node || !props.open) return
  const duration = Number.parseFloat(getComputedStyle(node).transitionDuration) || 0
  if (duration <= 0) settled.value = true
}

onMounted(checkSettled)
onBeforeUnmount(() => cancelExit?.())

watch(
  () => props.open,
  async (open) => {
    cancelExit?.()
    cancelExit = undefined
    if (open) {
      const wasMounted = mounted.value
      mounted.value = true
      if (wasMounted) settled.value = true
      else {
        await nextTick()
        checkSettled()
      }
      return
    }
    settled.value = false
    await nextTick()
    if (props.open) return
    const node = element.value
    const animation = node ? getComputedStyle(node).animationName : ""
    if (!node || !animation || animation === "none") {
      mounted.value = false
      return
    }
    const done = (event: AnimationEvent) => {
      if (event.target !== node) return
      cleanup()
      if (!props.open) mounted.value = false
    }
    const cleanup = () => {
      node.removeEventListener("animationend", done)
      node.removeEventListener("animationcancel", done)
      if (cancelExit === cleanup) cancelExit = undefined
    }
    cancelExit = cleanup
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
    :data-initial="initial || undefined"
    :data-settled="(open && settled) || undefined"
    :inert="!open || undefined"
    :class="treeGroupClassName"
    @transitionend="onTransitionEnd"
  >
    <slot />
  </div>
</template>
