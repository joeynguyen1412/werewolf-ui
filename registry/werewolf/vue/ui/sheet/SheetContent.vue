<script setup lang="ts">
import { Comment, Fragment, Text, provide, ref, type VNode } from "vue"
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, injectDialogRootContext } from "reka-ui"
import { IconX } from "@tabler/icons-vue"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogCloseClassName } from "@/registry/werewolf/vue/ui/dialog"
import {
  SheetFooter,
  SheetHeader,
  sheetContentVariants,
  sheetDescriptionKey,
  sheetHandleClassName,
  sheetHandleRowClassName,
  sheetOverlayClassName,
  useKeyboardInset,
  useSheetSwipe,
  type SheetContentProps,
} from "."

const { side = "right", size = "md", showCloseButton = true, swipeToDismiss = true, closeLabel = "Close", class: className } = defineProps<SheetContentProps>()
const slots = defineSlots<{ default?: () => VNode[] }>()
// Only a bottom sheet has a handle and a swipe, like the iOS system sheet; other sides ignore swipeToDismiss.
const swipeable = () => side === "bottom" && swipeToDismiss
const swipe = useSheetSwipe(swipeable)
// The panel mounts only while open, so the keyboard inset follows the element.
useKeyboardInset(() => side === "bottom", swipe.content)
const root = injectDialogRootContext()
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
function parts() {
  const nodes = flatten(slots.default?.() ?? []).filter(
    (node) => node.type !== Comment && !(node.type === Text && String(node.children).trim() === ""),
  )
  return {
    header: nodes.filter((node) => node.type === SheetHeader),
    body: nodes.filter((node) => node.type !== SheetHeader && node.type !== SheetFooter),
    footer: nodes.filter((node) => node.type === SheetFooter),
  }
}
const Header = () => parts().header
const Body = () => parts().body
const Footer = () => parts().footer
</script>

<template>
  <DialogPortal>
    <DialogOverlay :ref="(node) => (swipe.overlay.value = element(node))" data-slot="sheet-overlay" :data-side="side" :class="sheetOverlayClassName" />
    <DialogContent
      :ref="(node) => (swipe.content.value = element(node))"
      data-slot="sheet-content"
      :aria-describedby="descriptions > 0 ? root.descriptionId : undefined"
      :data-side="side"
      :data-size="size"
      :class="cn(sheetContentVariants({ side, size }), className)"
      @pointerdown="swipe.onPointerDown"
      @pointermove="swipe.onPointerMove"
      @pointerup="swipe.onPointerEnd"
      @pointercancel="swipe.onPointerEnd"
    >
      <div v-if="swipeable()" data-slot="sheet-handle-row" :class="cn('shrink-0', sheetHandleRowClassName)">
        <!-- Decorative, like the iOS grabber: a drag starts here, a tap does nothing. Escape, the corner close button and
             the scrim are the other ways to close. -->
        <div data-slot="sheet-handle" aria-hidden="true" :class="sheetHandleClassName" />
        <!-- Not rendered and not in the accessibility tree: a swipe past the release rule clicks it, so the close goes
             through the primitive. -->
        <DialogClose :ref="(node) => (swipe.close.value = element(node))" hidden :tabindex="-1" data-slot="sheet-swipe-close" />
      </div>
      <Header />
      <div
        v-if="parts().body.length > 0"
        :ref="(node) => (swipe.body.value = element(node))"
        data-slot="sheet-body"
        class="flex min-h-0 flex-1 flex-col gap-lg overflow-y-auto overscroll-y-contain motion-safe:scroll-smooth"
      >
        <Body />
      </div>
      <Footer />
      <DialogClose v-if="showCloseButton" data-slot="sheet-close-button" :class="dialogCloseClassName">
        <IconX :size="16" />
        <span class="sr-only">{{ closeLabel }}</span>
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
