<script setup lang="ts">
import { Comment, Fragment, Text, provide, ref, watch, type FunctionalComponent, type VNode } from "vue"
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, injectDialogRootContext } from "reka-ui"
import { IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { layerControl, useAgentControl } from "@/registry/werewolf/vue/lib/agent-control"
import { dialogCloseClassName } from "@/registry/werewolf/vue/ui/dialog"
import {
  SheetFooter,
  SheetHeader,
  lockRootScroll,
  sheetContentVariants,
  sheetDescriptionKey,
  sheetHandleClassName,
  sheetHandleRowClassName,
  sheetOverlayClassName,
  useKeyboardInset,
  useSheetSwipe,
  type SheetContentProps,
} from "."

// Attributes (a style, an aria-label, a handler) go on the panel, not on the portal around it.
defineOptions({ inheritAttrs: false })
const {
  side = "right",
  size = "md",
  showCloseButton = true,
  swipeToDismiss = true,
  handleLabel = "Resize sheet",
  closeLabel = "Close",
  class: className,
} = defineProps<SheetContentProps>()
const slots = defineSlots<{ default?: () => VNode[] }>()
// Escape closes the sheet unless a handler prevents it, as a submenu inside it does to close itself first.
const emit = defineEmits<{ escapeKeyDown: [event: KeyboardEvent] }>()
const isBottom = () => side === "bottom"
const swipe = useSheetSwipe(isBottom, () => swipeToDismiss, () => size)
// The panel mounts only while open, so the keyboard inset and detent sizing follow the element.
useKeyboardInset(isBottom, swipe.content)
const showHandle = () => isBottom() && (swipeToDismiss || swipe.canExpand.value)
const panelClassName = () => cn(sheetContentVariants({ side, size }), showHandle() && "pt-xs", className)
const bodyClassName = () => {
  const tokens = panelClassName().split(/\s+/)
  const bleedX = !tokens.includes("p-0") && !tokens.includes("px-0")
  const bleedY = !tokens.includes("p-0") && !tokens.includes("py-0")
  const bodyGap = !tokens.includes("gap-0")
  return cn(
    "flex min-h-0 flex-1 flex-col overscroll-y-contain motion-safe:scroll-smooth",
    "in-data-[keyboard=tight]:grid in-data-[keyboard=tight]:grid-cols-1 in-data-[keyboard=tight]:flex-none in-data-[keyboard=tight]:auto-rows-max in-data-[keyboard=tight]:overflow-visible",
    bodyGap && "gap-lg",
    bleedX && "-mx-xl px-xl",
    bleedY && "-my-sm py-sm",
    isBottom() && swipe.canExpand.value && swipe.detent.value === "resting" ? "overflow-y-hidden touch-none in-data-[keyboard=open]:overflow-y-auto in-data-[keyboard=open]:touch-auto" : "overflow-y-auto",
  )
}
const root = injectDialogRootContext()
watch(
  () => root.open.value && root.modal.value,
  (locked, _, onCleanup) => {
    if (locked) onCleanup(lockRootScroll())
  },
  { immediate: true },
)
const descriptions = ref(0)
provide(sheetDescriptionKey, () => {
  descriptions.value += 1
  return () => {
    descriptions.value -= 1
  }
})
const element = (node: unknown) => {
  const el = (node as { $el?: unknown } | null)?.$el ?? node
  return el instanceof HTMLElement ? el : null
}

function flatten(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => (node.type === Fragment ? flatten(node.children as VNode[]) : [node]))
}
// The header and footer stay put; everything else goes in the body, which scrolls.
function parts(content = slots.default) {
  const nodes = flatten((content?.() as VNode[] | undefined) ?? []).filter(
    (node) => node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
  return {
    header: nodes.filter((node) => node.type === SheetHeader),
    body: nodes.filter((node) => node.type !== SheetHeader && node.type !== SheetFooter),
    footer: nodes.filter((node) => node.type === SheetFooter),
  }
}
useAgentControl(() => layerControl(() => swipe.content.value, { kind: "sheet" }))
// Each takes the content through its own slot, so it follows that content when it changes.
const Header: FunctionalComponent = (_, { slots: own }) => parts(own.default as typeof slots.default).header
const Body: FunctionalComponent = (_, { slots: own }) => parts(own.default as typeof slots.default).body
const Footer: FunctionalComponent = (_, { slots: own }) => parts(own.default as typeof slots.default).footer
</script>

<template>
  <DialogPortal>
    <DialogOverlay :ref="(node) => (swipe.overlay.value = element(node))" data-slot="sheet-overlay" :data-side="side" :class="sheetOverlayClassName" />
    <DialogContent
      v-bind="$attrs"
      :ref="(node) => (swipe.content.value = element(node))"
      data-slot="sheet-content"
      :aria-describedby="descriptions > 0 ? root.descriptionId : ($attrs['aria-describedby'] as string | undefined)"
      :data-side="side"
      :data-size="size"
      :data-detent="isBottom() ? swipe.detent.value : undefined"
      :class="panelClassName()"
      @escape-key-down="emit('escapeKeyDown', $event)"
      @pointerdown="swipe.onPointerDown"
      @pointermove="swipe.onPointerMove"
      @pointerup="swipe.onPointerEnd"
      @pointercancel="swipe.onPointerEnd"
    >
      <div v-if="showHandle()" data-slot="sheet-handle-row" :class="cn('shrink-0', sheetHandleRowClassName)">
        <div
          v-if="swipe.canExpand.value"
          data-slot="sheet-handle"
          role="slider"
          tabindex="0"
          aria-orientation="vertical"
          :aria-label="handleLabel"
          :aria-valuemin="0"
          :aria-valuemax="1"
          :aria-valuenow="swipe.detent.value === 'expanded' ? 1 : 0"
          :aria-valuetext="swipe.detent.value === 'expanded' ? 'Expanded' : 'Collapsed'"
          :class="cn(sheetHandleClassName, 'cursor-pointer outline-hidden transition-control duration-fast ease-standard focus-visible:focus-ring')"
          @click="swipe.onHandleClick"
          @keydown="swipe.onHandleKeyDown"
        />
        <!-- Single-detent sheets keep the handle as a decorative drag cue only; a tap does nothing. -->
        <div v-else data-slot="sheet-handle" aria-hidden="true" :class="sheetHandleClassName" />
        <!-- Not rendered and not in the accessibility tree: a swipe past the release rule clicks it, so the close goes
             through the primitive. -->
        <DialogClose
          v-if="swipeToDismiss"
          :ref="(node) => (swipe.close.value = element(node))"
          hidden
          :tabindex="-1"
          data-slot="sheet-swipe-close"
        />
      </div>
      <Header><slot /></Header>
      <div
        v-if="parts().body.length > 0"
        :ref="(node) => (swipe.body.value = element(node))"
        data-slot="sheet-body"
        :class="bodyClassName()"
        @wheel="swipe.onBodyWheel"
        @focusin="swipe.onBodyFocus"
      >
        <Body><slot /></Body>
      </div>
      <Footer><slot /></Footer>
      <DialogClose
        v-if="showCloseButton"
        data-slot="sheet-close-button"
        :class="cn(dialogCloseClassName, isBottom() && 'top-xl right-[calc(var(--spacing-xl)+var(--spacing-safe-right))]')"
      >
        <IconX :size="16" />
        <span class="sr-only">{{ closeLabel }}</span>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
