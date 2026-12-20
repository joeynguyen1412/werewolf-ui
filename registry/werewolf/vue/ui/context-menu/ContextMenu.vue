<script setup lang="ts">
import { onMounted, provide, ref } from "vue"

import { agentMenuOwnerKey, labelledName } from "@/registry/werewolf/vue/lib/agent-control"
import { DropdownMenu, DropdownMenuTrigger } from "@/registry/werewolf/vue/ui/dropdown-menu"
import { contextMenuKey, type ContextMenuProps } from "."

const { modal = true, longPressDelay = 500 } = defineProps<ContextMenuProps>()
const emit = defineEmits<{ "update:open": [open: boolean] }>()

const open = ref(false)
const position = ref({ x: 0, y: 0 })
const trigger = ref<HTMLElement>()

function setOpen(next: boolean) {
  open.value = next
  emit("update:open", next)
}

provide(contextMenuKey, {
  open,
  openAt: (x, y) => {
    position.value = { x, y }
    setOpen(true)
  },
  longPressDelay: () => longPressDelay,
  trigger,
})

// For an agent the menu stands for ContextMenuTrigger, named by its aria-label, and opens by a right click on it, so
// the trigger's own handlers decide as they do for a person.
provide(agentMenuOwnerKey, {
  kind: "contextmenu",
  name: () => (trigger.value ? labelledName(trigger.value) : "") || "context menu",
  trigger: () => trigger.value ?? null,
  open: () => {
    const element = trigger.value
    if (!element) return
    const rect = element.getBoundingClientRect()
    element.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }),
    )
  },
})

// The point the menu opens from lives in document.body, not beside the trigger, so the trigger can be any element,
// a table row included: a span next to a <tr> is invalid inside <tbody>. It mounts in the browser only, so the server
// and the first client render agree, and nothing can open the menu before then anyway.
const client = ref(false)
onMounted(() => (client.value = true))
</script>

<template>
  <DropdownMenu :open="open" :modal="modal" @update:open="setOpen">
    <Teleport v-if="client" to="body">
      <DropdownMenuTrigger as-child as="span" data-slot="context-menu-anchor" tabindex="-1" aria-hidden="true">
        <span
          aria-hidden="true"
          :style="{ position: 'fixed', left: `${position.x}px`, top: `${position.y}px`, width: '1px', height: '1px', opacity: 0, pointerEvents: 'none' }"
        />
      </DropdownMenuTrigger>
    </Teleport>
    <slot />
  </DropdownMenu>
</template>
