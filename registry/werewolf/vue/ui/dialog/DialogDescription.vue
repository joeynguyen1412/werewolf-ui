<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { DialogDescription } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogDescriptionClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <DialogDescription data-slot="dialog-description" :class="cn(dialogDescriptionClassName, className)"><slot /></DialogDescription>
</template>
