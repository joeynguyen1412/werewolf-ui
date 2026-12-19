<script setup lang="ts">
import { provide, ref, useId } from "vue"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { commandDialogKey, commandDialogMotionClassName, type CommandDialogProps } from "."

const { title, description, open = undefined, defaultOpen = false, modal = true } = defineProps<CommandDialogProps>()
const emit = defineEmits<{ "update:open": [open: boolean] }>()

const innerOpen = ref(defaultOpen)
const isOpen = () => open ?? innerOpen.value
function changeOpen(next: boolean) {
  if (open === undefined) innerOpen.value = next
  emit("update:open", next)
}
// Choosing an option closes the palette.
provide(commandDialogKey, () => changeOpen(false))

const descriptionId = useId()
let returnFocus: HTMLElement | null = null
let composing = false
let interactedOutside = false

function onOpenAutoFocus(event: Event) {
  composing = false
  interactedOutside = false
  returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const panel = event.target instanceof HTMLElement ? event.target : null
  panel?.querySelector<HTMLInputElement>("input[role=combobox]")?.focus()
  event.preventDefault()
}
function onCloseAutoFocus(event: Event) {
  if (!modal && interactedOutside) return
  if (returnFocus?.isConnected) {
    event.preventDefault()
    returnFocus.focus()
  }
}
// A key that ends an input method's composition is not the user leaving the palette.
function onEscapeKeyDown(event: KeyboardEvent) {
  if (composing || event.isComposing || event.keyCode === 229) event.preventDefault()
}
</script>

<template>
  <Dialog :open="isOpen()" :modal="modal" @update:open="(next: boolean | undefined) => changeOpen(!!next)">
    <!-- A palette is opened from the keyboard many times a day, so it opens and closes at once, with no animation. -->
    <DialogContent
      :aria-describedby="description ? descriptionId : undefined"
      :class="commandDialogMotionClassName"
      :overlay-class="commandDialogMotionClassName"
      @interact-outside="interactedOutside = true"
      @compositionstart.capture="composing = true"
      @compositionend.capture="composing = false"
      @escape-key-down="onEscapeKeyDown"
      @open-auto-focus="onOpenAutoFocus"
      @close-auto-focus="onCloseAutoFocus"
    >
      <DialogHeader>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription v-if="description" :id="descriptionId">{{ description }}</DialogDescription>
      </DialogHeader>
      <slot />
    </DialogContent>
  </Dialog>
</template>
