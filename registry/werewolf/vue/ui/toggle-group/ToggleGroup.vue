<script setup lang="ts">
import { computed, getCurrentInstance, provide, ref } from "vue"
import { ToggleGroupRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { toggleGroupControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { useInsideCompositeFocus } from "@/registry/werewolf/vue/lib/composite-focus"
import { useInheritedDirection } from "@/registry/werewolf/vue/lib/direction"
import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/vue/lib/indicator"
import { toggleGroupIndicatorClassName, toggleGroupKey, type ToggleGroupProps } from "."

const { type, value: valueProp, defaultValue, variant = "default", size = "md", orientation = "horizontal", loop = true, disabled, dir, class: className } = defineProps<ToggleGroupProps>()
const emit = defineEmits<{ "update:value": [value: string & string[]] }>()
const instance = getCurrentInstance()
const isControlled = () => {
  const raw = instance?.vnode.props
  return raw != null && "value" in raw
}
const inner = ref<string | string[] | undefined>(defaultValue)
const current = computed(() => (isControlled() ? valueProp : inner.value))
function onUpdate(next: unknown) {
  const normalized = next === null ? undefined : (next as string | string[] | undefined)
  if (!isControlled()) inner.value = normalized
  emit("update:value", normalized as string & string[])
}
// Inside a Toolbar the toolbar moves focus, so the row keeps one Tab stop instead of one per group.
const insideComposite = useInsideCompositeFocus()
provide(
  toggleGroupKey,
  computed(() => ({
    variant,
    size,
    single: type === "single",
    isOn: (item: string) => (Array.isArray(current.value) ? current.value.includes(item) : current.value === item),
  })),
)

const root = ref<HTMLElement>()
const { own, direction } = useInheritedDirection(root, () => dir)
useAgentControl(() => toggleGroupControl(() => root.value ?? null, { type }))
const indicator = useIndicatorBox(root, {
  selected: '[data-slot="toggle-group-item"][data-state="on"]:not(:disabled)',
  items: '[data-slot="toggle-group-item"]',
})
// A single-choice group in the default variant is a segmented control: one seat slides to the item turned on.
const sliding = computed(() => type === "single" && variant === "default")
const shown = computed(() => (sliding.value ? indicator.value.box : null))
</script>

<template>
  <ToggleGroupRoot :model-value="current" :type="type" :default-value="defaultValue" :orientation="orientation" :loop="loop" :roving-focus="!insideComposite" :disabled="disabled" :dir="direction()" as-child @update:model-value="onUpdate">
    <!-- A single group is a radio group of radios; a multiple one a toolbar of toggle buttons. The element is ours, so
         its role stays. -->
    <div
      ref="root"
      :dir="own()"
      data-slot="toggle-group"
      :data-variant="variant"
      :data-size="size"
      :data-indicator="shown ? '' : undefined"
      :role="type === 'single' ? 'radiogroup' : 'toolbar'"
      :class="cn('relative flex w-fit items-center gap-xs data-[orientation=vertical]:flex-col', className)"
    >
      <!-- Once the seat is placed the item that is on stops drawing its own, so the selection never shows twice. -->
      <span v-if="shown" data-slot="toggle-group-indicator" aria-hidden="true" :class="toggleGroupIndicatorClassName" :style="indicatorStyle(shown, indicator.slide, 'both')" />
      <slot />
    </div>
  </ToggleGroupRoot>
</template>
