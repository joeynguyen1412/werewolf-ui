<script setup lang="ts">
import { DialogTitle } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogTitleClassName } from "@/registry/werewolf/vue/ui/dialog"
import type { SheetPartProps } from "."

const { class: className } = defineProps<SheetPartProps>()
</script>

<template>
  <DialogTitle data-slot="sheet-title" :class="cn(dialogTitleClassName, className)"><slot /></DialogTitle>
</template>
