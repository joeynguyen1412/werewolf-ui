"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { IconChevronDown, IconChevronUp, IconCheck, IconSelector } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/select.spec.json. The trigger shares Input's fill, border and sizes.
const selectTriggerVariants = cva(
  [
    "relative flex w-full min-w-0 items-center justify-between gap-sm",
    "rounded-element border border-border-strong bg-background-raised shadow-low font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden hover:border-border-control focus-visible:border-focus-ring focus-visible:ring-4 focus-visible:ring-border",
    "data-placeholder:text-text-secondary",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    // sm is 28px; the hit area keeps it a 44px target on touch without changing its look.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    "disabled:pointer-events-none disabled:border-dashed disabled:border-border-strong disabled:bg-transparent disabled:shadow-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm px-md",
        md: "h-element-md px-md",
        lg: "h-element-lg px-md",
        xl: "h-element-xl px-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

const selectContentClassName = [
  "relative z-popover overflow-hidden",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. The Select list closes at
  // once: its primitive removes it without waiting for an animation. Combobox reuses these classes in a popover,
  // which does wait, so there it leaves the same way it came, faster, and grows from the edge facing the field.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

const selectItemClassName = [
  "flex h-element-md w-full cursor-default items-center justify-between gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
].join(" ")

const selectIndicatorClassName = "flex items-center text-icon-primary"

// The heading of a group of options: one step smaller than an option, secondary text, the same inline padding so the
// two line up. Not focusable; the group is labelled by it.
const selectLabelClassName = "flex h-element-sm items-center px-sm text-xs font-medium text-text-secondary"

// A line between groups, across the full list: -mx-xs cancels the list padding.
const selectSeparatorClassName = "-mx-xs my-xs border-t border-border"

// Only rendered while options are out of view above or below.
const selectScrollButtonClassName = "flex cursor-default items-center justify-center py-xs text-icon-secondary"

function Select({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

// The primitive drops className, so the classes go on a wrapper: a long value ends in an ellipsis on one line instead
// of wrapping inside a narrow trigger.
function SelectValue({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return (
    <span data-slot="select-value" className={cn("min-w-0 truncate", className)}>
      <SelectPrimitive.Value {...props} />
    </span>
  )
}

// The leading icon sits with the value on the start side: 16px in sm, md and lg, 20px in xl, like Input.
// gap-xs between icon and value in sm, gap-sm from md up (DESIGN.md icon gaps).
const selectLeadingClassName = "flex min-w-0 flex-1 items-center"
const selectLeadingGaps = { sm: "gap-xs", md: "gap-sm", lg: "gap-sm", xl: "gap-sm" } as const
const selectLeadingIconSizes = {
  sm: "[&_svg:not([class*='size-'])]:size-icon-md",
  md: "[&_svg:not([class*='size-'])]:size-icon-md",
  lg: "[&_svg:not([class*='size-'])]:size-icon-md",
  xl: "[&_svg:not([class*='size-'])]:size-icon-lg",
} as const

type SelectTriggerProps = React.ComponentProps<typeof SelectPrimitive.Trigger> &
  VariantProps<typeof selectTriggerVariants> & {
    /** A decorative icon before the value (a globe for language). Hidden from screen readers. */
    leadingIcon?: React.ReactNode
    /** Marks the value as wrong: sets aria-invalid, which draws the danger border. Pair it with an error message. */
    invalid?: boolean
  }

function SelectTrigger({
  className,
  size = "md",
  leadingIcon,
  invalid,
  "aria-invalid": ariaInvalid,
  children,
  ...props
}: SelectTriggerProps) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(selectTriggerVariants({ size }), className)}
      {...props}
      aria-invalid={invalid ? true : ariaInvalid}
    >
      {leadingIcon ? (
        <span className={cn(selectLeadingClassName, selectLeadingGaps[size ?? "md"])}>
          <span
            data-slot="select-leading-icon"
            aria-hidden="true"
            className={cn("flex shrink-0", selectLeadingIconSizes[size ?? "md"])}
          >
            {leadingIcon}
          </span>
          {children}
        </span>
      ) : (
        children
      )}
      <SelectPrimitive.Icon asChild>
        {/* DESIGN.md 9.1: 16px in sm, md and lg controls, 20px in xl. */}
        <IconSelector size={size === "xl" ? 20 : 16} />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

// The list opens over the trigger with the current option aligned to it, at least as wide as the trigger.
function SelectContent({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content data-slot="select-content" className={cn(selectContentClassName, className)} {...props}>
        <SelectPrimitive.ScrollUpButton data-slot="select-scroll-up" className={selectScrollButtonClassName}>
          <IconChevronUp size={16} />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton data-slot="select-scroll-down" className={selectScrollButtonClassName}>
          <IconChevronDown size={16} />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

// Options under one heading. role="group", labelled by the SelectLabel inside it.
function SelectGroup({ ...props }: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return <SelectPrimitive.Label data-slot="select-label" className={cn(selectLabelClassName, className)} {...props} />
}

// Decorative (aria-hidden): the groups already tell assistive tech where one set of options ends.
function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn(selectSeparatorClassName, className)} {...props} />
}

function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item data-slot="select-item" className={cn(selectItemClassName, className)} {...props}>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator data-slot="select-indicator" className={selectIndicatorClassName}>
        <IconCheck size={16} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  selectContentClassName,
  selectIndicatorClassName,
  selectItemClassName,
  selectLabelClassName,
  selectScrollButtonClassName,
  selectSeparatorClassName,
  selectTriggerVariants,
  type SelectTriggerProps,
}
