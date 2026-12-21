<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, type HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogBodyClassName } from "."

// Scrolls on its own between the header and the footer. The edge fade shows only while the content overflows.
const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
const body = ref<HTMLDivElement>()
const overflowing = ref(false)
let observer: ResizeObserver | undefined
let mutations: MutationObserver | undefined
onMounted(() => {
  const el = body.value
  if (!el || typeof ResizeObserver === "undefined") return
  const update = () => (overflowing.value = el.scrollHeight > el.clientHeight + 1)
  observer = new ResizeObserver(update)
  const watchChildren = () => {
    observer?.disconnect()
    observer?.observe(el)
    for (const child of el.children) observer?.observe(child)
    update()
  }
  watchChildren()
  if (typeof MutationObserver !== "undefined") {
    mutations = new MutationObserver(watchChildren)
    mutations.observe(el, { childList: true })
  }
})
onBeforeUnmount(() => {
  mutations?.disconnect()
  observer?.disconnect()
})
</script>

<template>
  <div ref="body" data-slot="dialog-body" :data-overflow="overflowing ? '' : undefined" :class="cn(dialogBodyClassName, className)"><slot /></div>
</template>
