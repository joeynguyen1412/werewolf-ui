<script setup lang="ts">
import { computed, provide } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { focusInput, inputGroupKey, inputGroupVariants, type InputGroupProps } from "."

// The field box around an Input and real controls: an InputGroupButton, a Kbd hint in an InputGroupAddon.
const { size = "md", class: className } = defineProps<InputGroupProps>()
provide(inputGroupKey, { size: computed(() => size) })

function onPointerdown(event: PointerEvent) {
  if (!event.defaultPrevented) focusInput(event)
}
</script>

<template>
  <div data-slot="input-group" :data-size="size" :class="cn(inputGroupVariants({ size }), className)" @pointerdown="onPointerdown"><slot /></div>
</template>
