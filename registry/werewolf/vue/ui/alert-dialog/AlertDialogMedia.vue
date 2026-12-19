<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { alertDialogMediaClassName } from "."

// Decorative: the title says what is at stake, so the icon is hidden from screen readers.
const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <div data-slot="alert-dialog-media" aria-hidden="true" :class="cn(alertDialogMediaClassName, className)"><slot /></div>
</template>
