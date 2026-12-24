<script setup lang="ts">
import { computed, h, inject, mergeProps, onBeforeUpdate, shallowRef, useAttrs, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Badge } from "@/registry/werewolf/vue/ui/badge"
import { Tooltip } from "@/registry/werewolf/vue/ui/tooltip"
import {
  crossFadeIconsClassName,
  sidebarCompactItemClassName,
  sidebarCompactItemIconClassName,
  sidebarCompactScreenReaderClassName,
  sidebarItemActiveClassName,
  sidebarItemClassName,
  sidebarItemRailClassName,
  sidebarItemRailIconClassName,
  sidebarKey,
  slotNodes,
  type SidebarItemProps,
} from "."

// One destination. A link when href is set, a button otherwise, and asChild puts it on the element in the slot (a
// router link), whose own content becomes the label. On the icon rail only the icon shows, in a Tooltip that names it.
defineOptions({ inheritAttrs: false })
const { active: activeProp = undefined, value, asChild = false, href, count, disabled = false, class: className } = defineProps<SidebarItemProps>()
// leading-icon: the Tabler icon before the label. leading-icon-on: its filled variant for the active item (Tabler:
// IconHomeFilled), falling back to leading-icon.
const slots = defineSlots<{ default?(): VNode[]; "leading-icon"?(): VNode[]; "leading-icon-on"?(): VNode[] }>()
// Slots are not reactive: new slot content only re-renders this component. The version lets what reads the slot outside
// that render (a computed, a child) follow it.
const slotVersion = shallowRef(0)
onBeforeUpdate(() => {
  slotVersion.value++
})
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const attrs = useAttrs()
const sidebar = inject(sidebarKey)!
const active = computed(() => activeProp ?? (value !== undefined && value === sidebar.value.selectedValue))
const side = computed(() => (sidebar.value.side === "left" ? "right" : "left"))

function blockActivation(event: MouseEvent) {
  event.preventDefault()
  event.stopPropagation()
}

// Picking a destination in the small-screen Sheet closes it. A router link prevents the default to navigate on the
// client, so this does not check defaultPrevented.
function activate(event: MouseEvent) {
  emit("click", event)
  const s = sidebar.value
  if (value !== undefined) s.setSelectedValue(value)
  s.closeFlyout?.()
  if (s.mobileOpen) s.setMobileOpen(false)
}

const child = () => (asChild ? slotNodes(slots.default?.())[0] : undefined)
/** The item's label: the slot, or with asChild the content of the element in it. */
function label(): unknown {
  const node = child()
  if (!node) return slots.default?.()
  const children = node.children
  if (children && typeof children === "object" && !Array.isArray(children) && "default" in children) return (children.default as () => unknown)()
  return children
}

function icon() {
  const leading = slotNodes(slots["leading-icon"]?.())
  const on = slotNodes(slots["leading-icon-on"]?.())
  if (leading.length && on.length)
    return h("span", { "data-slot": "sidebar-item-icons", "aria-hidden": "true", class: crossFadeIconsClassName }, [
      h("span", { class: cn("inline-flex", active.value && "opacity-0") }, leading),
      h("span", { class: cn("inline-flex", !active.value && "opacity-0") }, on),
    ])
  const chosen = active.value && on.length ? on : leading
  return chosen.length ? chosen : null
}

function content(mark: ReturnType<typeof icon>) {
  const countText = count !== undefined ? ` (${count})` : ""
  if (sidebar.value.rail && mark) return [mark, h("span", { class: "sr-only" }, [label() as never, countText])]
  return [
    mark,
    h("span", { "data-slot": "sidebar-item-label", class: cn("truncate", mark && sidebarCompactScreenReaderClassName) }, label() as never),
    count !== undefined ? h(Badge, { "data-slot": "sidebar-item-count", class: cn("ms-auto", mark && sidebarCompactScreenReaderClassName) }, () => String(count)) : null,
  ]
}

function Item() {
  void slotVersion.value
  const rail = sidebar.value.rail
  const mark = icon()
  const own = {
    "data-slot": "sidebar-item",
    "data-active": active.value || undefined,
    "data-value": value,
    "aria-current": active.value ? "page" : undefined,
    class: cn(
      sidebarItemClassName,
      !rail && "w-full text-start",
      active.value && sidebarItemActiveClassName,
      rail && sidebarItemRailClassName,
      rail && mark && sidebarItemRailIconClassName,
      sidebarCompactItemClassName,
      mark && sidebarCompactItemIconClassName,
      disabled && "pointer-events-none text-text-disabled [&_svg]:text-icon-disabled",
      className,
    ),
    style: { paddingInline: rail ? undefined : "var(--sidebar-item-pad)" },
    "aria-disabled": disabled || undefined,
    onClick: disabled ? blockActivation : activate,
    onClickCapture: disabled ? blockActivation : undefined,
  }
  const node = child()
  if (node) {
    // Router adapters may require href even while disabled; capture blocks their activation.
    const blocked = disabled ? { href: typeof node.type === "string" ? undefined : node.props?.href, "aria-disabled": true, tabindex: -1 } : {}
    const props = mergeProps(own, attrs, node.props ?? {}, blocked)
    return typeof node.type === "string" ? h(node.type, props, content(mark)) : h(node.type as never, props, { default: () => content(mark) })
  }
  const tag = href !== undefined ? "a" : "button"
  return h(
    tag,
    mergeProps(own, attrs, {
      href: disabled ? undefined : href,
      // A button item never submits a form by accident.
      type: href === undefined ? "button" : undefined,
      disabled: href === undefined ? disabled || undefined : undefined,
      tabindex: disabled ? -1 : attrs.tabindex,
    }),
    content(mark),
  )
}

const tooltipLabel = () => {
  void slotVersion.value
  return [label() as never, count !== undefined ? ` (${count})` : ""]
}
</script>

<template>
  <Item v-if="!sidebar.rail" />
  <Tooltip v-else :side="side">
    <!-- A disabled item takes no pointer events and leaves the tab order, so a wrapper hosts the Tooltip trigger:
         hovering it still shows the name on the rail. -->
    <span v-if="disabled" data-slot="sidebar-item-tooltip-host" class="flex w-fit"><Item /></span>
    <Item v-else />
    <template #content><component :is="tooltipLabel" /></template>
  </Tooltip>
</template>
