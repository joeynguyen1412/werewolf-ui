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
        lg: "h-element-lg px-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

type InputProps = Omit<React.ComponentProps<"input">, "size"> & VariantProps<typeof inputVariants>

function Input({ className, size = "md", type = "text", ...props }: InputProps) {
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

export { Input, inputVariants, type InputProps }
