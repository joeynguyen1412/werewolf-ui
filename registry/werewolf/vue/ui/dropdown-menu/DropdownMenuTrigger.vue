<script setup lang="ts">
import { inject } from "vue"
import { DropdownMenuTrigger, injectDropdownMenuRootContext } from "reka-ui"

import { agentMenuOwnerKey, menuControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import type { DropdownMenuTriggerProps } from "."

// Opens on press, so the menu is already there when the button is released, on Enter or Space, and on ArrowDown.
const { asChild, disabled } = defineProps<DropdownMenuTriggerProps>()
const root = injectDropdownMenuRootContext()
const owner = inject(agentMenuOwnerKey, null)
useAgentControl(() =>
  menuControl({
    open: root.open.value,
    surface: () => (root.open.value ? document.getElementById(root.contentId) : null),
    trigger: () => root.triggerElement.value ?? null,
    owner,
  }),
)
</script>

<template>
  <DropdownMenuTrigger data-slot="dropdown-menu-trigger" :as-child="asChild" :disabled="disabled" :data-disabled="disabled ? '' : undefined">
    <slot />
  </DropdownMenuTrigger>
</template>
