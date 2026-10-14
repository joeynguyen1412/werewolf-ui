"use client"

import * as React from "react"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { LabelRow } from "@/registry/werewolf/ui/label"

// Token bindings mirror components/radio-group.spec.json. One choice out of a few, each a 16px circle. The group is
// one tab stop and arrow keys move the choice.
const radioGroupCva = cva("min-w-0", {
  variants: {
    orientation: {
      // Options with a description need more room between them than label to description (gap-xs).
      vertical: "flex flex-col gap-md",
      horizontal: "flex flex-row flex-wrap gap-x-lg gap-y-md",
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
})

const radioGroupVariants = (...args: Parameters<typeof radioGroupCva>) => cn(radioGroupCva(...args))

// The circle shares Checkbox's states: sunken with the control border when off, the accent to the edge when picked.
// The dot is the indicator's ::after in currentColor, so it takes the root's icon color: on-accent when picked,
// disabled when disabled. A bg- class can't take an icon token.
const radioGroupItemClassName = [
  "relative inline-flex size-4 shrink-0 items-center justify-center",
  "rounded-full border border-border-control bg-background-sunken text-icon-on-accent",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
  "aria-invalid:border-border-danger",
  "aria-checked:border-transparent aria-checked:bg-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:text-icon-disabled",
  "aria-checked:disabled:bg-background-disabled",
].join(" ")

// The dot grows in from half size as the item is picked (fades in only, under reduced motion) and fades out when
// another item takes over.
const radioGroupIndicatorClassName = [
  "flex items-center justify-center after:block after:size-1.5 after:rounded-full after:bg-current",
  "transition-[opacity,scale] duration-fast ease-standard starting:opacity-0 motion-safe:starting:scale-50",
  "data-[state=unchecked]:animate-exit-fade",
].join(" ")

// A group must be named, by the visible heading over it (aria-labelledby) or by its own text (aria-label).
type GroupName =
  | {
      "aria-labelledby": string
    }
  | {
      "aria-label": string
    }

type RadioGroupProps = Omit<React.ComponentProps<typeof RadioGroupPrimitive.Root>, "orientation"> &
  VariantProps<typeof radioGroupCva> &
  GroupName

// A disabled group dims every option's label, not only the circles the primitive disables.
const RadioGroupDisabled = React.createContext(false)

function RadioGroup({ className, orientation = "vertical", disabled = false, ...props }: RadioGroupProps) {
  return (
    <RadioGroupDisabled.Provider value={disabled}>
      <RadioGroupPrimitive.Root
        data-slot="radio-group"
        orientation={orientation ?? undefined}
        disabled={disabled}
        className={cn(radioGroupVariants({ orientation }), className)}
        {...props}
      />
    </RadioGroupDisabled.Provider>
  )
}

// A description is a second line under the label, so it comes only with one.
type RadioGroupItemProps = React.ComponentProps<typeof RadioGroupPrimitive.Item> &
  (
    | { label?: undefined; description?: undefined }
    | {
        /** The visible name, after the circle. A press on it picks this option. */
        label: React.ReactNode
        /** A second line under the label, linked to the option with aria-describedby. */
        description?: React.ReactNode
      }
  )

function RadioGroupItem({
  className,
  label,
  description,
  id: idProp,
  "aria-describedby": describedBy,
  ...props
}: RadioGroupItemProps) {
  const generatedId = React.useId()
  const descriptionId = React.useId()
  const groupDisabled = React.useContext(RadioGroupDisabled)
  const id = idProp ?? (label ? generatedId : undefined)
  const item = (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      id={id}
      aria-describedby={[describedBy, description ? descriptionId : undefined].filter(Boolean).join(" ") || undefined}
      className={cn(radioGroupItemClassName, !label && className)}
      {...props}
    >
      <RadioGroupPrimitive.Indicator data-slot="radio-group-indicator" className={radioGroupIndicatorClassName} />
    </RadioGroupPrimitive.Item>
  )
  if (!label) return item
  return (
    <LabelRow
      id={id!}
      label={label}
      description={description}
      descriptionId={descriptionId}
      disabled={groupDisabled || props.disabled}
      className={className}
    >
      {item}
    </LabelRow>
  )
}

export { RadioGroup, RadioGroupItem, radioGroupVariants, radioGroupItemClassName, radioGroupIndicatorClassName, type RadioGroupProps, type RadioGroupItemProps }
