<script setup lang="ts">
import { computed, provide } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { metadataOrientationKey, metadataVariants, type MetadataProps } from "."

const { orientation = "horizontal", class: className } = defineProps<MetadataProps>()
provide(
  metadataOrientationKey,
  computed(() => orientation),
)
</script>

<template>
  <dl data-slot="metadata" :data-orientation="orientation" :class="cn(metadataVariants({ orientation }), className)"><slot /></dl>
</template>
