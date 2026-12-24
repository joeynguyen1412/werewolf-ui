<script setup lang="ts">
import { computed, h, inject, ref, type FunctionalComponent, type VNode } from "vue"
import { AccordionHeader, AccordionItem, AccordionRoot, AccordionTrigger } from "reka-ui"
import { IconChevronDown } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Tooltip } from "@/registry/werewolf/vue/ui/tooltip"
import SidebarGroupContent from "./SidebarGroupContent.vue"
import SidebarGroupFlyout from "./SidebarGroupFlyout.vue"
import {
  sidebarCompactHiddenClassName,
  sidebarCompactItemClassName,
  sidebarCompactScreenReaderClassName,
  sidebarGroupTriggerClassName,
  sidebarItemClassName,
  sidebarKey,
  slotNodes,
  useDesktop,
  type SidebarGroupProps,
} from "."

// Items under one heading that opens and closes in place. On the rail of a panel sidebar it opens as a flyout beside
// the rail instead; on any other rail, pressing it opens the sidebar.
const { label, defaultOpen = false, disabled, class: className } = defineProps<SidebarGroupProps>()
// leading-icon: the icon before the label, and the whole trigger on the rail.
defineSlots<{ default?(): VNode[]; "leading-icon"?(): VNode[] }>()
const openModel = defineModel<boolean | undefined>("open", { default: undefined })
const localOpen = ref(defaultOpen)
const open = computed(() => openModel.value ?? localOpen.value)
const sidebar = inject(sidebarKey)!
const desktop = useDesktop()
const side = computed(() => (sidebar.value.side === "left" ? "right" : "left"))
const flyout = computed(() => sidebar.value.rail && sidebar.value.variant === "panel" && desktop.value)

function changeOpen(value: string | string[] | undefined) {
  const s = sidebar.value
  if (s.rail) {
    if (desktop.value) s.setCollapsed(false)
    else s.setMobileOpen(true)
  }
  const next = typeof value === "string" && value !== ""
  localOpen.value = next
  openModel.value = next
}

// Each item in the slot becomes a list item. They come through the slot of Items, so they follow it when it changes.
const Items: FunctionalComponent = (_, { slots }) => slotNodes(slots.default?.()).map((node) => h("li", null, [node]))
const triggerClass = computed(() =>
  cn(sidebarItemClassName, sidebarGroupTriggerClassName, sidebarCompactItemClassName, "max-md:in-data-compact:w-element-md", sidebar.value.rail && "w-element-md justify-center px-0"),
)
</script>

<template>
  <SidebarGroupFlyout v-if="flyout" :label="label" :disabled="disabled" :class="className">
    <template #leading-icon><slot name="leading-icon" /></template>
    <slot />
  </SidebarGroupFlyout>
  <AccordionRoot
    v-else
    type="single"
    collapsible
    data-slot="sidebar-group"
    :model-value="sidebar.rail ? '' : open ? 'items' : ''"
    :disabled="disabled"
    :class="className"
    @update:model-value="changeOpen"
  >
    <AccordionItem value="items">
      <AccordionHeader>
        <Tooltip v-if="sidebar.rail" :content="label" :side="side">
          <AccordionTrigger type="button" data-slot="sidebar-group-trigger" :aria-label="label" :class="triggerClass">
            <slot name="leading-icon" />
            <span class="sr-only">{{ label }}</span>
          </AccordionTrigger>
        </Tooltip>
        <AccordionTrigger v-else data-slot="sidebar-group-trigger" :aria-label="label" :class="triggerClass" style="padding-inline: var(--sidebar-item-pad)">
          <slot name="leading-icon" />
          <span :class="cn('min-w-0 flex-1 truncate', sidebarCompactScreenReaderClassName)">{{ label }}</span>
          <IconChevronDown
            :size="16"
            aria-hidden="true"
            :class="cn('motion-safe:transition-transform duration-medium ease-standard group-data-[state=open]:rotate-180', sidebarCompactHiddenClassName)"
          />
        </AccordionTrigger>
      </AccordionHeader>
      <SidebarGroupContent :hide="sidebar.rail || !open">
        <!-- Nested labels line up with the trigger label: ms-md + ps-lg equals the 20px icon plus gap-sm, and both rows
             use the same inline padding. The rail sits on that icon's center (the padding plus half of size-icon-lg,
             from the list's ms-md). The end padding keeps each focus ring inside the clipping content. -->
        <ul
          class="relative ms-md flex flex-col gap-xs py-xs ps-lg pe-sm before:absolute before:inset-y-0 before:border-s before:border-border before:left-(--sidebar-rail)"
          style="--sidebar-rail: calc(var(--sidebar-item-pad) + var(--size-icon-lg) / 2 - var(--spacing-md))"
        >
          <Items><slot /></Items>
        </ul>
      </SidebarGroupContent>
    </AccordionItem>
  </AccordionRoot>
</template>
