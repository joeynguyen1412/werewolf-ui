"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/input.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
const inputVariants = cva(
  [
    "flex w-full min-w-0",
    // A raised field with a light edge at rest; the edge steps up to border-control on hover and to the focus-ring
    // color on focus, with a soft ring-border halo (DECISIONS 2026-10-20). Invalid keeps border-danger while focused.
    "rounded-element border border-border-strong bg-background-raised shadow-low font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden hover:border-border-control focus-visible:border-focus-ring focus-visible:ring-4 focus-visible:ring-border",
    "placeholder:text-text-secondary",
    "disabled:pointer-events-none disabled:border-dashed disabled:border-border-strong disabled:bg-transparent disabled:shadow-none disabled:text-text-disabled",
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
    "rounded-element border border-border-strong bg-background-raised shadow-low font-sans text-input text-text-primary",
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "hover:border-border-control has-focus-visible:border-focus-ring has-focus-visible:ring-4 has-focus-visible:ring-border",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    "has-disabled:pointer-events-none has-disabled:border-dashed has-disabled:border-border-strong has-disabled:bg-transparent has-disabled:shadow-none has-disabled:text-text-disabled has-disabled:[&_svg]:text-icon-disabled",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      // Icon sizes must match the size prop passed to the icon (DESIGN.md 9.1), because CSS width and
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

// Fixed text joined to the field (https://, USD, kg): a sunken segment from edge to edge, split from the value by a
// border-border line. The group drops its padding on that side and clips the segment to its corners.
const inputTextVariants = cva(
  "flex shrink-0 items-center self-stretch bg-background-sunken font-sans text-input whitespace-nowrap text-text-secondary border-border",
  {
    variants: {
      position: {
        leading: "border-e",
        trailing: "border-s",
      },
      size: {
        sm: "px-sm",
        md: "px-sm",
        lg: "px-md",
        xl: "px-lg",
      },
    },
    defaultVariants: {
      position: "leading",
      size: "md",
    },
  }
)

const inputTextDisabledClassName = "bg-transparent text-text-disabled"

type InputProps = Omit<React.ComponentProps<"input">, "size"> &
  VariantProps<typeof inputVariants> & {
    /** Decorative icon before the text, e.g. <IconSearch size={16} />. */
    leadingIcon?: React.ReactNode
    /** Decorative icon after the text. */
    trailingIcon?: React.ReactNode
    /** Fixed text before the value, such as https:// or a currency. Read out with the field as its description. */
    leadingText?: React.ReactNode
    /** Fixed text after the value, such as a unit (kg) or a domain (.com). */
    trailingText?: React.ReactNode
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

// WebKit paints a bordered box around a number field's arrows on a coarse pointer. Drop that box and keep the arrows.
const numberSpinClassName = [
  "[&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:border-0 [&::-webkit-outer-spin-button]:bg-transparent",
  "[&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:border-0 [&::-webkit-inner-spin-button]:bg-transparent [&::-webkit-inner-spin-button]:opacity-100",
].join(" ")

function Input({
  className,
  size = "md",
  type = "text",
  leadingIcon,
  trailingIcon,
  leadingText,
  trailingText,
  "aria-describedby": describedBy,
  ...props
}: InputProps) {
  const leadingTextId = React.useId()
  const trailingTextId = React.useId()
  if (!leadingIcon && !trailingIcon && !leadingText && !trailingText) {
    return (
      <input
        data-slot="input"
        data-size={size}
        type={type}
        className={cn(inputVariants({ size }), type === "number" && numberSpinClassName, className)}
        aria-describedby={describedBy}
        {...props}
      />
    )
  }

  const textClassName = (position: "leading" | "trailing") =>
    cn(inputTextVariants({ position, size }), props.disabled && inputTextDisabledClassName)
  // The fixed text is part of what the value means, so the input points at it after any description passed in.
  const describedByAll = [describedBy, leadingText ? leadingTextId : undefined, trailingText ? trailingTextId : undefined]
    .filter(Boolean)
    .join(" ")

  // className styles the field box in both shapes: the input alone, or the group around it.
  return (
    <div
      data-slot="input-group"
      data-size={size}
      className={cn(
        inputGroupVariants({ size }),
        (leadingText || trailingText) && "overflow-hidden",
        leadingText && "ps-0",
        trailingText && "pe-0",
        className
      )}
      onPointerDown={focusInput}
    >
      {leadingText && (
        <span data-slot="input-text" data-position="leading" id={leadingTextId} className={textClassName("leading")}>
          {leadingText}
        </span>
      )}
      {leadingIcon && (
        <span data-slot="input-icon" data-position="leading" aria-hidden="true" className={inputIconClassName}>
          {leadingIcon}
        </span>
      )}
      <input
        data-slot="input"
        data-size={size}
        type={type}
        className={cn(inputInGroupClassName, type === "number" && numberSpinClassName)}
        aria-describedby={describedByAll || undefined}
        {...props}
      />
      {trailingIcon && (
        <span data-slot="input-icon" data-position="trailing" aria-hidden="true" className={inputIconClassName}>
          {trailingIcon}
        </span>
      )}
      {trailingText && (
        <span data-slot="input-text" data-position="trailing" id={trailingTextId} className={textClassName("trailing")}>
          {trailingText}
        </span>
      )}
    </div>
  )
}

export {
  Input,
  inputGroupVariants,
  inputIconClassName,
  inputInGroupClassName,
  inputTextDisabledClassName,
  inputTextVariants,
  inputVariants,
  type InputProps,
}
