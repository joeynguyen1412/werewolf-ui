<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { DialogClose } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { dialogFooterClassName } from "."

// Hide the corner close (:show-close-button="false" on DialogContent) only when the footer has a Cancel or Close.
const { showCloseButton = false, closeLabel = "Close", class: className } = defineProps<{ showCloseButton?: boolean; closeLabel?: string; class?: HTMLAttributes["class"] }>()
</script>

<template>
  <div data-slot="dialog-footer" :class="cn(dialogFooterClassName, className)">
    <slot />
    <DialogClose v-if="showCloseButton" as-child>
      <Button variant="secondary">{{ closeLabel }}</Button>
    </DialogClose>
  </div>
</template>
