<script setup lang="ts">
import { computed } from "vue"
import { AvatarFallback, AvatarImage, AvatarRoot } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  STATUS,
  avatarImageClassName,
  avatarStatusClassName,
  avatarStatusDotClassName,
  avatarStatusRimClassName,
  avatarVariants,
  hueFromName,
  initialsFromName,
  type AvatarProps,
} from "."

const { variant = "soft", color, shape = "circle", size = "md", src, alt, name, delayMs, status, statusLabel, class: className } = defineProps<AvatarProps>()
// The default slot is the fallback: one or two initials, or on the soft variant an icon for someone without a name.
defineSlots<{ default?(): unknown }>()

const hue = computed(() => color ?? (name ? hueFromName(name) : "gray"))
const statusName = computed(() => (status ? (statusLabel ?? STATUS[status].label) : ""))
const label = computed(() => (alt && status ? `${alt}, ${statusName.value}` : alt))
// An empty alt hides the avatar, but a status is not written next to it, so it stays readable on its own.
const hidden = computed(() => !alt && !status)
</script>

<!-- The name sits on the root, so it is the same for the photo and the initials, and the initials are never read out
     letter by letter. alt="" hides the avatar instead. -->
<template>
  <AvatarRoot
    data-slot="avatar"
    :data-variant="variant"
    :data-color="hue"
    :data-shape="shape"
    :data-size="size"
    :data-status="status"
    :role="alt ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="hidden || undefined"
    :class="cn(avatarVariants({ variant, color: hue, shape, size }), className)"
  >
    <AvatarImage v-if="src" data-slot="avatar-image" :src="src" alt="" role="presentation" :class="avatarImageClassName" />
    <AvatarFallback
      data-slot="avatar-fallback"
      :delay-ms="src ? delayMs : undefined"
      :aria-hidden="!alt && status ? true : undefined"
      class="inline-flex size-full items-center justify-center overflow-hidden rounded-[inherit]"
    >
      <slot>{{ name ? initialsFromName(name) : null }}</slot>
    </AvatarFallback>
    <span v-if="status" data-slot="avatar-status" aria-hidden="true" :class="avatarStatusClassName">
      <span :class="avatarStatusRimClassName" />
      <span :class="cn(avatarStatusDotClassName, STATUS[status].className)" />
    </span>
    <span v-if="status && !alt" class="sr-only">{{ statusName }}</span>
  </AvatarRoot>
</template>
