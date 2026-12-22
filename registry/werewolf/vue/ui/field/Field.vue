<script setup lang="ts">
import { Fragment, computed, onMounted, provide, reactive, ref, useId, type VNode } from "vue"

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

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => (node.type === Fragment ? flatten((node.children as VNode[]) ?? []) : [node]))
}
// Parts that are direct children (including inside conditional fragments) are read lazily during render before mount, so
// server markup already links them without invoking the slot during setup. Once mounted, shown parts register themselves.
function directHas(type: unknown) {
  return flatten(slots.default?.() ?? []).some(
    (node) => node.type === type && hasText((node.children as { default?: () => unknown } | null)?.default?.()),
  )
}
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
const shows = (part: FieldPart) =>
  mounted.value ? counts[part] > 0 : directHas(part === "description" ? FieldDescription : FieldError)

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
  opened: () => mounted.value,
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
