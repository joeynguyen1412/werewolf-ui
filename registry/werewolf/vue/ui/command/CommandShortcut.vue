<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Kbd } from "@/registry/werewolf/vue/ui/kbd"
import { commandShortcutClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <Kbd data-slot="command-shortcut" size="sm" :class="cn(commandShortcutClassName, className)"><slot /></Kbd>
</template>
