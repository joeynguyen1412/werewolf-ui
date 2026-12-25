<script setup lang="ts">
import { ref } from "vue"
import { NumberInput } from "@/registry/werewolf/vue/ui/number-input"

const props = ref<Record<string, unknown>>({ value: 0 })
const calls: unknown[] = []
const set = (next: Record<string, unknown>) => { props.value = { ...props.value, ...next } }
Object.assign(window, { calls, set })
</script>

<template>
  <NumberInput v-bind="props" @update:value="(value: number | null) => { calls.push(value); set({ value }) }" />
</template>
