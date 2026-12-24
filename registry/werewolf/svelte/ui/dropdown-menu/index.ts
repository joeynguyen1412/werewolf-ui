import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import type { DropdownMenu as MenuPrimitive } from "bits-ui"

import { kbdVariants } from "@/registry/werewolf/svelte/ui/kbd"

export { default as DropdownMenu } from "./DropdownMenu.svelte"
export { default as DropdownMenuTrigger } from "./DropdownMenuTrigger.svelte"
export { default as DropdownMenuContent } from "./DropdownMenuContent.svelte"
export { default as DropdownMenuGroup } from "./DropdownMenuGroup.svelte"
export { default as DropdownMenuLabel } from "./DropdownMenuLabel.svelte"
export { default as DropdownMenuItem } from "./DropdownMenuItem.svelte"
export { default as DropdownMenuCheckboxItem } from "./DropdownMenuCheckboxItem.svelte"
export { default as DropdownMenuRadioGroup } from "./DropdownMenuRadioGroup.svelte"
export { default as DropdownMenuRadioItem } from "./DropdownMenuRadioItem.svelte"
export { default as DropdownMenuSeparator } from "./DropdownMenuSeparator.svelte"
export { default as DropdownMenuShortcut } from "./DropdownMenuShortcut.svelte"
export { default as DropdownMenuSub } from "./DropdownMenuSub.svelte"
export { default as DropdownMenuSubTrigger } from "./DropdownMenuSubTrigger.svelte"
export { default as DropdownMenuSubContent } from "./DropdownMenuSubContent.svelte"

// Token bindings mirror components/dropdown-menu.spec.json. A list of actions on the same raised surface as Select's
// list, with items of the same height, corners and highlight, so menus and selects read as one family. A long menu
// scrolls inside the screen minus spacing-sm at the top and bottom, the margin it keeps from the edges.
export const dropdownMenuContentClassName = [
  "z-popover min-w-48 max-h-[calc(100dvh-2*var(--spacing-sm))] overflow-y-auto",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  "outline-hidden",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. It leaves the same way,
  // faster (duration-fast, ease-exit). It grows from the edge that faces the trigger.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

// One row per action: the md control height (32px on mouse, 36px on touch), item corners (concentric with the menu),
// the neutral hover overlay on the item under the pointer or the arrow keys. Icons are 16px in the primary icon color,
// before the label.
export const dropdownMenuItemClassName = [
  "relative flex h-element-md w-full cursor-default items-center gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-primary",
  "data-disabled:pointer-events-none data-disabled:text-text-disabled data-disabled:[&_svg]:text-icon-disabled",
].join(" ")

// A destructive action: danger text and icon on the same neutral highlight (the row is not a solid).
export const dropdownMenuItemDestructiveClassName = "text-text-danger [&_svg]:text-text-danger"

// Lines the text up with items that have a leading icon or a check: 16px icon plus gap-sm, after px-sm.
export const dropdownMenuInsetClassName = "ps-2xl"

// The check or dot of a checkbox or radio item, in the 16px slot before the label.
export const dropdownMenuIndicatorClassName = "pointer-events-none absolute start-sm flex size-icon-md items-center justify-center text-icon-primary"

// A 6px dot in the indicator's color, like RadioGroup's.
export const dropdownMenuRadioDotClassName = "size-1.5 rounded-full bg-current"

// The heading of a group: one step smaller than an item, secondary text, not focusable.
export const dropdownMenuLabelClassName = "flex h-element-sm items-center px-sm text-xs font-medium text-text-secondary"

// A line between groups, across the full menu: -mx-xs cancels the menu padding.
export const dropdownMenuSeparatorClassName = "-mx-xs my-xs border-t border-border"

// Compact key hint at the end; the wrapper keeps the public span attributes and spacing.
export const dropdownMenuShortcutClassName = kbdVariants({ size: "sm" })

// An item that opens a submenu: an item that stays highlighted while its submenu is open, with a chevron at the end in
// the secondary icon color. The chevron points the other way in right-to-left text, where submenus open to the left.
export const dropdownMenuSubTriggerClassName = [
  "data-[state=open]:overlay-hover",
  "*:data-[slot=dropdown-menu-sub-icon]:text-icon-secondary",
].join(" ")

// spacing-xs (4px) between the trigger and the menu, spacing-sm (8px) from the edge of the screen.
export const DROPDOWN_MENU_SIDE_OFFSET = 4
export const DROPDOWN_MENU_COLLISION_PADDING = 8

// A submenu opens spacing-xs (4px) beside its item, moved up by the menu's padding and border (4px + 1px) so its first
// item lines up with the item that opened it.
export const DROPDOWN_MENU_SUB_SIDE_OFFSET = 4
export const DROPDOWN_MENU_SUB_ALIGN_OFFSET = -5

type Side = "top" | "right" | "bottom" | "left"
type Align = "start" | "center" | "end"

/** Set by DropdownMenu, so its content knows whether the page under it stays usable. */
export const dropdownMenuModalKey = Symbol("werewolf-dropdown-menu-modal")

export type DropdownMenuProps = {
  /** Open or closed: bind it with bind:open, or pass it with onOpenChange. Left out, the menu keeps its own state. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** While open, the rest of the page is hidden from assistive tech and cannot scroll, presses outside only close the menu, and Tab stays inside. Default true. */
  modal?: boolean
  dir?: "ltr" | "rtl"
  children?: Snippet
}

/** child puts the trigger's behavior on your own element, as asChild does in React: spread the props it gets. */
export type DropdownMenuTriggerProps = MenuPrimitive.TriggerProps

export type DropdownMenuContentProps = Omit<MenuPrimitive.ContentProps, "class" | "side" | "align" | "child"> & {
  side?: Side
  align?: Align
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number
  avoidCollisions?: boolean
  /** Arrow keys wrap from the last item to the first. Default false. */
  loop?: boolean
  forceMount?: boolean
  class?: ClassValue
}

export type DropdownMenuSubContentProps = Omit<MenuPrimitive.SubContentProps, "class" | "child"> & {
  sideOffset?: number
  alignOffset?: number
  collisionPadding?: number
  avoidCollisions?: boolean
  loop?: boolean
  forceMount?: boolean
  class?: ClassValue
}

export type DropdownMenuItemProps = Omit<MenuPrimitive.ItemProps, "class"> & {
  /** Danger text: an action that deletes or can't be undone. Confirm it with an AlertDialog. */
  destructive?: boolean
  /** Lines the label up with items that have an icon or a check. */
  inset?: boolean
  /** An icon at the start. */
  leadingIcon?: Snippet
  /** The keyboard shortcut at the end: "⌘C". The shortcut itself is the app's to handle. */
  shortcut?: string
  class?: ClassValue
}

export type DropdownMenuCheckboxItemProps = Omit<MenuPrimitive.CheckboxItemProps, "class" | "children" | "child"> & {
  class?: ClassValue
  children?: Snippet
}

export type DropdownMenuRadioGroupProps = MenuPrimitive.RadioGroupProps

export type DropdownMenuRadioItemProps = Omit<MenuPrimitive.RadioItemProps, "class" | "children" | "child"> & {
  class?: ClassValue
  children?: Snippet
}

export type DropdownMenuLabelProps = {
  inset?: boolean
  class?: ClassValue
  children?: Snippet
  /** Renders your own element with the label's attributes: spread the props it gets. */
  child?: Snippet<[{ props: Record<string, unknown> }]>
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children">

export type DropdownMenuSubProps = MenuPrimitive.SubProps

export type DropdownMenuSubTriggerProps = Omit<MenuPrimitive.SubTriggerProps, "class" | "children" | "child"> & {
  /** Lines the label up with items that have an icon or a check. */
  inset?: boolean
  leadingIcon?: Snippet
  class?: ClassValue
  children?: Snippet
}

export type DropdownMenuClassProps = {
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLElement>, "class" | "children">
