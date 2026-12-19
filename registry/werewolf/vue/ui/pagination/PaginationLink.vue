<script setup lang="ts">
import { cn } from "@/registry/werewolf/lib/utils"
import { paginationLinkVariants, type PaginationLinkProps } from "."

const { isActive = false, disabled = false, href, ariaLabel, class: className } = defineProps<PaginationLinkProps>()
</script>

<template>
  <!-- A disabled link has no href, so it can't be followed, and says so with aria-disabled. -->
  <a
    v-if="href !== undefined"
    data-slot="pagination-link"
    :aria-current="isActive ? 'page' : undefined"
    :aria-label="ariaLabel"
    :class="cn(paginationLinkVariants(isActive), className)"
    :href="disabled ? undefined : href"
    :aria-disabled="disabled || undefined"
    ><slot
  /></a>
  <button
    v-else
    type="button"
    data-slot="pagination-link"
    :aria-current="isActive ? 'page' : undefined"
    :aria-label="ariaLabel"
    :class="cn(paginationLinkVariants(isActive), className)"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>
