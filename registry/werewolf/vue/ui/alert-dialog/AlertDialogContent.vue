<script setup lang="ts">
import { ref } from "vue"
import { AlertDialogContent, AlertDialogOverlay, AlertDialogPortal } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { elementOf, layerControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { dialogOverlayClassName } from "@/registry/werewolf/vue/ui/dialog"
import { alertDialogContentClassName, alertDialogSizeClassNames, type AlertDialogContentProps } from "."

// The primitive gives role="alertdialog", the focus trap, Escape to cancel, no close on a scrim click, and focus on
// Cancel when it opens. No corner close: Cancel or Escape are the way out.
defineOptions({ inheritAttrs: false })
const { size = "md", class: className } = defineProps<AlertDialogContentProps>()
const content = ref()
useAgentControl(() => layerControl(() => elementOf(content.value), { kind: "alertdialog" }))
</script>

<template>
  <AlertDialogPortal>
    <AlertDialogOverlay data-slot="alert-dialog-overlay" :class="dialogOverlayClassName" />
    <AlertDialogContent ref="content" data-slot="alert-dialog-content" v-bind="$attrs" :data-size="size" :class="cn(alertDialogContentClassName, alertDialogSizeClassNames[size], className)">
      <slot />
    </AlertDialogContent>
  </AlertDialogPortal>
</template>
