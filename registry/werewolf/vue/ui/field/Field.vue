<script setup lang="ts">
import { computed, onMounted, provide, reactive, ref, useId, type VNode } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { FieldDescription, FieldError, fieldKey, fieldVariants, hasText, type FieldPart, type FieldProps } from "."

const { orientation = "vertical", id: idProp, name, required = false, disabled = false, invalid = false, class: className } = defineProps<FieldProps>()
const slots = defineSlots<{ default?: () => VNode[] }>()
const generatedId = useId()
const descriptionId = useId()
const errorId = useId()
const counts = reactive<Record<FieldPart, number>>({ description: 0, error: 0 })
function register(part: FieldPart) {
  counts[part] += 1
  return () => {
    counts[part] -= 1
  }
}

// Parts that are direct children are known before anything mounts, so server markup already links them. Once mounted,
// the parts that show register themselves.
const direct = (slots.default?.() ?? []).filter((node) => node.type === FieldDescription || node.type === FieldError)
const directHas = (type: unknown) => direct.some((node) => node.type === type && hasText((node.children as { default?: () => unknown } | null)?.default?.()))
const initial = { description: directHas(FieldDescription), error: directHas(FieldError) }
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
const shows = (part: FieldPart) => (mounted.value ? counts[part] > 0 : initial[part])

const field = computed(() => ({
  id: idProp ?? generatedId,
  name,
  required,
  disabled,
  invalid: invalid || shows("error"),
  descriptionId,
  errorId,
  describedBy: [shows("description") && descriptionId, shows("error") && errorId].filter(Boolean).join(" ") || undefined,
  register,
}))
provide(fieldKey, field)
</script>

<template>
  <div
    data-slot="field"
    :data-orientation="orientation"
    :data-disabled="disabled ? '' : undefined"
    :data-invalid="field.invalid ? '' : undefined"
    :class="cn(fieldVariants({ orientation }), className)"
  >
    <slot />
  </div>
</template>
