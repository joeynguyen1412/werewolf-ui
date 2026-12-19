<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { AlertDialogDescription } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogDescriptionClassName } from "@/registry/werewolf/vue/ui/dialog"

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <AlertDialogDescription data-slot="alert-dialog-description" :class="cn(dialogDescriptionClassName, className)"><slot /></AlertDialogDescription>
</template>
