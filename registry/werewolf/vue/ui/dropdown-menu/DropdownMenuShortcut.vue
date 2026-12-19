<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { Kbd } from "@/registry/werewolf/vue/ui/kbd"
import type { DropdownMenuClassProps } from "."

const { class: className } = defineProps<DropdownMenuClassProps>()
</script>

<template>
  <span data-slot="dropdown-menu-shortcut" :class="cn('ms-auto ps-lg', className)"><Kbd size="sm"><slot /></Kbd></span>
</template>
