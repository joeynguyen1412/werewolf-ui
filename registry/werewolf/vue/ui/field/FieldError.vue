<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, watch } from "vue"
import { IconAlertCircle } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { fieldErrorClassName, fieldErrorIconClassName, fieldKey, hasText, type FieldTextProps } from "."

const { class: className } = defineProps<FieldTextProps>()
const slots = defineSlots<{ default?: () => unknown }>()
const field = inject(fieldKey)
if (!field) throw new Error("FieldError must be inside a Field")
const show = computed(() => hasText(slots.default?.()))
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
  <p v-if="show" data-slot="field-error" :id="field.errorId" :class="cn(fieldErrorClassName, className)">
    <span data-slot="field-error-icon" aria-hidden="true" :class="fieldErrorIconClassName"><IconAlertCircle :size="12" /></span>
    <span><slot /></span>
  </p>
</template>
