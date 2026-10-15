import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/textarea.spec.json. Input's field box over several lines: same fill, border,
// text and states, with container corners so pill presets stay finite. One line plus padding matches the Input
// height of the same size; min-h keeps a resized textarea from getting shorter. No ::before hit area on a textarea.
const textareaCva = cva(
  [
    "flex w-full min-w-0",
    "rounded-container border border-border-control bg-background-sunken",
    "font-sans text-input leading-(--body-leading) text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color] duration-fast ease-standard",
    "outline-hidden focus-visible:focus-ring",
    "placeholder:text-text-secondary",
    // No pointer-events-none, unlike Input: a disabled textarea may hold more text than it shows, and must still scroll.
    "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-background-disabled disabled:text-text-disabled",
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "min-h-(--size-element-sm) px-md py-xs",
        md: "min-h-(--size-element-md) px-md py-xs",
        lg: "min-h-(--size-element-lg) px-md py-sm",
        xl: "min-h-(--size-element-xl) px-lg py-md",
      },
      resize: {
        none: "resize-none",
        vertical: "resize-y",
        both: "resize",
      },
    },
    defaultVariants: {
      size: "md",
      resize: "vertical",
    },
  }
)

const textareaVariants = (...args: Parameters<typeof textareaCva>) => cn(textareaCva(...args))

type TextareaProps = React.ComponentProps<"textarea"> & VariantProps<typeof textareaCva>

function Textarea({ className, size = "md", resize = "vertical", rows = 3, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      data-size={size}
      rows={rows}
      className={cn(textareaVariants({ size, resize }), className)}
      {...props}
    />
  )
}

export { Textarea, textareaVariants, type TextareaProps }
