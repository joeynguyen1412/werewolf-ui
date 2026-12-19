<script setup lang="ts">
import { Primitive } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { navbarBrandClassName, type NavbarBrandProps } from "."

const { asChild = false, class: className } = defineProps<NavbarBrandProps>()
</script>

<template>
  <Primitive as="a" :as-child="asChild" data-slot="navbar-brand" :class="cn(navbarBrandClassName, className)"><slot /></Primitive>
</template>
