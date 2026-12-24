<script setup lang="ts">
import { Comment, Fragment, Text, computed, inject, nextTick, onMounted, ref, useId, watch, type FunctionalComponent, type VNode } from "vue"
import { IconChevronDown } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/vue/ui/popover"
import NavbarLink from "./NavbarLink.vue"
import NavbarProvide from "./NavbarProvide.vue"
import {
  anotherSubmenuHasFocus,
  firstNavbarLink,
  isSubmenuTrigger,
  menuCoordinatorKey,
  navbarChevronClassName,
  navbarKey,
  navbarLinkClassName,
  navbarMenuLinkClassName,
  navbarMenuListClassName,
  navbarSubmenuCollapseClassName,
  type NavbarContext,
  type NavbarMenuProps,
} from "."

const { label, defaultOpen = false } = defineProps<NavbarMenuProps>()
const slots = defineSlots<{ default?: () => VNode[] }>()
const id = useId()
const panelId = `${id}panel`
const navbar = inject(navbarKey)!
const coordinator = inject(menuCoordinatorKey, null)
const inMenu = navbar.inMenu

const localOpen = ref(defaultOpen)
const open = computed(() => (coordinator ? coordinator.openId.value === id : localOpen.value))
const trigger = ref<HTMLButtonElement>()
const collapse = ref<HTMLDivElement>()
let focusOnOpen = false

onMounted(() => {
  if (!coordinator || !defaultOpen) return
  // A bar that starts narrow keeps its row submenus closed.
  if (!inMenu && navbar.rowCollapsed.value) return
  coordinator.claim(id)
})

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment
      ? flatten(node.children as VNode[])
      : node.type === Comment || (node.type === Text && !String(node.children).trim())
        ? []
        : [node],
  )
}
// The links go in the panel; anything else (an icon) goes in the trigger, before the label. Both take the content
// through their own slot, so they follow it when it changes.
const Links: FunctionalComponent = (_, { slots: own }) => flatten(own.default?.() ?? []).filter((node) => node.type === NavbarLink)
const Extras: FunctionalComponent = (_, { slots: own }) => flatten(own.default?.() ?? []).filter((node) => node.type !== NavbarLink)
const current = () => flatten(slots.default?.() ?? []).some((node) => node.type === NavbarLink && (node.props?.active === "" || !!node.props?.active))

function focusLink() {
  firstNavbarLink(document.getElementById(panelId))?.focus()
}

function setOpen(next: boolean, fromUser = false) {
  if (next) {
    if (fromUser) {
      if (open.value) {
        focusLink()
        return
      }
      focusOnOpen = true
    }
    if (coordinator) coordinator.claim(id)
    else localOpen.value = true
    return
  }
  focusOnOpen = false
  if (coordinator) coordinator.release(id)
  else localOpen.value = false
}

// The panel mounts when the submenu opens; a submenu the user opened puts focus on its first link.
function onPanel(element: unknown) {
  if (!(element instanceof HTMLElement) || !focusOnOpen) return
  // A panel in a portal can mount before it is on the page; it takes focus once it is.
  const attempt = (tries: number) => {
    if (!focusOnOpen) return
    const link = firstNavbarLink(element)
    if (link && element.isConnected) {
      focusOnOpen = false
      link.focus()
      return
    }
    if (tries < 10) requestAnimationFrame(() => attempt(tries + 1))
  }
  attempt(0)
}

const linkContext: NavbarContext = {
  inMenu: true,
  menuLabel: navbar.menuLabel,
  rowCollapsed: navbar.rowCollapsed,
  close: () => {
    if (coordinator) coordinator.release(id)
    else localOpen.value = false
    navbar.close()
  },
}

function onTriggerKeyDown(event: KeyboardEvent) {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault()
    setOpen(true, true)
    return
  }
  if (event.key === "Escape" && inMenu && open.value) {
    event.preventDefault()
    event.stopPropagation()
    setOpen(false)
  }
}

function onPanelKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || !inMenu) return
  event.preventDefault()
  event.stopPropagation()
  setOpen(false)
  trigger.value?.focus()
}

// In the sheet a closing submenu stays on screen for its exit, but its links leave the tab order and the
// accessibility tree at once.
const mounted = ref(inMenu && open.value)
watch(
  () => inMenu && open.value,
  async (next) => {
    if (next) {
      mounted.value = true
      return
    }
    await nextTick()
    const node = collapse.value
    const animation = node ? getComputedStyle(node).animationName : ""
    if (!node || !animation || animation === "none") {
      mounted.value = false
      return
    }
    const done = (event: AnimationEvent) => {
      if (event.target !== node) return
      node.removeEventListener("animationend", done)
      node.removeEventListener("animationcancel", done)
      if (!open.value) mounted.value = false
    }
    node.addEventListener("animationend", done)
    node.addEventListener("animationcancel", done)
  },
)

function onFocusOutside(event: Event) {
  if (isSubmenuTrigger(event.target)) event.preventDefault()
}
function onCloseAutoFocus(event: Event) {
  if (anotherSubmenuHasFocus(trigger.value ?? null, panelId)) event.preventDefault()
}
</script>

<template>
  <li v-if="inMenu" class="flex flex-col">
    <button
      ref="trigger"
      type="button"
      data-slot="navbar-submenu-trigger"
      :aria-expanded="open"
      :aria-controls="panelId"
      :data-current="current() || undefined"
      :class="cn(navbarLinkClassName, navbarMenuLinkClassName)"
      @keydown="onTriggerKeyDown"
      @click="setOpen(!open, !open)"
    >
      <Extras><slot /></Extras>{{ label }}<IconChevronDown :size="16" aria-hidden="true" :class="cn(navbarChevronClassName, open && 'rotate-180', 'ms-auto')" />
    </button>
    <div
      v-if="mounted"
      ref="collapse"
      data-slot="navbar-submenu-collapse"
      :data-state="open ? 'open' : 'closed'"
      :inert="!open || undefined"
      :class="navbarSubmenuCollapseClassName"
    >
      <ul :id="panelId" :ref="onPanel" data-slot="navbar-submenu" :class="cn(navbarMenuListClassName, 'ps-lg')" @keydown="onPanelKeyDown">
        <NavbarProvide :navbar="linkContext"><Links><slot /></Links></NavbarProvide>
      </ul>
    </div>
  </li>
  <li v-else class="flex shrink-0">
    <Popover :open="open" @update:open="(next: boolean | undefined) => setOpen(!!next, !!next)">
      <PopoverTrigger as-child>
        <button
          ref="trigger"
          type="button"
          data-slot="navbar-submenu-trigger"
          :aria-expanded="open"
          :aria-controls="panelId"
          :data-current="current() || undefined"
          :class="navbarLinkClassName"
          @keydown="onTriggerKeyDown"
        >
          <Extras><slot /></Extras>{{ label }}<IconChevronDown :size="16" aria-hidden="true" :class="cn(navbarChevronClassName, open && 'rotate-180')" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        :aria-label="label"
        class="w-auto min-w-48 p-xs"
        @open-auto-focus="(event: Event) => event.preventDefault()"
        @focus-outside="onFocusOutside"
        @close-auto-focus="onCloseAutoFocus"
      >
        <ul :id="panelId" :ref="onPanel" data-slot="navbar-submenu" :class="navbarMenuListClassName" @keydown="onPanelKeyDown">
          <NavbarProvide :navbar="linkContext"><Links><slot /></Links></NavbarProvide>
        </ul>
      </PopoverContent>
    </Popover>
  </li>
</template>
