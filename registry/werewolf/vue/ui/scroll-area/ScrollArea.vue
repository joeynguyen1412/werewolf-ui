<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  hasFocusableChild,
  scrollAreaOrientationClassName,
  scrollAreaRootClassName,
  scrollAreaTypeClassName,
  scrollAreaViewportClassName,
  type ScrollAreaProps,
} from "."

defineOptions({ inheritAttrs: false })
const { orientation = "vertical", type = "auto", label, ariaLabel, tabindex, class: className } = defineProps<ScrollAreaProps>()
const viewport = ref<HTMLDivElement | null>(null)
const hasFocusableChildren = ref(false)
let observer: MutationObserver | undefined
const update = () => {
  hasFocusableChildren.value = hasFocusableChild(viewport.value)
}

onMounted(() => {
  if (!viewport.value) return
  update()
  observer = new MutationObserver(update)
  observer.observe(viewport.value, { attributes: true, childList: true, subtree: true })
  window.addEventListener("resize", update)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  window.removeEventListener("resize", update)
})
</script>

<template>
  <div data-slot="scroll-area" :class="cn(scrollAreaRootClassName, className)">
    <div
      v-bind="$attrs"
      ref="viewport"
      data-slot="scroll-area-viewport"
      :data-orientation="orientation"
      :data-type="type"
      role="region"
      :aria-label="label ?? ariaLabel"
      :tabindex="tabindex ?? (hasFocusableChildren ? undefined : 0)"
      :class="cn(scrollAreaViewportClassName, scrollAreaOrientationClassName[orientation], scrollAreaTypeClassName[type])"
    >
      <slot />
    </div>
  </div>
</template>
