<script setup lang="ts">
import { watchEffect } from "vue"
import { DropdownMenuContent, DropdownMenuPortal, injectDropdownMenuRootContext } from "reka-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { DROPDOWN_MENU_COLLISION_PADDING, DROPDOWN_MENU_SIDE_OFFSET, dropdownMenuContentClassName, tabFromTrigger, type DropdownMenuContentProps } from "."

// Attributes (an aria-label, a data-slot of a menu built on this one) go on the menu, not on the portal around it.
defineOptions({ inheritAttrs: false })
const {
  side = "bottom",
  align = "start",
  sideOffset = DROPDOWN_MENU_SIDE_OFFSET,
  alignOffset = 0,
  collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
  avoidCollisions = true,
  loop = false,
  forceMount,
  class: className,
} = defineProps<DropdownMenuContentProps>()
const emit = defineEmits<{
  escapeKeyDown: [event: KeyboardEvent]
  pointerDownOutside: [event: Event]
  focusOutside: [event: Event]
  interactOutside: [event: Event]
  closeAutoFocus: [event: Event]
}>()
const root = injectDropdownMenuRootContext()

// After a press outside closes a non-modal menu, focus stays where the press puts it.
let stays = false
let heard = false
function onCloseAutoFocus(event: Event) {
  if (stays) event.preventDefault()
  stays = false
  emit("closeAutoFocus", event)
}

// On the page a right press unlocks the body at once, so its contextmenu reaches what is under a modal menu, such as the
// area that opens it again. In a Dialog, Sheet or AlertDialog it reaches it already.
function onInteractOutside(event: Event) {
  // A tap on a non-modal menu brings the focus move as well as the press, which already closes it.
  if (heard) return event.preventDefault()
  emit("interactOutside", event)
  const press = (event as CustomEvent<{ originalEvent: PointerEvent }>).detail.originalEvent
  // Focus that leaves by the keyboard is no press.
  if (event.defaultPrevented || press.type !== "pointerdown" || (press.target as Element).closest("[role=menu]")) return
  heard = true
  setTimeout(() => (heard = false))
  stays = !root.modal.value
  if (press.button === 2 && root.modal.value && !document.querySelector("[role$=dialog]")) document.body.style.pointerEvents = ""
}

// The primitive only closes on a touch click, so a swipe outside a modal menu leaves it open. Close on pointercancel or
// 400ms after pointerup when no click follows.
const onTouchStart = (event: PointerEvent) => {
  if (event.pointerType !== "touch" || event.isPrimary === false) return
  const target = event.target as Element | null
  if (!target || target.closest("[role=menu], [role$=dialog]") || root.triggerElement.value?.contains(target)) return
  const types = ["click", "pointerup", "pointercancel", "pointerdown", "keydown"]
  let timer: ReturnType<typeof setTimeout> | undefined
  const after = (next?: Event) => {
    if (next?.type === "pointerup") return void (timer = setTimeout(() => after(), 400))
    if (next?.type === "pointerdown" && (next as PointerEvent).isPrimary === false) return
    clearTimeout(timer)
    types.map((type) => removeEventListener(type, after, true))
    if (!next || next.type === "pointercancel") {
      const outside = new CustomEvent("interactOutside", { cancelable: true, detail: { originalEvent: event } })
      emit("interactOutside", outside)
      if (!outside.defaultPrevented) root.onOpenChange(false)
    }
  }
  types.map((type) => addEventListener(type, after, true))
}
watchEffect((onCleanup) => {
  if (typeof window === "undefined" || !root.open.value || !root.modal.value) return
  addEventListener("pointerdown", onTouchStart, true)
  onCleanup(() => removeEventListener("pointerdown", onTouchStart, true))
})
</script>

<template>
  <DropdownMenuPortal>
    <DropdownMenuContent
      data-slot="dropdown-menu-content"
      v-bind="$attrs"
      :side="side"
      :align="align"
      :side-offset="sideOffset"
      :align-offset="alignOffset"
      :collision-padding="collisionPadding"
      :avoid-collisions="avoidCollisions"
      :loop="loop"
      :force-mount="forceMount || undefined"
      :class="cn(dropdownMenuContentClassName, className)"
      @escape-key-down="emit('escapeKeyDown', $event)"
      @pointer-down-outside="emit('pointerDownOutside', $event)"
      @focus-outside="emit('focusOutside', $event)"
      @interact-outside="onInteractOutside"
      @close-auto-focus="onCloseAutoFocus"
      @keydown="tabFromTrigger($event, root)"
    >
      <slot />
    </DropdownMenuContent>
  </DropdownMenuPortal>
</template>
