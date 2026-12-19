<script setup lang="ts">
import { inject, provide, ref, watch } from "vue"
import { IconMenu2 } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/vue/ui/sheet"
import NavbarIndicatorList from "./NavbarIndicatorList.vue"
import NavbarProvide from "./NavbarProvide.vue"
import {
  menuCoordinator,
  menuCoordinatorKey,
  navbarKey,
  navbarListClassName,
  navbarMenuListClassName,
  submenuHandlesEscape,
  type NavbarClassProps,
} from "."

// Attributes go to the row's list, as React spreads them there.
defineOptions({ inheritAttrs: false })
const { class: className } = defineProps<NavbarClassProps>()
const navbar = inject(navbarKey)!
const open = ref(false)

// One submenu open at a time, in the row and in the sheet each.
const rowOpen = ref<string | null>(null)
const sheetOpen = ref<string | null>(null)
provide(menuCoordinatorKey, menuCoordinator(rowOpen))
const sheetCoordinator = menuCoordinator(sheetOpen)
const sheetNavbar = { inMenu: true, close: () => (open.value = false), menuLabel: navbar.menuLabel, rowCollapsed: navbar.rowCollapsed }

watch(navbar.rowCollapsed, (collapsed) => {
  if (collapsed) rowOpen.value = null
})

function setOpen(next: boolean | undefined) {
  open.value = !!next
  if (!next) sheetOpen.value = null
}

function onEscapeKeyDown(event: KeyboardEvent) {
  if (submenuHandlesEscape(event.target)) event.preventDefault()
}
</script>

<template>
  <!-- Submenus open in a Popover outside the row, so the row's fill marks the trigger whose page is current. -->
  <NavbarIndicatorList v-bind="$attrs" data-slot="navbar-list" selected="[data-current]" :class="cn(navbarListClassName, '@max-sm:hidden', className)">
    <slot />
  </NavbarIndicatorList>
  <div data-slot="navbar-menu" class="order-last flex @sm:hidden">
    <Sheet :open="open" @update:open="setOpen">
      <SheetTrigger as-child>
        <Button variant="ghost" icon-only :aria-label="navbar.menuLabel()"><IconMenu2 :size="16" /></Button>
      </SheetTrigger>
      <SheetContent side="right" size="sm" @escape-key-down="onEscapeKeyDown">
        <SheetHeader>
          <SheetTitle>{{ navbar.menuLabel() }}</SheetTitle>
        </SheetHeader>
        <NavbarProvide :navbar="sheetNavbar" :coordinator="sheetCoordinator">
          <!-- A submenu opens in place here, so the fill goes to the current link itself once it is shown. -->
          <NavbarIndicatorList data-slot="navbar-menu-list" selected='[data-slot="navbar-link"][data-current]' :class="navbarMenuListClassName">
            <slot />
          </NavbarIndicatorList>
        </NavbarProvide>
      </SheetContent>
    </Sheet>
  </div>
</template>
