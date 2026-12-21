<script setup lang="ts">
import { computed, inject } from "vue"
import { IconLayoutSidebar } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { Tooltip } from "@/registry/werewolf/vue/ui/tooltip"
import { isDesktopWidth, sidebarKey, useDesktop, type SidebarTriggerProps } from "."

// Toggles the sidebar: collapse on md and up, the Sheet below it. One button, so the caller's id and other attributes
// land on one element. On a fixed sidebar (collapsible none) it only shows below md.
defineOptions({ inheritAttrs: false })
const { label = "Toggle sidebar", class: className } = defineProps<SidebarTriggerProps>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const sidebar = inject(sidebarKey)!
const desktop = useDesktop()
const expanded = computed(() => {
  const s = sidebar.value
  return s.mobileSurface ? s.mobileOpen : desktop.value ? !s.collapsed : s.mobileOpen
})

function press(event: MouseEvent) {
  emit("click", event)
  if (event.defaultPrevented) return
  const s = sidebar.value
  if (s.mobileSurface) s.setMobileOpen(false)
  else if (isDesktopWidth()) s.setCollapsed(!s.collapsed)
  else {
    s.mobileTrigger.value = event.currentTarget as HTMLElement
    s.setMobileOpen(true)
  }
}
</script>

<template>
  <Tooltip :content="label">
    <Button
      v-bind="$attrs"
      variant="ghost"
      icon-only
      :aria-label="label"
      :aria-expanded="expanded"
      :class="cn(sidebar.collapsible === 'none' && 'md:hidden', className)"
      @click="press"
    >
      <IconLayoutSidebar :size="16" />
    </Button>
  </Tooltip>
</template>
