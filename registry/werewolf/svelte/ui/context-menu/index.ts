import type { Snippet } from "svelte"
import type { HTMLAttributes } from "svelte/elements"

import type { DropdownMenuContentProps } from "@/registry/werewolf/svelte/ui/dropdown-menu"

export { default as ContextMenu } from "./ContextMenu.svelte"
export { default as ContextMenuTrigger } from "./ContextMenuTrigger.svelte"
export { default as ContextMenuContent } from "./ContextMenuContent.svelte"
export { default as ContextMenuItem } from "./ContextMenuItem.svelte"
export { default as ContextMenuCheckboxItem } from "./ContextMenuCheckboxItem.svelte"
export { default as ContextMenuRadioGroup } from "./ContextMenuRadioGroup.svelte"
export { default as ContextMenuRadioItem } from "./ContextMenuRadioItem.svelte"
export { default as ContextMenuGroup } from "./ContextMenuGroup.svelte"
export { default as ContextMenuLabel } from "./ContextMenuLabel.svelte"
export { default as ContextMenuSeparator } from "./ContextMenuSeparator.svelte"
export { default as ContextMenuShortcut } from "./ContextMenuShortcut.svelte"
export { default as ContextMenuSub } from "./ContextMenuSub.svelte"
export { default as ContextMenuSubTrigger } from "./ContextMenuSubTrigger.svelte"
export { default as ContextMenuSubContent } from "./ContextMenuSubContent.svelte"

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
  onOpenChange?: (open: boolean) => void
  children?: Snippet
}

export type ContextMenuTriggerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  disabled?: boolean
  /** Makes your own element the area, as asChild does in React: spread props on it. */
  child?: Snippet<[{ props: Record<string, unknown> }]>
  children?: Snippet
}

export type ContextMenuContentProps = Omit<DropdownMenuContentProps, "side" | "align" | "sideOffset">

export type ContextMenuContext = {
  readonly open: boolean
  openAt: (x: number, y: number) => void
  readonly opened: number
  readonly longPressDelay: number
  trigger: HTMLElement | undefined
}

export const contextMenuKey = Symbol("ContextMenu")
