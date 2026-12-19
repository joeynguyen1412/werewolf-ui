<script setup lang="ts">
import { AlertDialogContent, AlertDialogOverlay, AlertDialogPortal } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogOverlayClassName } from "@/registry/werewolf/vue/ui/dialog"
import { alertDialogContentClassName, alertDialogSizeClassNames, type AlertDialogContentProps } from "."

// The primitive gives role="alertdialog", the focus trap, Escape to cancel, no close on a scrim click, and focus on
// Cancel when it opens. No corner close: Cancel or Escape are the way out.
const { size = "md", class: className } = defineProps<AlertDialogContentProps>()
</script>

<template>
  <AlertDialogPortal>
    <AlertDialogOverlay data-slot="alert-dialog-overlay" :class="dialogOverlayClassName" />
    <AlertDialogContent data-slot="alert-dialog-content" :data-size="size" :class="cn(alertDialogContentClassName, alertDialogSizeClassNames[size], className)">
      <slot />
    </AlertDialogContent>
  </AlertDialogPortal>
</template>
