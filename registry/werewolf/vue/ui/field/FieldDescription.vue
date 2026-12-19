<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { fieldDescriptionClassName, fieldKey, hasText, type FieldTextProps } from "."

const { class: className } = defineProps<FieldTextProps>()
const slots = defineSlots<{ default?: () => unknown }>()
const field = inject(fieldKey)
if (!field) throw new Error("FieldDescription must be inside a Field")
const show = computed(() => hasText(slots.default?.()))
let unregister: (() => void) | undefined
onMounted(() => {
  watch(
    show,
    (now) => {
      unregister?.()
      unregister = now ? field.value.register("description") : undefined
    },
    { immediate: true },
  )
})
onBeforeUnmount(() => unregister?.())
</script>

<template>
  <p v-if="show" data-slot="field-description" :id="field.descriptionId" :class="cn(fieldDescriptionClassName, className)"><slot /></p>
</template>
