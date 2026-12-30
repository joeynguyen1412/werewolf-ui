<script setup lang="ts">
import { computed, onBeforeUnmount, provide, ref, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { enableMaterialRefraction, refractMaterial } from "@/registry/werewolf/lib/material"
import { indicatorStyle, useIndicatorBox, type IndicatorBox } from "@/registry/werewolf/vue/lib/indicator"
import {
  bottomNavClassName,
  bottomNavIndicatorClassName,
  bottomNavKey,
  bottomNavListClassName,
  bottomNavMaterialClassNames,
  type BottomNavProps,
} from "."

const { label = "Main", value, showLabels = true, countLabel, dotLabel, material = "chrome", class: className } = defineProps<BottomNavProps>()
provide(
  bottomNavKey,
  computed(() => ({
    value,
    showLabels,
    countLabel: countLabel ?? ((itemLabel: string, count: number) => `${itemLabel}, ${count} new`),
    dotLabel: dotLabel ?? ((itemLabel: string) => `${itemLabel}, new`),
  })),
)

const list = ref<HTMLUListElement>()
// Measured from the current link, so the pill follows it in either direction and through any width.
const indicator = useIndicatorBox(list, {
  selected: '[data-slot="bottom-nav-item"][aria-current="page"]',
  items: '[data-slot="bottom-nav-item"]',
})

function pillBox(box: IndicatorBox, container: HTMLElement | undefined): IndicatorBox {
  if (!container || container.clientWidth <= 0) return box
  const style = getComputedStyle(container)
  const inset = parseFloat(style.paddingTop) || 0
  const overhang = Math.max(0, (parseFloat(style.paddingLeft) || 0) - inset)
  if (overhang <= 0) return box
  const minX = inset
  const maxRight = container.clientWidth - inset
  const left = Math.max(minX, box.x - overhang)
  const right = Math.min(maxRight, box.x + box.width + overhang)
  if (right <= left) return box
  return { ...box, x: left, width: right - left }
}

let release: (() => void) | undefined
watch(
  [list, () => material],
  ([element, kind]) => {
    release?.()
    release = undefined
    if (!element || kind !== "chrome") return
    enableMaterialRefraction()
    release = refractMaterial(element)
  },
  { flush: "post" },
)
onBeforeUnmount(() => release?.())
</script>

<template>
  <nav data-slot="bottom-nav" :aria-label="label" :class="cn(bottomNavClassName, className)">
    <ul
      ref="list"
      data-slot="bottom-nav-list"
      :data-material="material"
      :data-indicator="indicator.box ? '' : undefined"
      :class="cn(bottomNavListClassName, bottomNavMaterialClassNames[material])"
    >
      <li v-if="indicator.box" data-slot="bottom-nav-indicator" aria-hidden="true" :class="bottomNavIndicatorClassName" :style="indicatorStyle(pillBox(indicator.box, list), indicator.slide, 'x')" />
      <slot />
    </ul>
  </nav>
</template>
