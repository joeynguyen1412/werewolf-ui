<script setup lang="ts">
import { computed, useId } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { FLAGS } from "@/registry/werewolf/lib/flag-data"
import { BRAND_LOGOS } from "@/registry/werewolf/lib/logo-data"
import { logoCva, scopeIds, type LogoProps } from "."

const { size = "md", label, name = "werewolf", country, colored = true, class: className } = defineProps<LogoProps>()
const scope = useId().replace(/[^a-zA-Z0-9_-]/g, "")

const flag = computed(() => (country !== undefined ? FLAGS[country] : undefined))
const brand = computed(() => (country === undefined ? BRAND_LOGOS[name] : undefined))
const full = computed(() => {
  const b = brand.value
  return b && !("svg" in b) && colored && "color" in b && b.color ? b.color : undefined
})
const brandColored = computed(() => {
  const b = brand.value
  return !!b && colored && !!(b.hex || ("color" in b && b.color))
})
const a11y = computed(() => ({ role: label ? "img" : undefined, "aria-label": label || undefined, "aria-hidden": label ? undefined : ("true" as const) }))
</script>

<template>
  <span
    v-if="country !== undefined && flag"
    data-slot="logo"
    data-kind="flag"
    :data-country="country"
    :data-size="size"
    v-bind="a11y"
    :class="cn(logoCva({ kind: 'flag', size }), className)"
  >
    <svg viewBox="0 0 640 480" class="size-full" aria-hidden="true" focusable="false" v-html="scopeIds(flag, scope)" />
  </span>
  <span
    v-else-if="brand"
    data-slot="logo"
    data-kind="brand"
    :data-name="name"
    :data-size="size"
    :data-colored="brandColored ? '' : undefined"
    v-bind="a11y"
    :class="cn(logoCva({ kind: 'brand', size }), className)"
  >
    <svg v-if="'svg' in brand" :viewBox="brand.viewBox" class="size-full" aria-hidden="true" focusable="false" v-html="brand.svg" />
    <svg v-else-if="full" :viewBox="full.viewBox" class="size-full" aria-hidden="true" focusable="false" v-html="scopeIds(full.svg, scope)" />
    <svg
      v-else
      viewBox="0 0 24 24"
      fill="currentColor"
      class="size-full"
      :style="colored && brand.hex ? { color: brand.hex } : undefined"
      aria-hidden="true"
      focusable="false"
    >
      <path :d="brand.path" />
    </svg>
  </span>
</template>
