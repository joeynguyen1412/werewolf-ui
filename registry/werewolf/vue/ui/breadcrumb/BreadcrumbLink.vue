<script setup lang="ts">
import { Primitive } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { breadcrumbLinkClassName, type BreadcrumbLinkProps } from "."

const { asChild = false, class: className } = defineProps<BreadcrumbLinkProps>()
</script>

<template>
  <Primitive :as="asChild ? undefined : 'a'" :as-child="asChild" data-slot="breadcrumb-link" :class="cn(breadcrumbLinkClassName, className)"><slot /></Primitive>
</template>
