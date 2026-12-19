<script setup lang="ts">
import { inject, onBeforeUnmount } from "vue"
import { DialogDescription } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogDescriptionClassName } from "@/registry/werewolf/vue/ui/dialog"
import { sheetDescriptionKey, type SheetPartProps } from "."

const { class: className } = defineProps<SheetPartProps>()
const unregister = inject(sheetDescriptionKey, undefined)?.()
onBeforeUnmount(() => unregister?.())
</script>

<template>
  <DialogDescription data-slot="sheet-description" :class="cn(dialogDescriptionClassName, className)"><slot /></DialogDescription>
</template>
