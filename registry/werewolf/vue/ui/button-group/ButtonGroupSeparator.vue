<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { buttonGroupSeparatorClassName, type ButtonGroupSeparatorProps } from "."

// Decorative: the Buttons around it carry their own names, so screen readers skip the line.
const { class: className } = defineProps<ButtonGroupSeparatorProps>()
</script>

<template>
  <div data-slot="button-group-separator" role="none" aria-hidden="true" :class="cn(buttonGroupSeparatorClassName, className)" />
</template>
