import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/input.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
const inputVariants = cva(
  [
    "relative flex w-full min-w-0",
    "rounded-element border border-border bg-background-sunken font-sans text-input text-text-primary",
    // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
    // Native <input> may not paint ::before in every browser; flagged in the PR open questions.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color] duration-fast ease-standard",
    "outline-hidden focus-visible:focus-ring",
    "hover:border-border-strong",
    "placeholder:text-text-tertiary",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:text-text-disabled",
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
