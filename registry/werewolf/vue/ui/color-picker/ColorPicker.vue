<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, useId } from "vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/vue/ui/popover"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/registry/werewolf/vue/ui/sheet"
import ColorPickerArea from "./ColorPickerArea.vue"
import ColorPickerHue from "./ColorPickerHue.vue"
import ColorPickerInput from "./ColorPickerInput.vue"
import ColorPickerSwatch from "./ColorPickerSwatch.vue"
import ColorPickerSwatches from "./ColorPickerSwatches.vue"
import {
  colorPickerContentClassName,
  colorPickerInlineClassName,
  colorPickerKey,
  colorPickerTitleClassName,
  colorPickerTriggerClassName,
  colorPickerTriggerSizeClassName,
  colorPickerTriggerVariantClassName,
  hexToHsv,
  useColorState,
  useIsDesktop,
  type ColorPickerProps,
} from "."

defineOptions({ inheritAttrs: false })
const {
  defaultValue,
  defaultOpen = false,
  variant = "input",
  triggerLabel,
  size = "md",
  swatches = [],
  showHexField = true,
  align = "start",
  areaLabel = "Saturation and brightness",
  hueLabel = "Hue",
  saturationLabel = "saturation",
  brightnessLabel = "brightness",
  hexLabel = "Hex",
  hexPlaceholder,
  hexError,
  title,
  disabled = false,
  invalid = false,
  name,
  ariaLabel,
  ariaLabelledby,
  ariaInvalid,
  ariaDescribedby,
  class: className,
} = defineProps<ColorPickerProps>()
// The default slot is app-specific content under the presets: a reset link, a help line, export buttons.
defineSlots<{ default?(): unknown }>()
// update:value fires on every change while dragging, on each key step and on a valid hex commit. commit fires on
// release, after a key step, on a valid hex commit and when the panel closes with a changed color.
const emit = defineEmits<{ commit: [value: string] }>()
const value = defineModel<string | undefined>("value", { default: undefined })
const openModel = defineModel<boolean | undefined>("open", { default: undefined })
const ownOpen = ref(defaultOpen)
const open = computed(() => openModel.value ?? ownOpen.value)

const state = useColorState(
  () => value.value,
  defaultValue,
  (next) => (value.value = next),
  (next) => emit("commit", next),
)
const isDesktop = useIsDesktop()
const areaThumb = ref<HTMLElement | null>(null)
const root = ref<HTMLSpanElement | null>(null)
const initialHex = state.hex.value
const revertHex = { value: null as (() => boolean) | null }
const hexId = useId()
let page: Node | undefined
const onReset = (event: Event) => {
  const form = root.value?.closest("form")
  if (event.defaultPrevented || !form || event.target !== form) return
  state.apply(hexToHsv(initialHex))
  state.commit()
}
onMounted(() => {
  page = root.value?.getRootNode()
  page?.addEventListener("reset", onReset)
})
onBeforeUnmount(() => page?.removeEventListener("reset", onReset))

provide(colorPickerKey, {
  state,
  labels: computed(() => ({ area: areaLabel, hue: hueLabel, saturation: saturationLabel, brightness: brightnessLabel, hex: hexLabel, hexPlaceholder, hexError })),
  swatches: computed(() => swatches),
  areaThumb,
  revertHex,
  disabled: computed(() => disabled),
  isDesktop,
})

function setOpen(next: boolean | undefined) {
  ownOpen.value = Boolean(next)
  openModel.value = Boolean(next)
  // Closing with a color that was never committed (a change without a release) commits it.
  if (!next) state.commit()
}

// The trigger's name is what the color is for plus the color, as in "Accent color" then the hex.
const triggerInvalid = computed(() => invalid || (ariaInvalid !== undefined && ariaInvalid !== false && ariaInvalid !== "false"))
const triggerClass = computed(() => cn(colorPickerTriggerClassName, colorPickerTriggerSizeClassName[size], colorPickerTriggerVariantClassName[variant], className))

function onOpenAutoFocus(e: Event) {
  e.preventDefault()
  areaThumb.value?.focus()
}
function onCloseAutoFocus(e: Event) {
  const active = document.activeElement
  if (active && active !== document.body && !active.closest('[data-slot="color-picker-content"]')) e.preventDefault()
}
// The first Escape reverts text in the hex field; the next one closes the panel.
function onEscapeKeyDown(e: KeyboardEvent) {
  if (revertHex.value?.()) e.preventDefault()
}
</script>

<template>
  <span ref="root" data-slot="color-picker" class="contents" :data-open="open ? '' : undefined" :data-disabled="disabled ? '' : undefined" :data-invalid="invalid ? '' : undefined">
    <!-- inline has no trigger and no layer of its own: the host surface owns opening, closing and Escape. The name
         names the group; the hex field stays the main way for screen reader users to pick a color. -->
    <div
      v-if="variant === 'inline'"
      data-slot="color-picker-content"
      v-bind="$attrs"
      data-variant="inline"
      role="group"
      :aria-label="ariaLabel"
      :aria-labelledby="ariaLabelledby"
      :data-invalid="invalid ? '' : undefined"
      :data-disabled="disabled ? '' : undefined"
      :class="cn(colorPickerInlineClassName, className)"
    >
      <p v-if="title" :class="colorPickerTitleClassName">{{ title }}</p>
      <ColorPickerArea />
      <ColorPickerHue />
      <ColorPickerInput v-if="showHexField" />
      <ColorPickerSwatches />
      <slot />
    </div>
    <component :is="isDesktop ? Popover : Sheet" v-else :open="open" @update:open="setOpen">
      <component :is="isDesktop ? PopoverTrigger : SheetTrigger" as-child>
        <button
          type="button"
          data-slot="color-picker-trigger"
          v-bind="$attrs"
          :data-variant="variant"
          :data-size="size"
          :disabled="disabled"
          :aria-describedby="ariaDescribedby"
          :aria-invalid="triggerInvalid || undefined"
          :class="triggerClass"
          :aria-label="ariaLabel ? `${ariaLabel}, ${state.hex.value}` : undefined"
          :aria-labelledby="ariaLabel ? undefined : `${ariaLabelledby} ${hexId}`"
        >
          <ColorPickerSwatch :color="state.hex.value" :size="size" />
          <span :id="hexId" :class="variant === 'input' && !triggerLabel ? undefined : 'sr-only'">{{ state.hex.value }}</span>
          <span v-if="variant === 'input' && triggerLabel" class="font-sans">{{ triggerLabel }}</span>
        </button>
      </component>
      <PopoverContent
        v-if="isDesktop"
        data-slot="color-picker-content"
        :data-invalid="invalid ? '' : undefined"
        :data-disabled="disabled ? '' : undefined"
        :align="align"
        :class="colorPickerContentClassName"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
        @escape-key-down="onEscapeKeyDown"
      >
        <p v-if="title" :class="colorPickerTitleClassName">{{ title }}</p>
        <ColorPickerArea />
        <ColorPickerHue />
        <ColorPickerInput v-if="showHexField" />
        <ColorPickerSwatches />
        <slot />
      </PopoverContent>
      <SheetContent
        v-else
        data-slot="color-picker-content"
        :data-invalid="invalid ? '' : undefined"
        :data-disabled="disabled ? '' : undefined"
        side="bottom"
        size="lg"
        class="gap-md data-disabled:opacity-disabled"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
        @escape-key-down="onEscapeKeyDown"
      >
        <SheetTitle :class="title ? undefined : 'sr-only'">{{ title ?? ariaLabel ?? ariaLabelledby }}</SheetTitle>
        <ColorPickerArea />
        <ColorPickerHue />
        <ColorPickerInput v-if="showHexField" />
        <ColorPickerSwatches />
        <slot />
      </SheetContent>
    </component>
    <input v-if="name" type="hidden" :name="name" :value="state.committed.value" :disabled="disabled" />
  </span>
</template>
