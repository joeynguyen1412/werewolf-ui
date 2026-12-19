<script setup lang="ts">
import { IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { tokenAvatarClassName, tokenDisabledClassName, tokenRemoveClassName, tokenSwatchClassName, tokenVariants, type TokenProps } from "."

const { color = "pink", swatch, disabled, removeLabel, class: className } = defineProps<TokenProps>()
const emit = defineEmits<{ remove: [event: MouseEvent] }>()
// avatar: a solid Avatar before the label, for a person or team, with alt="".
defineSlots<{ default?(): unknown; avatar?(): unknown }>()
</script>

<template>
  <span
    data-slot="token"
    :data-color="color"
    :data-disabled="disabled ? '' : undefined"
    :aria-disabled="disabled || undefined"
    :class="cn(tokenVariants({ color }), disabled && tokenDisabledClassName, className)"
  >
    <span v-if="$slots.avatar" data-slot="token-avatar" aria-hidden="true" :class="tokenAvatarClassName"><slot name="avatar" /></span>
    <span v-if="swatch" data-slot="token-swatch" aria-hidden="true" :class="tokenSwatchClassName" :style="{ backgroundColor: swatch }" />
    <slot />
    <button v-if="removeLabel && !disabled" type="button" data-slot="token-remove" :aria-label="removeLabel" :class="tokenRemoveClassName" @click="emit('remove', $event)">
      <IconX :size="12" />
    </button>
  </span>
</template>
