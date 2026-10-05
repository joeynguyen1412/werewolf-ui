"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { CaretDownIcon, CaretUpIcon, CheckIcon } from "@phosphor-icons/react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/select.spec.json. The trigger shares Input's fill, border and sizes.
const selectTriggerVariants = cva(
  [
    "relative flex w-full min-w-0 items-center justify-between gap-sm",
    "rounded-element border border-border-control bg-background-sunken font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color] duration-fast ease-standard",
    "outline-hidden focus-visible:focus-ring",
    "data-placeholder:text-text-secondary",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    // sm is 28px; the hit area keeps it a 44px target on touch without changing its look.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm px-md",
        md: "h-element-md px-md",
        lg: "h-element-lg px-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

const selectContentClassName = [
  "relative z-50 overflow-hidden",
  "rounded-container border border-border bg-background-raised p-xs font-sans text-text-primary shadow-med",
].join(" ")

const selectItemClassName = [
  "flex h-element-md w-full cursor-default items-center justify-between gap-sm select-none",
  "rounded-inner px-sm text-md text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
].join(" ")

const selectIndicatorClassName = "flex items-center text-icon-primary"

// Only rendered while options are out of view above or below.
const selectScrollButtonClassName = "flex cursor-default items-center justify-center py-xs text-icon-secondary"

function Select({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectValue({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" className={cn("truncate", className)} {...props} />
}

type SelectTriggerProps = React.ComponentProps<typeof SelectPrimitive.Trigger> & VariantProps<typeof selectTriggerVariants>

function SelectTrigger({ className, size = "md", children, ...props }: SelectTriggerProps) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(selectTriggerVariants({ size }), className)}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        {/* DESIGN.md 9.1: 16px in sm and md controls, 20px in lg. */}
        <CaretDownIcon size={size === "lg" ? 20 : 16} weight="regular" />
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
          <CaretUpIcon size={16} weight="regular" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton data-slot="select-scroll-down" className={selectScrollButtonClassName}>
          <CaretDownIcon size={16} weight="regular" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item data-slot="select-item" className={cn(selectItemClassName, className)} {...props}>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator data-slot="select-indicator" className={selectIndicatorClassName}>
        <CheckIcon size={16} weight="regular" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

export {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  selectContentClassName,
  selectIndicatorClassName,
  selectItemClassName,
  selectScrollButtonClassName,
  selectTriggerVariants,
  type SelectTriggerProps,
}
