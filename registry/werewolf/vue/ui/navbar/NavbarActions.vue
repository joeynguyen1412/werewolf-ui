<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { navbarActionsClassName, type NavbarClassProps } from "."

const { class: className } = defineProps<NavbarClassProps>()
</script>

<template>
  <div data-slot="navbar-actions" :class="cn(navbarActionsClassName, className)"><slot /></div>
</template>
