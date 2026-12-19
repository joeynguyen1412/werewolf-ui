<script setup lang="ts">
import { computed } from "vue"
import { Primitive } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import ButtonSpinner from "./ButtonSpinner.vue"
import { LABEL_GAP, SPINNER_BOX, SPINNER_SIZE, buttonVariants, type ButtonProps } from "."

const {
  variant = "solid",
  size = "md",
  iconOnly = false,
  shape: shapeProp = "default",
  fullWidth = false,
  asChild = false,
  loading: loadingProp = false,
  loadingText,
  type,
  disabled,
  class: className,
} = defineProps<ButtonProps>()
// leading-icon and trailing-icon are slots: the icon before and after the label.
const slots = defineSlots<{ default?(): unknown; "leading-icon"?(): unknown; "trailing-icon"?(): unknown }>()

const loading = computed(() => loadingProp && !asChild)
// A labelled Button keeps its radius-element corner: circle needs iconOnly.
const shape = computed(() => (iconOnly ? shapeProp : "default"))
// Without a leading icon (or on an icon-only button) the spinner sits over the label drawn in transparent text, so
// the width holds. Transparent text (not invisible) keeps the label in the accessibility tree, so the name stays.
const overlaySpinner = computed(() => loading.value && (iconOnly || !slots["leading-icon"]) && !loadingText)
// With loadingText both labels stay mounted and cross-fade in place (DESIGN.md 11): the idle label carries the leading
// icon and the loading label the spinner, both start at the cell's start, so the icon turns into the spinner on the same
// spot. The cell's width is the idle label's box plus a measure of the loading label, each running between 0 and its
// content on the same clock as the fade, so the button slides to the new width instead of jumping.
const crossFade = computed(() => Boolean(loadingText) && !asChild && !iconOnly)

// Loading is aria-disabled, not disabled: focus stays and the button stays in the tab order, and it keeps its colors
// with a progress cursor. Presses are stopped while loading, and the button is forced to type button, so a press, Enter
// or Space neither runs the action again nor submits the form. A plain <button> defaults to type="button".
const rootType = computed(() => (asChild ? type : loading.value ? "button" : (type ?? "button")))
function stopWhileLoading(event: Event) {
  if (!loading.value) return
  event.preventDefault()
  event.stopImmediatePropagation()
}
</script>

<template>
  <Primitive
    :as="asChild ? undefined : 'button'"
    :as-child="asChild"
    data-slot="button"
    :data-variant="variant"
    :data-size="size"
    :data-icon-only="iconOnly || undefined"
    :data-shape="shape === 'circle' ? shape : undefined"
    :data-loading="loading || undefined"
    :aria-busy="loading || undefined"
    :aria-disabled="loading || undefined"
    :type="rootType"
    :disabled="disabled"
    :class="cn(buttonVariants({ variant, size, iconOnly, shape, fullWidth }), loading && 'cursor-progress', className)"
    @click.capture="stopWhileLoading"
  >
    <template v-if="asChild"><slot name="leading-icon" /><slot /><slot name="trailing-icon" /></template>
    <template v-else-if="crossFade">
      <span data-slot="button-labels" class="relative flex items-center overflow-x-clip [interpolate-size:allow-keywords]">
        <!-- min-w-0: a flex item would otherwise stop at its content while the width moves. -->
        <span
          data-slot="button-label"
          :aria-hidden="loading || undefined"
          :class="cn('flex min-w-0 items-center transition-[width,opacity] duration-fast ease-standard motion-reduce:transition-opacity', loading && 'w-0 opacity-0')"
        >
          <span :class="cn('inline-flex shrink-0 items-center', LABEL_GAP[size])"><slot name="leading-icon" /><slot /></span>
        </span>
        <span
          data-slot="button-loading-measure"
          aria-hidden="true"
          :class="cn('invisible flex min-w-0 transition-[width] duration-fast ease-standard motion-reduce:transition-none', !loading && 'w-0')"
        >
          <span :class="cn('inline-flex shrink-0 items-center', LABEL_GAP[size])"><span :class="cn('shrink-0', SPINNER_BOX[size])" />{{ loadingText }}</span>
        </span>
        <span
          data-slot="button-loading-label"
          :aria-hidden="!loading || undefined"
          :class="cn('absolute inset-y-0 start-0 flex items-center transition-opacity duration-fast ease-standard', LABEL_GAP[size], !loading && 'opacity-0')"
        >
          <ButtonSpinner :size="SPINNER_SIZE[size]" :paused="!loading" />{{ loadingText }}
        </span>
      </span>
      <slot name="trailing-icon" />
    </template>
    <template v-else>
      <ButtonSpinner v-if="loading && !overlaySpinner" :size="SPINNER_SIZE[size]" />
      <slot v-else name="leading-icon" />
      <template v-if="overlaySpinner">
        <span class="contents text-transparent [&_svg]:opacity-0"><slot /></span>
        <span data-slot="button-loading" aria-hidden="true" class="absolute inset-0 flex items-center justify-center">
          <ButtonSpinner :size="SPINNER_SIZE[size]" />
        </span>
      </template>
      <template v-else-if="loading && loadingText">{{ loadingText }}</template>
      <slot v-else />
      <slot name="trailing-icon" />
    </template>
  </Primitive>
</template>
