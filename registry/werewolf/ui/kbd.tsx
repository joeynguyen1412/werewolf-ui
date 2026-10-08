import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

const kbdVariants = cva(
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-inner border border-border bg-background-sunken py-xs font-mono font-medium text-text-primary",
  {
    variants: {
      size: {
        sm: "px-xs text-xs",
        md: "px-sm text-sm",
      },
    },
    defaultVariants: { size: "md" },
  }
)
const kbdGroupClassName = "inline-flex items-center gap-xs"

type KbdProps = React.ComponentProps<"kbd"> & VariantProps<typeof kbdVariants>

function Kbd({ className, size = "md", ...props }: KbdProps) {
  return <kbd data-slot="kbd" data-size={size} className={cn(kbdVariants({ size }), className)} {...props} />
}

function KbdGroup({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="kbd-group" className={cn(kbdGroupClassName, className)} {...props} />
}

export { Kbd, KbdGroup, kbdVariants, kbdGroupClassName, type KbdProps }
