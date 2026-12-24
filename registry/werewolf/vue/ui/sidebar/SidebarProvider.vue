<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from "vue"

import { DESKTOP_QUERY, sidebarKey, type SidebarProviderProps } from "."

// Holds the state both the desktop sidebar and the mobile Sheet read. The toggle logic lives here so any part can
// change it, not only the trigger.
const { defaultValue, defaultCollapsed = false, collapsible = "icon", side = "left" } = defineProps<SidebarProviderProps>()
defineSlots<{ default?(): unknown }>()
// Only SidebarTrigger toggles collapse, so update:collapsed fires once per trigger press.
const collapsedModel = defineModel<boolean | undefined>("collapsed", { default: undefined })
const valueModel = defineModel<string | undefined>("value", { default: undefined })
const ownCollapsed = ref(defaultCollapsed)
const ownValue = ref(defaultValue)
// Once the app holds the value, the own copy lets go of it, so setting it back to undefined clears the control.
watch(
  valueModel,
  (next) => {
    if (next !== undefined) ownValue.value = undefined
  },
  { flush: "sync" },
)
const mobileOpen = ref(false)
const mobileTrigger = { value: null as HTMLElement | null }

const collapsed = computed(() => collapsedModel.value ?? ownCollapsed.value)
const selectedValue = computed(() => valueModel.value ?? ownValue.value)

let desktop: MediaQueryList | null = null
const closeOnDesktop = () => {
  if (desktop?.matches) mobileOpen.value = false
}
onMounted(() => {
  if (!window.matchMedia) return
  desktop = window.matchMedia(DESKTOP_QUERY)
  desktop.addEventListener("change", closeOnDesktop)
})
onBeforeUnmount(() => desktop?.removeEventListener("change", closeOnDesktop))

provide(
  sidebarKey,
  computed(() => ({
    collapsed: collapsed.value,
    collapsible,
    side,
    setCollapsed: (next: boolean) => {
      ownCollapsed.value = next
      collapsedModel.value = next
    },
    rail: collapsible === "icon" && collapsed.value,
    mobileOpen: mobileOpen.value,
    setMobileOpen: (open: boolean) => (mobileOpen.value = open),
    mobileTrigger,
    mobileSurface: false,
    selectedValue: selectedValue.value,
    setSelectedValue: (next: string) => {
      if (next === selectedValue.value) return
      ownValue.value = next
      valueModel.value = next
    },
    variant: "default" as const,
  })),
)
</script>

<template>
  <slot />
</template>
