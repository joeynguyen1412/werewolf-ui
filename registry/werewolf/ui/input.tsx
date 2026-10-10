"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/input.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
const inputVariants = cva(
  [
    "flex w-full min-w-0",
    "rounded-element border border-border-control bg-background-sunken font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color] duration-fast ease-standard",
    "outline-hidden focus-visible:focus-ring",
    "placeholder:text-text-secondary",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:text-text-disabled",
    // border-control and border-danger both reach 3:1 on every background (DECISIONS 2026-10-05). No hover change:
    // the edge already identifies the control. Kept while focused, the ring is outside.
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

// With an icon, the group is the field box: same fill, border, radius and height as the input alone. The input's
// own states (focus, disabled, invalid) show on the group through :has().
const inputGroupVariants = cva(
  [
    "flex w-full min-w-0 cursor-text items-center",
    "rounded-element border border-border-control bg-background-sunken font-sans text-input text-text-primary",
    "transition-[color,background-color,border-color] duration-fast ease-standard",
    "has-focus-visible:focus-ring",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    "has-disabled:pointer-events-none has-disabled:border-transparent has-disabled:bg-background-disabled has-disabled:text-text-disabled has-disabled:[&_svg]:text-icon-disabled",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      // Icon sizes must match the size prop passed to the Phosphor icon (DESIGN.md 9.1), because CSS width and
      // height override the icon's own attributes: 16px up to lg, 20px in xl. Gaps follow Button.
      size: {
        sm: "h-element-sm gap-xs px-md [&_svg:not([class*='size-'])]:size-4",
        md: "h-element-md gap-sm px-md [&_svg:not([class*='size-'])]:size-4",
        lg: "h-element-lg gap-sm px-md [&_svg:not([class*='size-'])]:size-4",
        xl: "h-element-xl gap-sm px-lg [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

// The input inside a group fills it and draws no box of its own. Text classes stay on the input itself.
const inputInGroupClassName = [
  "h-full w-full min-w-0 flex-1 bg-transparent p-0",
  "font-sans text-input text-text-primary",
  "outline-hidden",
  "placeholder:text-text-secondary",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

const inputIconClassName = "flex shrink-0 items-center"

type InputProps = Omit<React.ComponentProps<"input">, "size"> &
  VariantProps<typeof inputVariants> & {
    /** Decorative icon before the text, e.g. <MagnifyingGlassIcon size={16} weight="regular" />. */
    leadingIcon?: React.ReactNode
    /** Decorative icon after the text. */
    trailingIcon?: React.ReactNode
  }

// The group is the visible field, so a press anywhere on it (an icon, the padding) focuses the input, as a press on
// the input would. preventDefault keeps focus from landing on the body first. Real controls inside are left alone.
function focusInput(event: React.PointerEvent<HTMLDivElement>) {
  const input = event.currentTarget.querySelector("input")
  const target = event.target as HTMLElement
  if (!input || input.disabled || target === input || target.closest("button, a, select, textarea")) return
  event.preventDefault()
  input.focus()
}

function Input({ className, size = "md", type = "text", leadingIcon, trailingIcon, ...props }: InputProps) {
  if (!leadingIcon && !trailingIcon) {
    return (
      <input
        data-slot="input"
        data-size={size}
        type={type}
        className={cn(inputVariants({ size }), className)}
        {...props}
      />
    )
  }

  // className styles the field box in both shapes: the input alone, or the group around it.
  return (
    <div data-slot="input-group" data-size={size} className={cn(inputGroupVariants({ size }), className)} onPointerDown={focusInput}>
      {leadingIcon && (
        <span data-slot="input-icon" data-position="leading" aria-hidden="true" className={inputIconClassName}>
          {leadingIcon}
        </span>
      )}
      <input data-slot="input" data-size={size} type={type} className={inputInGroupClassName} {...props} />
      {trailingIcon && (
        <span data-slot="input-icon" data-position="trailing" aria-hidden="true" className={inputIconClassName}>
          {trailingIcon}
        </span>
      )}
    </div>
  )
}

export { Input, inputGroupVariants, inputIconClassName, inputInGroupClassName, inputVariants, type InputProps }
