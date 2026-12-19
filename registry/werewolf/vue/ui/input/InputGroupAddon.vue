<script setup lang="ts">
import type { HTMLAttributes } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { inputGroupAddonClassName } from "."

const { class: className } = defineProps<{ class?: HTMLAttributes["class"] }>()
</script>

<template>
  <span data-slot="input-group-addon" :class="cn(inputGroupAddonClassName, className)"><slot /></span>
</template>
