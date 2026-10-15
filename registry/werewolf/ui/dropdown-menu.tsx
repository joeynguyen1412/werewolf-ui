"use client"

import * as React from "react"
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu"
import { IconCheck } from "@tabler/icons-react"

import { Kbd, kbdVariants } from "@/registry/werewolf/ui/kbd"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/dropdown-menu.spec.json. A list of actions on the same raised surface as Select's
// list, with items of the same height, corners and highlight, so menus and selects read as one family. A long menu
// scrolls inside the screen minus spacing-sm at the top and bottom, the margin it keeps from the edges.
const dropdownMenuContentClassName = [
  "z-popover min-w-48 max-h-[calc(100dvh-2*var(--spacing-sm))] overflow-y-auto",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  "outline-hidden",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. It leaves the same way,
  // faster (duration-fast, ease-exit). It grows from the edge that faces the trigger.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

// One row per action: the md control height (32px on mouse, 36px on touch), item corners (concentric with the menu), the neutral hover overlay on the item
// under the pointer or the arrow keys. Icons are 16px in the primary icon color, before the label.
const dropdownMenuItemClassName = [
  "relative flex h-element-md w-full cursor-default items-center gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-primary",
  "data-disabled:pointer-events-none data-disabled:text-text-disabled data-disabled:[&_svg]:text-icon-disabled",
].join(" ")

// A destructive action: danger text and icon on the same neutral highlight (the row is not a solid).
const dropdownMenuItemDestructiveClassName = "text-text-danger [&_svg]:text-text-danger"

// Lines the text up with items that have a leading icon or a check: 16px icon plus gap-sm, after px-sm.
const dropdownMenuInsetClassName = "ps-2xl"

// The check or dot of a checkbox or radio item, in the 16px slot before the label.
const dropdownMenuIndicatorClassName = "pointer-events-none absolute start-sm flex size-4 items-center justify-center text-icon-primary"

// A 6px dot in the indicator's color, like RadioGroup's.
const dropdownMenuRadioDotClassName = "size-1.5 rounded-full bg-current"

// The heading of a group: one step smaller than an item, secondary text, not focusable.
const dropdownMenuLabelClassName = "flex h-element-sm items-center px-sm text-xs font-medium text-text-secondary"

// A line between groups, across the full menu: -mx-xs cancels the menu padding.
const dropdownMenuSeparatorClassName = "-mx-xs my-xs border-t border-border"

// Compact key hint at the end; the wrapper keeps the public span attributes and spacing.
const dropdownMenuShortcutClassName = kbdVariants({ size: "sm" })

// spacing-xs (4px) between the trigger and the menu, spacing-sm (8px) from the edge of the screen.
const DROPDOWN_MENU_SIDE_OFFSET = 4
const DROPDOWN_MENU_COLLISION_PADDING = 8

function DropdownMenu({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />
}

function DropdownMenuTrigger({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  return <DropdownMenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

function DropdownMenuPortal({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
  return <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
}

function DropdownMenuContent({
  className,
  side = "bottom",
  align = "start",
  sideOffset = DROPDOWN_MENU_SIDE_OFFSET,
  collisionPadding = DROPDOWN_MENU_COLLISION_PADDING,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        side={side}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(dropdownMenuContentClassName, className)}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

function DropdownMenuGroup({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
  return <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
}

function DropdownMenuShortcut({ className, children, ...props }: React.ComponentProps<"span">) {
  return (
    <span data-slot="dropdown-menu-shortcut" className={cn("ms-auto ps-lg", className)} {...props}>
      <Kbd size="sm">{children}</Kbd>
    </span>
  )
}

type DropdownMenuItemProps = React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  /** Danger text: an action that deletes or can't be undone. Confirm it with an AlertDialog. */
  destructive?: boolean
  /** Lines the label up with items that have an icon or a check. */
  inset?: boolean
  /** A decorative 16px icon before the label: <IconTrash size={16} />. */
  leadingIcon?: React.ReactNode
  /** The keyboard shortcut at the end: "⌘C". The shortcut itself is the app's to handle. */
  shortcut?: string
}

function DropdownMenuItem({
  className,
  destructive = false,
  inset = false,
  leadingIcon,
  shortcut,
  asChild,
  children,
  ...props
}: DropdownMenuItemProps) {
  const classes = cn(
    dropdownMenuItemClassName,
    destructive && dropdownMenuItemDestructiveClassName,
    inset && dropdownMenuInsetClassName,
    className
  )
  // With asChild the child (a link) is the item, so the icon and shortcut can't be added around it.
  if (asChild) {
    return (
      <DropdownMenuPrimitive.Item data-slot="dropdown-menu-item" data-destructive={destructive || undefined} asChild className={classes} {...props}>
        {children}
      </DropdownMenuPrimitive.Item>
    )
  }
  return (
    <DropdownMenuPrimitive.Item data-slot="dropdown-menu-item" data-destructive={destructive || undefined} className={classes} {...props}>
      {leadingIcon}
      {children}
      {shortcut && <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>}
    </DropdownMenuPrimitive.Item>
  )
}

function DropdownMenuCheckboxItem({ className, children, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      className={cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)}
      {...props}
    >
      <span className={dropdownMenuIndicatorClassName}>
        <DropdownMenuPrimitive.ItemIndicator>
          <IconCheck size={16} />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return <DropdownMenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />
}

function DropdownMenuRadioItem({ className, children, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      className={cn(dropdownMenuItemClassName, dropdownMenuInsetClassName, className)}
      {...props}
    >
      <span className={dropdownMenuIndicatorClassName}>
        <DropdownMenuPrimitive.ItemIndicator>
          <span className={dropdownMenuRadioDotClassName} />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  )
}

function DropdownMenuLabel({ className, inset = false, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & { inset?: boolean }) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      className={cn(dropdownMenuLabelClassName, inset && dropdownMenuInsetClassName, className)}
      {...props}
    />
  )
}

function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn(dropdownMenuSeparatorClassName, className)}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  dropdownMenuContentClassName,
  dropdownMenuIndicatorClassName,
  dropdownMenuInsetClassName,
  dropdownMenuItemClassName,
  dropdownMenuItemDestructiveClassName,
  dropdownMenuLabelClassName,
  dropdownMenuRadioDotClassName,
  dropdownMenuSeparatorClassName,
  dropdownMenuShortcutClassName,
  type DropdownMenuItemProps,
}
