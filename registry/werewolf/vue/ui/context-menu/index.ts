import type { HTMLAttributes, InjectionKey, Ref } from "vue"

export { default as ContextMenu } from "./ContextMenu.vue"
export { default as ContextMenuTrigger } from "./ContextMenuTrigger.vue"
export { default as ContextMenuContent } from "./ContextMenuContent.vue"
export { default as ContextMenuItem } from "./ContextMenuItem.vue"
export { default as ContextMenuCheckboxItem } from "./ContextMenuCheckboxItem.vue"
export { default as ContextMenuRadioGroup } from "./ContextMenuRadioGroup.vue"
export { default as ContextMenuRadioItem } from "./ContextMenuRadioItem.vue"
export { default as ContextMenuGroup } from "./ContextMenuGroup.vue"
export { default as ContextMenuLabel } from "./ContextMenuLabel.vue"
export { default as ContextMenuSeparator } from "./ContextMenuSeparator.vue"
export { default as ContextMenuShortcut } from "./ContextMenuShortcut.vue"
export { default as ContextMenuPortal } from "./ContextMenuPortal.vue"
export { default as ContextMenuSub } from "./ContextMenuSub.vue"
export { default as ContextMenuSubTrigger } from "./ContextMenuSubTrigger.vue"
export { default as ContextMenuSubContent } from "./ContextMenuSubContent.vue"

export const contextMenuContentClassName = [
  "z-popover",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  "outline-hidden transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")
export const contextMenuTriggerClassName = "outline-hidden focus-visible:focus-ring select-none"

export type ContextMenuProps = {
  /** While open, the rest of the page is hidden from assistive tech and presses outside only close the menu. Default true. */
  modal?: boolean
  /** How long a touch must rest before the menu opens, in ms. Default 500. */
  longPressDelay?: number
}

export type ContextMenuTriggerProps = {
  asChild?: boolean
  disabled?: boolean
  class?: HTMLAttributes["class"]
}

export type ContextMenuContentProps = {
  loop?: boolean
  class?: HTMLAttributes["class"]
}

export type ContextMenuContext = {
  open: Ref<boolean>
  openAt: (x: number, y: number) => void
  opened: Ref<number>
  longPressDelay: () => number
  trigger: Ref<HTMLElement | undefined>
}

export const contextMenuKey: InjectionKey<ContextMenuContext> = Symbol("ContextMenu")
