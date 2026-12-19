<script setup lang="ts">
// Cancel first in the markup: left on desktop, bottom on mobile (flex-col-reverse), same as Dialog.
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogFooterClassName } from "@/registry/werewolf/vue/ui/dialog"

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <div data-slot="alert-dialog-footer" :class="cn(dialogFooterClassName, className)"><slot /></div>
</template>
