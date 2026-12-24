<script setup lang="ts">
import { computed, h, inject, onBeforeUnmount, ref, useId, type FunctionalComponent, type HTMLAttributes, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/vue/ui/popover"
import SidebarScope from "./SidebarScope.vue"
import {
  SUBMENU_CLOSE_DELAY,
  sidebarGroupTriggerClassName,
  sidebarItemClassName,
  sidebarItemRailClassName,
  sidebarItemRailIconClassName,
  sidebarKey,
  slotNodes,
} from "."

// The group on the rail of a panel sidebar: its items open in a flyout beside the rail, on hover or on a press, which
// also moves focus to the first item.
const { label, disabled, class: className } = defineProps<{ label: string; disabled?: boolean; class?: HTMLAttributes["class"] }>()
defineSlots<{ default?(): VNode[]; "leading-icon"?(): VNode[] }>()
const sidebar = inject(sidebarKey)!
const open = ref(false)
// The flyout renders in a portal: found by its id.
const contentId = useId()
const content = () => document.getElementById(contentId)
let closeTimer: ReturnType<typeof setTimeout> | undefined
// Focus moves into the flyout only when the keyboard or a press opened it, not a passing pointer.
let focusOnOpen = false

function focusFirstDestination() {
  const controls = content()?.querySelectorAll<HTMLElement>("button,a[href]") ?? []
  ;[...controls].find((control) => !control.hasAttribute("disabled") && control.getAttribute("aria-disabled") !== "true")?.focus()
}
const cancelClose = () => clearTimeout(closeTimer)
onBeforeUnmount(cancelClose)
function closeLater() {
  cancelClose()
  closeTimer = setTimeout(() => {
    if (content()?.contains(document.activeElement)) return
    open.value = false
  }, SUBMENU_CLOSE_DELAY)
}
function hoverOpen(event: PointerEvent) {
  cancelClose()
  if (disabled || event.pointerType === "touch") return
  if (!open.value) focusOnOpen = false
  open.value = true
}
const enableFocus = () => (focusOnOpen = true)
function activate(event: MouseEvent) {
  event.preventDefault()
  enableFocus()
  open.value = true
  requestAnimationFrame(focusFirstDestination)
}
function onOpenAutoFocus(event: Event) {
  event.preventDefault()
  if (focusOnOpen) focusFirstDestination()
}
function onCloseAutoFocus(event: Event) {
  if (!focusOnOpen) event.preventDefault()
}

const side = computed(() => (sidebar.value.side === "left" ? "right" : "left"))
// Each item in the slot becomes a list item. They come through the slot of Items, so they follow it when it changes.
const Items: FunctionalComponent = (_, { slots }) => slotNodes(slots.default?.()).map((node) => h("li", null, [node]))
// The inline padding of an item, as on the column.
const sidebarItemPad = { style: { "--sidebar-item-pad": "max(var(--spacing-sm),min(var(--size-element-md)/2,var(--radius-element)))" } }
</script>

<template>
  <div data-slot="sidebar-group" :class="className">
    <Popover v-model:open="open">
      <PopoverTrigger as-child>
        <button
          type="button"
          data-slot="sidebar-group-trigger"
          :aria-label="label"
          :disabled="disabled"
          :class="cn(sidebarItemClassName, sidebarGroupTriggerClassName, sidebarItemRailClassName, sidebarItemRailIconClassName)"
          @pointerenter="hoverOpen"
          @pointerleave="closeLater"
          @pointerdown="enableFocus"
          @click="activate"
          @keydown="enableFocus"
        >
          <slot name="leading-icon" />
          <span class="sr-only">{{ label }}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        :id="contentId"
        data-slot="sidebar-submenu"
        :aria-label="label"
        :side="side"
        align="start"
        class="w-56 p-sm"
        :style="sidebarItemPad.style"
        @pointerenter="cancelClose"
        @pointerleave="closeLater"
        @pointerdown="enableFocus"
        @keydown="enableFocus"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
      >
        <p class="px-sm py-xs font-sans text-xs font-medium text-text-secondary" style="padding-inline: var(--sidebar-item-pad)">{{ label }}</p>
        <SidebarScope :values="{ rail: false, closeFlyout: () => (open = false) }">
          <ul class="flex flex-col gap-sm"><Items><slot /></Items></ul>
        </SidebarScope>
      </PopoverContent>
    </Popover>
  </div>
</template>
