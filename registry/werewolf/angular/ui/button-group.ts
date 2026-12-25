import { Directive, booleanAttribute, input } from "@angular/core"
import { cva } from "class-variance-authority"

import { StyledPart } from "@/registry/werewolf/angular/lib/part"
import { BUTTON_GROUP, type ButtonSize, type ButtonVariant } from "@/registry/werewolf/angular/ui/button"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/button-group.spec.json. The group draws no fill of its own: the Buttons inside
// keep their fill, border and motion, and the group only joins them (attached) or spaces them out.
export const buttonGroupVariants = cva(
  // isolate: the z-sticky that lifts a focused Button over its neighbours stays inside the group.
  // rounded-element: the group shadow follows the outer corners of the joined Buttons.
  "group/buttongroup relative isolate inline-flex w-fit rounded-element [&>*:focus-visible]:z-sticky",
  {
    variants: {
      orientation: {
        horizontal: "flex-row items-center",
        vertical: "flex-col items-stretch",
      },
      // Attached: the Buttons touch. Only the outer corners stay round, and neighbouring borders collapse into one
      // line (the compound variants below). Not attached: a roomy spacing-sm gap between them.
      attached: {
        true: "",
        false: "gap-sm",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    compoundVariants: [
      {
        orientation: "horizontal",
        attached: true,
        className: "[&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none [&>*:not(:last-child)]:border-e-0",
      },
      {
        orientation: "vertical",
        attached: true,
        className: "[&>*:not(:first-child)]:rounded-t-none [&>*:not(:last-child)]:rounded-b-none [&>*:not(:last-child)]:border-b-0",
      },
      // One shadow for the whole block: each Button drops its own (a shadow per Button would fall on its neighbour),
      // and the group draws the shadow of its variant around the joined shape.
      {
        attached: true,
        className: "[&>[data-slot]]:shadow-none [&>[data-slot]]:active:shadow-none",
      },
      // A full-width row shares the width between its Buttons.
      { orientation: "horizontal", fullWidth: true, className: "[&>[data-slot=button]]:flex-1" },
    ],
    defaultVariants: {
      orientation: "horizontal",
      attached: true,
      fullWidth: false,
    },
  }
)

// The shadow an attached group draws for the variant whose Buttons have one: the same step the Button uses.
export const GROUP_SHADOW: Partial<Record<ButtonVariant, string>> = {
  solid: "shadow-low",
  secondary: "shadow-seat",
  glossy: "shadow-med",
  "destructive-glossy": "shadow-med",
}

// Secondary buttons use a transparent border so surface-seat lifts without an outline; when attached, draw a 1px
// divider seam between neighbours so adjacent keys stay distinct.
export const SECONDARY_SEAM: Record<"horizontal" | "vertical", string> = {
  horizontal: "[&>[data-slot=button]:not(:first-child)]:border-s-border",
  vertical: "[&>[data-slot=button]:not(:first-child)]:border-t-border",
}

// A 1px line between two solid Buttons, which have no border of their own to show where one ends. It follows the
// group: a vertical line in a row, a horizontal line in a column. Attached secondary Buttons get SECONDARY_SEAM instead,
// so a separator between them draws a second line.
export const buttonGroupSeparatorClassName = cn(
  "shrink-0 self-stretch border-s border-border-strong",
  "group-data-[orientation=vertical]/buttongroup:border-s-0 group-data-[orientation=vertical]/buttongroup:border-t"
)

/** `<div wwButtonGroup aria-label="View"><button wwButton>Day</button>…</div>`. `size` and `variant` reach the Buttons inside. */
@Directive({
  selector: "[wwButtonGroup]",
  providers: [{ provide: BUTTON_GROUP, useExisting: ButtonGroup }],
  host: {
    "data-slot": "button-group",
    role: "group",
    "[attr.data-orientation]": "orientation()",
    "[attr.data-attached]": "attached() || null",
    "[attr.data-size]": "size()",
    "[attr.data-variant]": "variant()",
  },
})
export class ButtonGroup extends StyledPart {
  /** Row or column. */
  readonly orientation = input<"horizontal" | "vertical">("horizontal")
  /** Joins the Buttons into one block with shared edges. false spaces them out instead. */
  readonly attached = input(true, { transform: booleanAttribute })
  /** The size of every Button in the group. A Button that sets its own size keeps it. */
  readonly size = input<ButtonSize>("lg")
  /** The variant of every Button in the group. A Button that sets its own variant keeps it. */
  readonly variant = input<ButtonVariant>("secondary")
  /** Fills the width of its container; in a row the Buttons share it equally. */
  readonly fullWidth = input(false, { transform: booleanAttribute })

  protected readonly base = () => {
    const [orientation, attached, variant] = [this.orientation(), this.attached(), this.variant()]
    return [buttonGroupVariants({ orientation, attached, fullWidth: this.fullWidth() }), attached && GROUP_SHADOW[variant], attached && variant === "secondary" && SECONDARY_SEAM[orientation]]
  }
}

/** Decorative: the Buttons around it carry their own names, so screen readers skip the line. */
@Directive({ selector: "[wwButtonGroupSeparator]", host: { "data-slot": "button-group-separator", role: "none", "aria-hidden": "true" } })
export class ButtonGroupSeparator extends StyledPart {
  protected readonly base = buttonGroupSeparatorClassName
}
