<script setup lang="ts">
import { inject } from "vue"
import { Primitive } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { navbarKey, navbarLinkClassName, navbarMenuLinkClassName, type NavbarLinkProps } from "."

// Attributes (an href, a handler) go to the link, not to the list item around it.
defineOptions({ inheritAttrs: false })
const { active = false, asChild = false, class: className } = defineProps<NavbarLinkProps>()
const navbar = inject(navbarKey)!

// Following a link closes the sheet, so the next page is not covered.
function onClick() {
  if (navbar.inMenu) navbar.close()
}
</script>

<template>
  <li class="flex shrink-0">
    <Primitive
      v-bind="$attrs"
      as="a"
      :as-child="asChild"
      data-slot="navbar-link"
      :data-current="active || undefined"
      :aria-current="active ? 'page' : undefined"
      :class="cn(navbarLinkClassName, navbar.inMenu && navbarMenuLinkClassName, className)"
      @click="onClick"
    >
      <slot />
    </Primitive>
  </li>
</template>
