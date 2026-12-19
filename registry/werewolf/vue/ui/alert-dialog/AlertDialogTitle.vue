<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { AlertDialogTitle } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogTitleClassName } from "@/registry/werewolf/vue/ui/dialog"

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <AlertDialogTitle data-slot="alert-dialog-title" :class="cn(dialogTitleClassName, className)"><slot /></AlertDialogTitle>
</template>
