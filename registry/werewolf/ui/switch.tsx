"use client"

import * as React from "react"
import * as SwitchPrimitive from "@radix-ui/react-switch"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { LabelRow } from "@/registry/werewolf/ui/label"

// Token bindings mirror components/switch.spec.json. A track with a thumb that slides to the end when on. Off: the
// gray solid, which holds 3:1 on page and surface in both modes; on: the accent. The track is recessed (shadow-inset)
// and the thumb is a raised knob (bevel-raised and a low shadow) in both states. Disabled, the thumb is bg-current and takes the track's icon-disabled color, since a bg- class
// can't take an icon token.
const switchCva = cva(
  [
    "relative inline-flex shrink-0 items-center",
    "rounded-full border border-transparent bg-gray shadow-inset",
    // Hit area: a transparent ::before, never shorter than size-target-min (24px on mouse, 44px on touch).
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
    "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "hover:overlay-hover active:overlay-pressed",
    "aria-invalid:border-border-danger",
    "aria-checked:bg-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:text-icon-disabled",
    "aria-checked:disabled:bg-background-disabled",
  ],
  {
    variants: {
      // Sizes come from the element scale, so they follow touch like Button: the track is as wide as size-element-*
      // and as tall as half of it plus the two borders, so the inside of the track is 2:1. On mouse: sm 28 by 16,
      // md 32 by 18, lg 36 by 20, xl 44 by 24; on touch md is 36 by 20, lg 44 by 24 and xl 48 by 26, sm keeps its
      // look and relies on the hit area.
      size: {
        sm: "w-element-sm h-[calc(var(--size-element-sm)/2+2*var(--border-width))]",
        md: "w-element-md h-[calc(var(--size-element-md)/2+2*var(--border-width))]",
        lg: "w-element-lg h-[calc(var(--size-element-lg)/2+2*var(--border-width))]",
        xl: "w-element-xl h-[calc(var(--size-element-xl)/2+2*var(--border-width))]",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

const switchVariants = (...args: Parameters<typeof switchCva>) => cn(switchCva(...args))

// The thumb keeps half of spacing-xs (2px) from the inside edge all round: it is the inside height minus spacing-xs,
// starts half of spacing-xs in, and travels the track's width minus its height when on. Slides on transform only, and
// not at all under prefers-reduced-motion. In a right-to-left page it starts at the right and travels left.
const switchThumbCva = cva(
  [
    "pointer-events-none block rounded-full bg-background-raised bevel-raised shadow-low data-disabled:bg-current data-disabled:bg-none data-disabled:shadow-none data-disabled:inset-shadow-none motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard",
    "translate-x-[calc(var(--spacing-xs)/2)] rtl:-translate-x-[calc(var(--spacing-xs)/2)]",
  ],
  {
    variants: {
      size: {
        sm: [
          "size-[calc(var(--size-element-sm)/2-var(--spacing-xs))]",
          "data-[state=checked]:translate-x-[calc(var(--size-element-sm)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
          "rtl:data-[state=checked]:-translate-x-[calc(var(--size-element-sm)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
        ],
        md: [
          "size-[calc(var(--size-element-md)/2-var(--spacing-xs))]",
          "data-[state=checked]:translate-x-[calc(var(--size-element-md)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
          "rtl:data-[state=checked]:-translate-x-[calc(var(--size-element-md)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
        ],
        lg: [
          "size-[calc(var(--size-element-lg)/2-var(--spacing-xs))]",
          "data-[state=checked]:translate-x-[calc(var(--size-element-lg)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
          "rtl:data-[state=checked]:-translate-x-[calc(var(--size-element-lg)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
        ],
        xl: [
          "size-[calc(var(--size-element-xl)/2-var(--spacing-xs))]",
          "data-[state=checked]:translate-x-[calc(var(--size-element-xl)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
          "rtl:data-[state=checked]:-translate-x-[calc(var(--size-element-xl)/2-2*var(--border-width)+var(--spacing-xs)/2)]",
        ],
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

const switchThumbVariants = (...args: Parameters<typeof switchThumbCva>) => cn(switchThumbCva(...args))

// A description is a second line under the label, so it comes only with one.
type SwitchProps = React.ComponentProps<typeof SwitchPrimitive.Root> &
  VariantProps<typeof switchCva> &
  (
    | { label?: undefined; description?: undefined; requiredText?: undefined }
    | {
        /** The visible name, after the switch. A press on it toggles the switch. */
        label: React.ReactNode
        /** A second line under the label, linked to the switch with aria-describedby. */
        description?: React.ReactNode
        /** The Required note shown with required, for a page in another language. Default "Required". */
        requiredText?: React.ReactNode
      }
  )

function Switch({
  className,
  size = "md",
  label,
  description,
  requiredText,
  id: idProp,
  "aria-describedby": describedBy,
  ...props
}: SwitchProps) {
  const generatedId = React.useId()
  const descriptionId = React.useId()
  const id = idProp ?? (label ? generatedId : undefined)
  const track = (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      id={id}
      aria-describedby={[describedBy, description ? descriptionId : undefined].filter(Boolean).join(" ") || undefined}
      className={cn(switchVariants({ size }), !label && className)}
      {...props}
    >
      <SwitchPrimitive.Thumb data-slot="switch-thumb" className={switchThumbVariants({ size })} />
    </SwitchPrimitive.Root>
  )
  if (!label) return track
  return (
    <LabelRow
      id={id!}
      label={label}
      description={description}
      descriptionId={descriptionId}
      required={props.required}
      requiredText={requiredText}
      disabled={props.disabled}
      // The label and description step 12, 13 and 14px for sm, md and lg; xl keeps the lg text (14px).
      size={size === "xl" ? "lg" : (size ?? "md")}
      className={className}
    >
      {track}
    </LabelRow>
  )
}

export { Switch, switchVariants, switchThumbVariants, type SwitchProps }
