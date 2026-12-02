import * as React from "react"
import { Slot, Slottable } from "@radix-ui/react-slot"
import { IconLoader2 } from "@tabler/icons-react"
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
    // A loading button is aria-disabled and aria-busy: it keeps its colors, so the disabled look skips aria-busy.
    "aria-disabled:not-aria-busy:pointer-events-none aria-disabled:not-aria-busy:border-transparent aria-disabled:not-aria-busy:bg-background-disabled aria-disabled:not-aria-busy:bg-none aria-disabled:not-aria-busy:shadow-none aria-disabled:not-aria-busy:inset-shadow-none aria-disabled:not-aria-busy:text-text-disabled aria-disabled:not-aria-busy:[&_svg]:text-icon-disabled",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ],
  {
    variants: {
      // Hover and pressed layer an overlay on the variant's own fill. Solids use the layer made for them:
      // the generic one barely shows on a near-white or near-black accent.
      variant: {
        solid: "bg-accent shadow-low text-text-on-accent [&_svg]:text-icon-on-accent pointer-fine:hover:overlay-hover-on-accent active:overlay-pressed-on-accent",
        // A raised key: the raised fill and low shadow inside a border-border edge. A ring outside the border would leave
        // a 1px gap above the dark mode's lit top edge and read as a double line.
        secondary: "border-border bg-background-raised shadow-low text-text-primary [&_svg]:text-icon-secondary pointer-fine:hover:overlay-hover active:overlay-pressed",
        // Agents guess this name first. Label and icon use the danger solid's own on-tokens
        // (4.53:1) and overlays, the only pairing allowed on color-danger.
        // A strong action that is not the main one: the muted accent fill with its own on-muted text.
        soft: "bg-accent-muted text-text-on-muted [&_svg]:text-text-on-muted pointer-fine:hover:overlay-hover active:overlay-pressed",
        // A text-only action inside running text: always underlined (text-accent equals text-primary in dark), no
        // fill, no height or padding of its own. The hit area still reaches size-target-min.
        link: "h-auto bg-transparent px-0 text-text-accent underline underline-offset-4 [&_svg]:text-icon-accent pointer-fine:hover:decoration-2 disabled:bg-transparent aria-disabled:bg-transparent",
        destructive: "bg-danger text-text-on-danger [&_svg]:text-icon-on-danger pointer-fine:hover:overlay-hover-on-danger active:overlay-pressed-on-danger",
        // Lighter destructive actions. The soft pair holds 4.5:1 in every state.
        "destructive-soft": "border-border-danger bg-background-danger text-text-danger [&_svg]:text-text-danger pointer-fine:hover:overlay-hover active:overlay-pressed",
        // No fill and no border until hover: toolbars, icon buttons, actions inside a card or row that would be noisy
        // as secondary. Quieter than secondary at rest: the label rises to primary on hover.
        ghost: "bg-transparent text-text-secondary [&_svg]:text-icon-secondary pointer-fine:hover:overlay-hover pointer-fine:hover:text-text-primary pointer-fine:hover:[&_svg]:text-icon-primary active:overlay-pressed",
        // Raised versions of solid and destructive: the same fill and on-colors under a sheen lit from above, with
        // inner edges and a med shadow that drops to low when pressed. The gloss layers are solved per theme so the
        // label keeps 4.5:1 across the whole sheen, under hover and pressed too. border-0: the inner glows stop at the
        // padding box, so a transparent border would leave an unlit 1px line round the edge.
        glossy: "border-0 bg-accent gloss-on-accent shadow-med text-text-on-accent [&_svg]:text-icon-on-accent pointer-fine:hover:overlay-hover-on-accent active:overlay-pressed-on-accent active:shadow-low",
        "destructive-glossy": "border-0 bg-danger gloss-on-danger shadow-med text-text-on-danger [&_svg]:text-icon-on-danger pointer-fine:hover:overlay-hover-on-danger active:overlay-pressed-on-danger active:shadow-low",
      },
      // One step per element height: text 14px in sm, md and lg, 16px in xl; icons 16px up to lg, 20px in xl.
      // Icon sizes must match the size prop passed to the icon (DESIGN.md 9.1), because CSS width and
      // height override the icon's own attributes.
      size: {
        sm: "h-element-sm gap-xs px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        md: "h-element-md gap-sm px-md text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        lg: "h-element-lg gap-sm px-lg text-sm [&_svg:not([class*='size-'])]:size-icon-md",
        xl: "h-element-xl gap-sm px-xl text-md [&_svg:not([class*='size-'])]:size-icon-lg",
      },
      // Square: as wide as the size makes it tall, the icon centered.
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
      // A true circle for an icon-only button. rounded-full is not a radius step, so the corner-shape smoothing rule
      // in tailwind.css never applies to it, and the focus ring and overlays follow the same circle.
      shape: {
        default: "",
        circle: "rounded-full",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    // A link sits in running text: it takes the text size and line around it, not a control height.
    compoundVariants: [
      { variant: "link", size: ["sm", "md", "lg", "xl"], className: "h-auto px-0" },
    ],
    defaultVariants: {
      variant: "solid",
      size: "md",
      iconOnly: false,
      shape: "default",
      fullWidth: false,
    },
  }
)

// One Tabler icon per side, sized by the button (16px up to lg, 20px in xl). Spinner sizes follow the icon.
const SPINNER_SIZE = { sm: 16, md: 16, lg: 16, xl: 20 } as const

// The gap between a mark and its label inside the label cell, the same step as the root's gap for each size, and the
// space the spinner takes, so the loading label's measure matches what is drawn.
const LABEL_GAP = { sm: "gap-xs", md: "gap-sm", lg: "gap-sm", xl: "gap-sm" } as const
const SPINNER_BOX = { sm: "size-icon-md", md: "size-icon-md", lg: "size-icon-md", xl: "size-icon-lg" } as const

// The same Tabler IconLoader2 as Input's spinner. It takes the label color and holds still under reduced motion. It
// is decorative: aria-busy on the button carries the wait, and the button keeps its own name. `paused` keeps a
// spinner that stays mounted (fading out with its label) at its angle instead of snapping back to the start.
function ButtonSpinner({ size, paused = false }: { size: number; paused?: boolean }) {
  return (
    <IconLoader2
      data-slot="button-spinner"
      size={size}
      aria-hidden="true"
      className={cn("shrink-0 motion-safe:animate-spin", paused && "[animation-play-state:paused]")}
    />
  )
}

// An icon-only button has no visible text, so it must carry its name in aria-label.
type ButtonProps = React.ComponentProps<"button"> &
  Omit<VariantProps<typeof buttonVariants>, "iconOnly" | "shape" | "fullWidth"> & {
    asChild?: boolean
    /** Fills the width of its container. */
    fullWidth?: boolean
    /** Icon before the label: the way to write a button icon, so loading can swap it for the spinner. */
    leadingIcon?: React.ReactNode
    /** Icon after the label, such as an arrow or a caret. */
    trailingIcon?: React.ReactNode
    /** Work in progress: a spinner takes the leading icon's place, presses are ignored, colors stay. Ignored with asChild. */
    loading?: boolean
    /** Label while loading, such as "Saving". It is also the accessible name. Without it the label and name stay. */
    loadingText?: string
  } & (
    // shape="circle" exists only on the icon-only branch, so a labelled circle does not type-check.
    | { iconOnly?: false; shape?: "default" }
    | {
        iconOnly: true
        "aria-label": string
        /** circle: a true circle (radius-full, no corner smoothing) for an icon in a bar. Only with iconOnly. */
        shape?: "default" | "circle"
      }
  )

function Button({
  className,
  variant = "solid",
  size = "md",
  iconOnly = false,
  shape: shapeProp = "default",
  fullWidth = false,
  asChild = false,
  leadingIcon,
  trailingIcon,
  loading: loadingProp = false,
  loadingText,
  type,
  children,
  onClick,
  ...props
}: ButtonProps) {
  const s = size ?? "md"
  // Because loading needs a real button, the prop is ignored with asChild and development builds warn.
  if (asChild && loadingProp && process.env.NODE_ENV !== "production") {
    console.warn("The Button loading prop is not supported with asChild and is ignored.")
  }
  const loading = loadingProp && !asChild
  // A labelled Button keeps its radius-element corner. Untyped callers get an error in development, not a capsule.
  if (shapeProp === "circle" && !iconOnly && process.env.NODE_ENV !== "production") {
    console.error('The Button shape "circle" needs iconOnly. A labelled Button keeps its corner and ignores the shape.')
  }
  const shape = iconOnly ? shapeProp : "default"
  const spinner = loading ? <ButtonSpinner size={SPINNER_SIZE[s]} /> : null
  // Without a leading icon (or on an icon-only button) the spinner sits over the label drawn in transparent text, so
  // the width holds. Transparent text (not invisible) keeps the label in the accessibility tree, so the name stays.
  const overlaySpinner = loading && (iconOnly || !leadingIcon) && !loadingText
  // With loadingText both labels stay mounted and cross-fade in place (DESIGN.md 11, text and marks change in place):
  // the idle label carries the leading icon and the loading label the spinner, both start at the cell's start, so the
  // icon turns into the spinner on the same spot. The cell's width is the idle label's box plus a measure of the
  // loading label, each running between 0 and its content on the same clock as the fade, so the button and its
  // neighbours slide to the new width instead of jumping (one shared grid cell would always be as wide as the longer
  // label). The measure is an invisible copy of the loadingText string; children are never copied. Width runs to auto
  // because interpolate-size allows it. Without it, and under reduced motion, the width changes in one step and the
  // labels still cross-fade. The visible text is the accessible name: the hidden label is aria-hidden.
  const crossFade = Boolean(loadingText) && !asChild && !iconOnly
  const gap = LABEL_GAP[s]
  const content = crossFade ? (
    <>
      <span data-slot="button-labels" className="relative flex items-center overflow-x-clip [interpolate-size:allow-keywords]">
        {/* min-w-0: a flex item would otherwise stop at its content while the width moves. */}
        <span
          data-slot="button-label"
          aria-hidden={loading || undefined}
          className={cn(
            "flex min-w-0 items-center transition-[width,opacity] duration-fast ease-standard motion-reduce:transition-opacity",
            loading && "w-0 opacity-0"
          )}
        >
          <span className={cn("inline-flex shrink-0 items-center", gap)}>
            {leadingIcon}
            {children}
          </span>
        </span>
        <span
          data-slot="button-loading-measure"
          aria-hidden="true"
          className={cn(
            "invisible flex min-w-0 transition-[width] duration-fast ease-standard motion-reduce:transition-none",
            !loading && "w-0"
          )}
        >
          <span className={cn("inline-flex shrink-0 items-center", gap)}>
            <span className={cn("shrink-0", SPINNER_BOX[s])} />
            {loadingText}
          </span>
        </span>
        <span
          data-slot="button-loading-label"
          aria-hidden={!loading || undefined}
          className={cn(
            "absolute inset-y-0 start-0 flex items-center transition-opacity duration-fast ease-standard",
            gap,
            !loading && "opacity-0"
          )}
        >
          <ButtonSpinner size={SPINNER_SIZE[s]} paused={!loading} />
          {loadingText}
        </span>
      </span>
      {trailingIcon}
    </>
  ) : (
    <>
      {loading && !overlaySpinner ? spinner : leadingIcon}
      {overlaySpinner ? (
        <>
          <span className="contents text-transparent [&_svg]:opacity-0">{children}</span>
          <span data-slot="button-loading" aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            {spinner}
          </span>
        </>
      ) : null}
      {!overlaySpinner && (loading && loadingText ? loadingText : children)}
      {trailingIcon}
    </>
  )

  const rootProps = {
    "data-slot": "button",
    "data-variant": variant,
    "data-size": s,
    "data-icon-only": iconOnly || undefined,
    "data-shape": shape === "circle" ? shape : undefined,
    "data-loading": loading || undefined,
    // Loading is aria-disabled, not disabled: focus stays and the button stays in the tab order, and it keeps its
    // colors with a progress cursor. No click handler is attached while loading, and the button is forced to type button,
    // because a press, Enter or Space must neither run the action again nor submit the form.
    // No JS guard, so Button needs no "use client" and still renders in Server Components.
    "aria-busy": loading || undefined,
    "aria-disabled": loading || undefined,
    // A plain <button> defaults to type="button" so it never submits a form by accident.
    type: asChild ? type : loading ? "button" : (type ?? "button"),
    className: cn(buttonVariants({ variant, size: s, iconOnly, shape, fullWidth }), loading && "cursor-progress", className),
    ...props,
    onClick: loading ? undefined : onClick,
  }

  // With asChild the child element is the root and the icons go inside it.
  if (asChild) {
    const lead = leadingIcon
    if (!lead && !trailingIcon) return <Slot {...rootProps}>{children}</Slot>
    return (
      <Slot {...rootProps}>
        {lead}
        <Slottable>{children}</Slottable>
        {trailingIcon}
      </Slot>
    )
  }

  return <button {...rootProps}>{content}</button>
}

export { Button, buttonVariants, type ButtonProps }
