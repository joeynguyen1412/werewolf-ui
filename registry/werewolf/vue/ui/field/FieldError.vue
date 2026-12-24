<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onBeforeUpdate, onMounted, shallowRef, watch } from "vue"
import { IconAlertCircle } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Reveal } from "@/registry/werewolf/vue/lib/reveal"
import { fieldErrorClassName, fieldErrorIconClassName, fieldErrorRevealClassName, fieldKey, hasText, type FieldTextProps } from "."

const { class: className } = defineProps<FieldTextProps>()
const slots = defineSlots<{ default?: () => unknown }>()
// Slots are not reactive: new slot content only re-renders this component. The version lets what reads the slot outside
// that render (a computed, a child) follow it.
const slotVersion = shallowRef(0)
onBeforeUpdate(() => {
  slotVersion.value++
})
const field = inject(fieldKey)
if (!field) throw new Error("FieldError must be inside a Field")
const show = computed(() => {
  void slotVersion.value
  return hasText(slots.default?.())
})
const arrives = field.value.opened()
let unregister: (() => void) | undefined
onMounted(() => {
  watch(
    show,
    (now) => {
      unregister?.()
      unregister = now ? field.value.register("error") : undefined
    },
    { immediate: true },
  )
})
onBeforeUnmount(() => unregister?.())
</script>

<template>
  <!-- Renders only with text. With text it sets aria-invalid on the control and joins its description. -->
  <Reveal :open="show" :arrives="arrives" :class="fieldErrorRevealClassName">
    <p data-slot="field-error" :id="field.errorId" :class="cn(fieldErrorClassName, className)">
      <span data-slot="field-error-icon" aria-hidden="true" :class="fieldErrorIconClassName"><IconAlertCircle :size="12" /></span>
      <span><slot /></span>
    </p>
  </Reveal>
</template>
