import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

const kbdVariants = cva(
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap align-middle rounded-inner border border-border bg-background-raised shadow-low px-xs font-sans text-xs font-medium leading-none text-text-secondary",
  {
    variants: {
      size: {
        sm: "h-inline-xs min-w-inline-xs",
        md: "h-inline-sm min-w-inline-sm",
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
