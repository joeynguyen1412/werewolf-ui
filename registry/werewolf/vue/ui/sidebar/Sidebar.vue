<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, watch, type VNode } from "vue"
import { IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/registry/werewolf/vue/ui/sheet"
import { TooltipGroup } from "@/registry/werewolf/vue/ui/tooltip"
import SidebarBrand from "./SidebarBrand.vue"
import SidebarScope from "./SidebarScope.vue"
import {
  containsComponent,
  sidebarClassName,
  sidebarCompactOpenChildrenClassName,
  sidebarCompactRailClassName,
  sidebarInsetClassName,
  sidebarKey,
  sidebarOpenChildrenClassName,
  sidebarRailClassName,
  useDesktop,
  type SidebarProps,
} from "."

// The sidebar itself: the desktop column, hidden below md, plus a Sheet that opens on the same edge on small screens.
// Both render the same slot. Attributes go on the column.
defineOptions({ inheritAttrs: false })
const { variant = "default", inset = false, sheetTitle, class: className } = defineProps<SidebarProps>()
const slots = defineSlots<{ default?(): VNode[] }>()
// Slots are not reactive: new slot content only re-renders this component. The version lets what reads the slot outside
// that render (a computed, a child) follow it.
const slotVersion = shallowRef(0)
onBeforeUpdate(() => {
  slotVersion.value++
})
const sidebar = inject(sidebarKey)!
const desktop = useDesktop()
const mountedBrands = ref(0)
function registerBrand() {
  mountedBrands.value += 1
  return () => {
    mountedBrands.value -= 1
  }
}
const panel = computed(() => variant === "panel")
const brand = computed(() => {
  void slotVersion.value
  return mountedBrands.value > 0 || containsComponent(slots.default?.(), SidebarBrand)
})
const brandedOffcanvas = computed(() => brand.value && sidebar.value.collapsible === "offcanvas" && sidebar.value.collapsed)
const compact = computed(() => panel.value || brand.value)
const visibleRail = computed(() => sidebar.value.rail || brandedOffcanvas.value || (compact.value && !desktop.value))
const hidden = computed(() => sidebar.value.collapsible === "offcanvas" && sidebar.value.collapsed && !brand.value)
const aside = ref<HTMLElement | null>(null)

// When the column collapses to the rail, its contents keep the open layout until the width has finished moving, so
// the moving edge covers the labels instead of the items jumping to the rail layout on the first frame. Opening, the
// open layout comes back at once and the edge reveals it. Without a running width transition (reduced motion, a
// hidden column) the rail layout comes at once; a timer covers a transition that never reports its end.
// The brand is found in the slot while rendering, so the rail the column shows is copied out after each render.
const railTarget = ref<boolean | null>(null)
const syncRail = () => (railTarget.value = visibleRail.value)
onMounted(syncRail)
onUpdated(syncRail)
const layoutRail = ref<boolean | null>(null)
let stopWaiting: (() => void) | undefined
watch(
  railTarget,
  (rail, previous) => {
    stopWaiting?.()
    if (previous === null || !rail) {
      layoutRail.value = rail
      return
    }
    if (layoutRail.value) return
    const node = aside.value
    const style = node ? getComputedStyle(node) : null
    const index = style ? style.transitionProperty.split(",").map((name) => name.trim()).indexOf("width") : -1
    const durations = style ? style.transitionDuration.split(",") : []
    // The duration list repeats when it is shorter than the property list.
    const duration = index >= 0 && durations.length ? parseFloat(durations[index % durations.length]) : 0
    if (!node || !(duration > 0)) {
      layoutRail.value = true
      return
    }
    const finish = () => {
      stopWaiting?.()
      layoutRail.value = true
    }
    const done = (event: TransitionEvent) => {
      if (event.target === node && event.propertyName === "width") finish()
    }
    const timer = window.setTimeout(finish, duration * 1000 + 100)
    node.addEventListener("transitionend", done)
    node.addEventListener("transitioncancel", done)
    stopWaiting = () => {
      window.clearTimeout(timer)
      node.removeEventListener("transitionend", done)
      node.removeEventListener("transitioncancel", done)
      stopWaiting = undefined
    }
  },
  { flush: "post" },
)
onBeforeUnmount(() => stopWaiting?.())

const mobileOpen = computed({
  get: () => sidebar.value.mobileOpen,
  set: (open: boolean | undefined) => sidebar.value.setMobileOpen(Boolean(open)),
})
// Focus goes back to the trigger that opened the Sheet.
function onCloseAutoFocus(event: Event) {
  event.preventDefault()
  sidebar.value.mobileTrigger.value?.focus()
}
// The inline padding of an item, set on the column and the Sheet.
const sidebarItemPad = { style: { "--sidebar-item-pad": "max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))" } }
</script>

<template>
  <aside
    ref="aside"
    v-bind="$attrs"
    data-slot="sidebar"
    :data-collapsible="sidebar.collapsible"
    :data-variant="variant"
    :data-inset="inset || undefined"
    :data-collapsed="sidebar.collapsed || undefined"
    :data-compact="compact || undefined"
    :class="
      cn(
        sidebarClassName,
        sidebar.side === 'left' ? 'border-e' : 'border-s',
        inset && sidebarInsetClassName,
        compact && 'flex',
        compact && sidebarCompactRailClassName,
        visibleRail && sidebarRailClassName,
        !(layoutRail ?? visibleRail) && (compact ? sidebarCompactOpenChildrenClassName : sidebarOpenChildrenClassName),
        brandedOffcanvas && '[&_[data-slot=sidebar-content]]:hidden [&_[data-slot=sidebar-footer]]:hidden',
        hidden && 'w-0 border-transparent',
        className,
      )
    "
    :style="sidebarItemPad.style"
    :inert="hidden || undefined"
    :aria-hidden="hidden || undefined"
  >
    <!-- On the rail, once one item's name has shown, the next one shows at once. -->
    <SidebarScope :values="{ rail: layoutRail ?? visibleRail, variant, registerBrand }">
      <TooltipGroup><slot /></TooltipGroup>
    </SidebarScope>
  </aside>
  <!-- Below md the sidebar is a Sheet from the same edge, with the same content. The title names the dialog. Without a
       SidebarBrand, whose trigger closes the Sheet, the close button gets a row of its own above the content, with
       sheetTitle beside it, so the first item never sits under it. -->
  <Sheet v-model:open="mobileOpen">
    <SheetContent
      :side="sidebar.side"
      size="sm"
      :show-close-button="false"
      class="w-panel-popover gap-0 p-0"
      :style="sidebarItemPad.style"
      @close-auto-focus="onCloseAutoFocus"
    >
      <SheetTitle class="sr-only">{{ sheetTitle ?? "Sidebar" }}</SheetTitle>
      <div v-if="!brand" data-slot="sidebar-sheet-header" class="flex shrink-0 items-center gap-sm px-md pt-md">
        <span v-if="sheetTitle" aria-hidden="true" data-slot="sidebar-sheet-title" class="min-w-0 flex-1 truncate px-sm font-sans text-sm font-medium text-text-primary">
          {{ sheetTitle }}
        </span>
        <SheetClose as-child>
          <Button variant="ghost" icon-only aria-label="Close sidebar" class="ms-auto">
            <IconX :size="16" aria-hidden="true" />
          </Button>
        </SheetClose>
      </div>
      <SidebarScope :values="{ rail: false, mobileSurface: true, variant, registerBrand }">
        <slot />
      </SidebarScope>
    </SheetContent>
  </Sheet>
</template>
