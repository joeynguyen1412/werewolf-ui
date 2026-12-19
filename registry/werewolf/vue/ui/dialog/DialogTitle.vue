<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { DialogTitle } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogTitleClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <DialogTitle data-slot="dialog-title" :class="cn(dialogTitleClassName, className)"><slot /></DialogTitle>
</template>
