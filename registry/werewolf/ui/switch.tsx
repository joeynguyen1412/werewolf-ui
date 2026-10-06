"use client"

import * as React from "react"
import * as SwitchPrimitive from "@radix-ui/react-switch"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { LabelRow } from "@/registry/werewolf/ui/label"

// Token bindings mirror components/switch.spec.json. A track with a thumb that slides to the end when on. Off: the
// control border on the sunken fill; on: the accent. The thumb is bg-current, so it takes the track's icon color:
// secondary on the sunken fill, on-accent on the accent, disabled when disabled. A bg- class can't take an icon token.
const switchCva = cva(
  [
    "relative inline-flex shrink-0 items-center",
    "rounded-full border border-border-control bg-background-sunken text-icon-secondary",
    // Hit area: a transparent ::before, never shorter than size-target-min (24px on mouse, 44px on touch).
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[background-color,border-color,color] duration-fast ease-standard",
    "outline-hidden focus-visible:focus-ring",
    "hover:overlay-hover active:overlay-pressed",
    "aria-invalid:border-border-danger",
    "aria-checked:border-transparent aria-checked:bg-accent aria-checked:text-icon-on-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
    "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:text-icon-disabled",
    "aria-checked:disabled:bg-background-disabled aria-checked:disabled:text-icon-disabled",
  ],
  {
    variants: {
      // Width and height include the 1px border; the thumb keeps 2px from the inner edge at both ends.
      size: {
        sm: "h-4 w-7",
        md: "h-5 w-9",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

const switchVariants = (...args: Parameters<typeof switchCva>) => cn(switchCva(...args))

// Slides on transform only, and not at all under prefers-reduced-motion.
const switchThumbCva = cva(
  "pointer-events-none block translate-x-0.5 rounded-full bg-current motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard",
  {
    variants: {
      size: {
        sm: "size-2.5 data-[state=checked]:translate-x-3.5",
        md: "size-3.5 data-[state=checked]:translate-x-4.5",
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
    | { label?: undefined; description?: undefined }
    | {
        /** The visible name, after the switch. A press on it toggles the switch. */
        label: React.ReactNode
        /** A second line under the label, linked to the switch with aria-describedby. */
        description?: React.ReactNode
      }
  )

function Switch({
  className,
  size = "md",
  label,
  description,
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
      disabled={props.disabled}
      className={className}
    >
      {track}
    </LabelRow>
  )
}

export { Switch, switchVariants, switchThumbVariants, type SwitchProps }
