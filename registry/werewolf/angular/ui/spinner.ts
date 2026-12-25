import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core"
import IconLoader2 from "@tabler/icons-angular/icons/IconLoader2"
import { cva, type VariantProps } from "class-variance-authority"

import { Icon } from "@/registry/werewolf/angular/lib/icon"
import { Part, Rest } from "@/registry/werewolf/angular/lib/part"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/spinner.spec.json. An arc that turns while work runs, in an icon color, with its
// name in visually hidden text. It holds still under prefers-reduced-motion; the name still says what is happening.
const spinnerCva = cva("inline-flex shrink-0 items-center justify-center", {
  variants: {
    tone: {
      secondary: "text-icon-secondary",
      accent: "text-icon-accent",
      // No color of its own: it takes the text color around it, such as a label on any Button variant.
      current: "",
    },
    size: {
      sm: "h-icon-md w-icon-md",
      md: "h-icon-lg w-icon-lg",
      lg: "size-6",
    },
  },
  defaultVariants: {
    tone: "secondary",
    size: "md",
  },
})

export const spinnerVariants = (...args: Parameters<typeof spinnerCva>) => cn(spinnerCva(...args))

// 16px with sm and md controls, 20px in lg ones and navigation, 24px on its own in a loading region.
export const SPINNER_ICON_SIZE = { sm: 16, md: 20, lg: 24 } as const

@Component({
  selector: "ww-spinner",
  imports: [Icon, Rest],
  template: `
    <span data-slot="spinner" role="status" [attr.data-size]="size()" [class]="classes()" [wwRest]="rest">
      <svg [wwIcon]="IconLoader2" [size]="SPINNER_ICON_SIZE[size()]" aria-hidden="true" class="motion-safe:animate-spin"></svg>
      <span class="sr-only">{{ label() }}</span>
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Spinner extends Part {
  readonly tone = input<NonNullable<VariantProps<typeof spinnerCva>["tone"]>>("secondary")
  readonly size = input<NonNullable<VariantProps<typeof spinnerCva>["size"]>>("md")
  /** What is loading, read by screen readers and never shown: "Loading comments". */
  readonly label = input("Loading")

  protected readonly IconLoader2 = IconLoader2
  protected readonly SPINNER_ICON_SIZE = SPINNER_ICON_SIZE
  protected readonly classes = computed(() => cn(spinnerVariants({ tone: this.tone(), size: this.size() }), this.class()))
}
