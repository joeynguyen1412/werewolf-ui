<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { toolbarGroupClassName, type ToolbarPartProps } from "."

// A named cluster inside a toolbar, such as the text styles. Its controls stay in the toolbar's single Tab stop.
const { class: className } = defineProps<ToolbarPartProps>()
</script>

<template>
  <div role="group" data-slot="toolbar-group" :class="cn(toolbarGroupClassName, className)"><slot /></div>
</template>
