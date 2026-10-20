import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/button.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
const buttonVariants = cva(
  [
    "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap select-none",
    "rounded-element border border-transparent font-sans font-medium",
    // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch),
    // so sm stays 28px tall but is still a 44px target for a finger.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
    // box-shadow: a glossy button settles from shadow-med to shadow-low when pressed.
    "transition-control duration-fast ease-standard",
    // Press feedback: shrink to scale-pressed, unless the user asked for reduced motion.
    "motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    // Disabled is flat on every variant: bg-none drops the gloss sheen, the shadow classes its drop shadow and edges.
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:bg-none disabled:shadow-none disabled:inset-shadow-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
    "aria-disabled:pointer-events-none aria-disabled:border-transparent aria-disabled:bg-background-disabled aria-disabled:bg-none aria-disabled:shadow-none aria-disabled:inset-shadow-none aria-disabled:text-text-disabled aria-disabled:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      // Hover and pressed layer an overlay on the variant's own fill. Solids use the layer made for them:
      // the generic one barely shows on a near-white or near-black accent.
      variant: {
        solid: "bg-accent shadow-low text-text-on-accent [&_svg]:text-icon-on-accent hover:overlay-hover-on-accent active:overlay-pressed-on-accent",
        // A raised key: the raised fill and low shadow inside a border-border edge. A ring outside the border would leave
        // a 1px gap above the dark mode's lit top edge and read as a double line.
        secondary: "border-border bg-background-raised shadow-low text-text-primary [&_svg]:text-icon-secondary hover:overlay-hover active:overlay-pressed",
        // Agents guess this name first. Label and icon use the danger solid's own on-tokens
        // (4.53:1) and overlays, the only pairing allowed on color-danger.
        destructive: "bg-danger text-text-on-danger [&_svg]:text-icon-on-danger hover:overlay-hover-on-danger active:overlay-pressed-on-danger",
        // Lighter destructive actions. The soft pair holds 4.5:1 in every state.
        "destructive-soft": "border-border-danger bg-background-danger text-text-danger [&_svg]:text-text-danger hover:overlay-hover active:overlay-pressed",
        // No fill and no border until hover: toolbars, icon buttons, actions inside a card or row that would be noisy
        // as secondary. Quieter than secondary at rest: the label rises to primary on hover.
        ghost: "bg-transparent text-text-secondary [&_svg]:text-icon-secondary hover:overlay-hover hover:text-text-primary hover:[&_svg]:text-icon-primary active:overlay-pressed",
        // Raised versions of solid and destructive: the same fill and on-colors under a sheen lit from above, with
        // inner edges and a med shadow that drops to low when pressed. The gloss layers are solved per theme so the
        // label keeps 4.5:1 across the whole sheen, under hover and pressed too.
        glossy: "bg-accent gloss-on-accent shadow-med text-text-on-accent [&_svg]:text-icon-on-accent hover:overlay-hover-on-accent active:overlay-pressed-on-accent active:shadow-low",
        "destructive-glossy": "bg-danger gloss-on-danger shadow-med text-text-on-danger [&_svg]:text-icon-on-danger hover:overlay-hover-on-danger active:overlay-pressed-on-danger active:shadow-low",
      },
      // One step per element height: text 14px in sm, md and lg, 16px in xl; icons 16px up to lg, 20px in xl.
      // Icon sizes must match the size prop passed to the icon (DESIGN.md 9.1), because CSS width and
      // height override the icon's own attributes.
      size: {
        sm: "h-element-sm gap-xs px-md text-sm [&_svg:not([class*='size-'])]:size-4",
        md: "h-element-md gap-sm px-md text-sm [&_svg:not([class*='size-'])]:size-4",
        lg: "h-element-lg gap-sm px-lg text-sm [&_svg:not([class*='size-'])]:size-4",
        xl: "h-element-xl gap-sm px-xl text-md [&_svg:not([class*='size-'])]:size-5",
      },
      // Square: as wide as the size makes it tall, the icon centered.
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
    },
    defaultVariants: {
      variant: "solid",
      size: "md",
      iconOnly: false,
    },
  }
)

// An icon-only button has no visible text, so it must carry its name in aria-label.
type ButtonProps = React.ComponentProps<"button"> &
  Omit<VariantProps<typeof buttonVariants>, "iconOnly"> & {
    asChild?: boolean
  } & (
    | { iconOnly?: false }
    | {
        iconOnly: true
        "aria-label": string
      }
  )

function Button({ className, variant = "solid", size = "md", iconOnly = false, asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-icon-only={iconOnly || undefined}
      // A plain <button> defaults to type="button" so it never submits a form by accident.
      type={asChild ? type : (type ?? "button")}
      className={cn(buttonVariants({ variant, size, iconOnly }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants, type ButtonProps }
