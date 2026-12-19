<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { navbarContentWidth, navbarKey, navbarRootClassName, navbarRowIsNarrow, navbarStickyClassName, type NavbarProps } from "."

const { label, menuLabel = "Menu", sticky = false, class: className } = defineProps<NavbarProps>()

// A bar narrower than the row needs folds its links into the sheet, measured from its own width.
const nav = ref<HTMLElement>()
const rowCollapsed = ref(false)
provide(navbarKey, { inMenu: false, close: () => {}, menuLabel: () => menuLabel, rowCollapsed })

let observer: ResizeObserver | undefined
onMounted(() => {
  const element = nav.value
  if (!element) return
  const apply = (width: number) => (rowCollapsed.value = navbarRowIsNarrow(width))
  apply(navbarContentWidth(element))
  if (typeof ResizeObserver === "undefined") return
  observer = new ResizeObserver((entries) => {
    const width = entries[0]?.contentRect.width
    if (width !== undefined) apply(width)
  })
  observer.observe(element)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <nav ref="nav" :aria-label="label" data-slot="navbar" :data-sticky="sticky || undefined" :class="cn(navbarRootClassName, sticky && navbarStickyClassName, className)">
    <slot />
  </nav>
</template>
