<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { kbdVariants, type KbdProps } from "."

const { size = "md", class: className } = defineProps<KbdProps>()
</script>

<template>
  <kbd data-slot="kbd" :data-size="size" :class="cn(kbdVariants({ size }), className)"><slot /></kbd>
</template>
