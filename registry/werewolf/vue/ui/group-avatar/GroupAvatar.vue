<script setup lang="ts">
import { computed } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { avatarImageClassName, avatarVariants } from "@/registry/werewolf/vue/ui/avatar"
import { DEFAULT_HUES, PLACE, RING, SIZES, WHOLE_TEXT, firstLetter, groupAvatarRootClassName, groupAvatarTileClassName, type GroupAvatarProps } from "."

const { members, alt, size = "md", class: className } = defineProps<GroupAvatarProps>()
const layout = computed(() => {
  const many = members.length > 4
  const shown = members.slice(0, many ? 3 : 4)
  const tiles = shown.length + (many ? 1 : 0)
  const rest = members.length - 3
  // In the 24px square a small circle is narrower than a letter, so it shows its color alone.
  const letters = size !== "sm" || tiles === 1
  // A small circle in the 40px square holds two characters, in the 32px one a single digit.
  const more = letters ? (size === "lg" ? (rest > 9 ? "9+" : `+${rest}`) : rest > 9 ? "+" : String(rest)) : ""
  return { many, shown, tiles, letters, more }
})
</script>

<template>
  <div
    data-slot="group-avatar"
    :data-size="size"
    :data-count="layout.tiles"
    :role="alt ? 'img' : undefined"
    :aria-label="alt || undefined"
    :aria-hidden="alt ? undefined : true"
    :class="cn(groupAvatarRootClassName, SIZES[size], className)"
  >
    <span
      v-for="(member, index) in layout.shown"
      :key="`${index}${member.name}`"
      data-slot="group-avatar-tile"
      :class="
        cn(
          avatarVariants({ color: member.color ?? DEFAULT_HUES[index % DEFAULT_HUES.length], size }),
          groupAvatarTileClassName,
          PLACE[layout.tiles][index],
          layout.tiles === 1 ? WHOLE_TEXT[size] : RING,
        )
      "
    >
      <img v-if="member.src" :src="member.src" alt="" :class="avatarImageClassName" />
      <template v-else-if="layout.letters">{{ firstLetter(member) }}</template>
    </span>
    <span
      v-if="layout.many"
      data-slot="group-avatar-tile"
      data-more=""
      :class="cn(avatarVariants({ color: 'gray', size }), groupAvatarTileClassName, PLACE[4][3], RING, 'tabular-nums')"
      >{{ layout.more }}</span
    >
  </div>
</template>
