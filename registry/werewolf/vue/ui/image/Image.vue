<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { IMAGE_RATIOS, imageBlurredClassName, imageClassName, imageRadiusVariants, imageRootClassName, type ImageProps, type ImageRatio, type ImageStatus } from "."

const { src, alt, placeholderSrc, ratio, radius = "auto", class: className, style } = defineProps<ImageProps>()
defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ load: [event: Event]; error: [event: Event] }>()
const status = ref<ImageStatus>("loading")
const img = ref<HTMLImageElement | null>(null)
// An image already in the cache, or one that loaded before the page became interactive, has fired its load event
// before Vue listened. Read it once mounted, so a cached image shows at once with no blur.
function readComplete() {
  if (!img.value || !src || !img.value.complete) return
  status.value = img.value.naturalWidth > 0 ? "loaded" : "error"
}
onMounted(readComplete)
// A new src starts over: the placeholder shows again until the new image loads.
watch(
  () => src,
  () => {
    status.value = "loading"
    queueMicrotask(readComplete)
  },
)
const resolvedRatio = computed(() => (typeof ratio === "string" && ratio in IMAGE_RATIOS ? IMAGE_RATIOS[ratio as ImageRatio] : ratio))
</script>

<template>
  <!-- Until there is a src the frame stands in for the image, so it carries the name. -->
  <span
    data-slot="image"
    :data-status="status"
    :role="!src && alt ? 'img' : undefined"
    :aria-label="!src && alt ? alt : undefined"
    :class="cn(imageRootClassName, imageRadiusVariants[radius], className)"
    :style="resolvedRatio === undefined ? style : [{ aspectRatio: resolvedRatio }, style]"
  >
    <img v-if="placeholderSrc" data-slot="image-blurred" :src="placeholderSrc" alt="" aria-hidden="true" :class="imageBlurredClassName" />
    <!-- A failed image shows too, so the browser's broken-image box and the alt text replace the placeholder. -->
    <img
      v-if="src"
      ref="img"
      data-slot="image-full"
      :data-loaded="status !== 'loading' ? '' : undefined"
      :src="src"
      :alt="alt"
      :class="imageClassName"
      v-bind="$attrs"
      @load="(event) => ((status = 'loaded'), emit('load', event))"
      @error="(event) => ((status = 'error'), emit('error', event))"
    />
    <!-- Without JavaScript the load event never fires, so the image is drawn plainly on top. -->
    <noscript v-if="src"><img :src="src" :alt="alt" class="absolute inset-0 size-full object-cover" /></noscript>
  </span>
</template>
