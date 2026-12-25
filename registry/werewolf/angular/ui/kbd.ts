import { Directive, input } from "@angular/core"
import { cva, type VariantProps } from "class-variance-authority"

import { StyledPart } from "@/registry/werewolf/angular/lib/part"

export const kbdVariants = cva(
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

export const kbdGroupClassName = "inline-flex items-center gap-xs"

@Directive({ selector: "kbd[wwKbd]", host: { "data-slot": "kbd", "[attr.data-size]": "size()" } })
export class Kbd extends StyledPart {
  readonly size = input<NonNullable<VariantProps<typeof kbdVariants>["size"]>>("md")
  protected readonly base = () => kbdVariants({ size: this.size() })
}

@Directive({ selector: "[wwKbdGroup]", host: { "data-slot": "kbd-group" } })
export class KbdGroup extends StyledPart {
  protected readonly base = kbdGroupClassName
}
