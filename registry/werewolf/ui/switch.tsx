"use client"

import * as React from "react"
import * as SwitchPrimitive from "@radix-ui/react-switch"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { composeRefs, useAgentToggle } from "@/registry/werewolf/lib/agent-control"
import { LabelRow } from "@/registry/werewolf/ui/label"

// Token bindings mirror components/switch.spec.json. A track with a thumb that slides to the end when on. Off: the
// soft gray fill inside a light border-strong edge that steps up to border-control on hover, like Checkbox; on: the accent. The track is recessed (shadow-inset)
// and the thumb is a raised knob (a low shadow) in both states. Disabled flattens the thumb to the track's icon-disabled color.
const switchCva = cva(
  [
    "relative inline-flex shrink-0 items-center",
    "rounded-full border border-transparent bg-background-track shadow-inset",
    // Hit area: a transparent ::before, never shorter than size-target-min (24px on mouse, 44px on touch).
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
    "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
    "outline-hidden focus-visible:focus-ring",
    "hover:overlay-hover active:overlay-pressed",
    "aria-invalid:border-border-danger",
    "aria-checked:border-transparent aria-checked:hover:border-transparent aria-checked:surface-heat-track aria-checked:inset-shadow-none aria-checked:glow-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
    "aria-checked:aria-invalid:border-border-danger",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:bg-none disabled:shadow-none disabled:text-icon-disabled",
    "aria-checked:disabled:bg-background-disabled aria-checked:disabled:bg-none aria-checked:disabled:shadow-none",
  ],
  {
    variants: {
      // Sizes come from the element scale, so they follow touch like Button: the track is as wide as size-element-*
      // and as tall as half of it plus the two borders, so the inside of the track is 2:1. On mouse: md 32 by 18,
      // lg 36 by 20 and xl 44 by 24; on touch md is 36 by 20, lg 44 by 24 and xl 48 by 26. lg is the default.
      size: {
        md: "w-element-md h-[calc(var(--size-element-md)/2+2*var(--border-width))]",
        lg: "w-element-lg h-[calc(var(--size-element-lg)/2+2*var(--border-width))]",
        xl: "w-element-xl h-[calc(var(--size-element-xl)/2+2*var(--border-width))]",
      },
    },
    defaultVariants: {
      size: "lg",
    },
  }
)

const switchVariants = (...args: Parameters<typeof switchCva>) => cn(switchCva(...args))

// The thumb keeps half of spacing-xs (2px) from the inside edge all round: it is the inside height minus spacing-xs,
// starts half of spacing-xs in, and travels the track's width minus its height when on. Slides on transform only, and
// not at all under prefers-reduced-motion. In a right-to-left page it starts at the right and travels left.
const switchThumbCva = cva(
  [
    "pointer-events-none block rounded-full bg-current text-text-tertiary shadow-low data-[state=checked]:bg-background-knob data-[state=checked]:shadow-med data-disabled:bg-current data-disabled:text-icon-disabled data-disabled:shadow-none motion-safe:transition-[transform,background-color] motion-safe:duration-tactile motion-safe:ease-tactile",
    "translate-x-[calc(var(--spacing-xs)/2)] rtl:-translate-x-[calc(var(--spacing-xs)/2)]",
  ],
  {
    variants: {
      size: {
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
      size: "lg",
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
  size = "lg",
  label,
  description,
  requiredText,
  id: idProp,
  "aria-describedby": describedBy,
  ref,
  ...props
}: SwitchProps) {
  const trackRef = React.useRef<HTMLButtonElement>(null)
  const setRefs = React.useMemo(() => composeRefs(trackRef, ref), [ref])
  useAgentToggle(trackRef, { kind: "switch" })
  const generatedId = React.useId()
  const descriptionId = React.useId()
  const id = idProp ?? (label ? generatedId : undefined)
  const track = (
    <SwitchPrimitive.Root
      ref={setRefs}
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
      size={size === "xl" ? "lg" : (size ?? "lg")}
      className={className}
    >
      {track}
    </LabelRow>
  )
}

export { Switch, switchVariants, switchThumbVariants, type SwitchProps }
