<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onBeforeUpdate, onMounted, shallowRef, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { fieldDescriptionClassName, fieldKey, hasText, type FieldTextProps } from "."

const { class: className } = defineProps<FieldTextProps>()
const slots = defineSlots<{ default?: () => unknown }>()
// Slots are not reactive: new slot content only re-renders this component. The version lets what reads the slot outside
// that render (a computed, a child) follow it.
const slotVersion = shallowRef(0)
onBeforeUpdate(() => {
  slotVersion.value++
})
const field = inject(fieldKey)
if (!field) throw new Error("FieldDescription must be inside a Field")
const show = computed(() => {
  void slotVersion.value
  return hasText(slots.default?.())
})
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
