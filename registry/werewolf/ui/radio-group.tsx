"use client"

import * as React from "react"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { composeRefs, useAgentChoice } from "@/registry/werewolf/lib/agent-control"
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
    variant: {
      default: "",
      // Tiles sit closer than plain options: each tile carries its own padding.
      card: "gap-sm",
    },
  },
  defaultVariants: {
    orientation: "vertical",
    variant: "default",
  },
})

const radioGroupVariants = (...args: Parameters<typeof radioGroupCva>) => cn(radioGroupCva(...args))

// The circle shares Checkbox's states: raised with a light edge when off, the accent to the edge when picked.
// The dot is the indicator's ::after in currentColor, so it takes the root's icon color: on-accent when picked,
// disabled when disabled. A bg- class can't take an icon token.
const radioGroupItemClassName = [
  "relative inline-flex size-4 shrink-0 items-center justify-center",
  "rounded-full border border-border-strong bg-background-raised shadow-low text-icon-on-accent",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:border-border-control hover:overlay-hover active:overlay-pressed",
  "aria-invalid:border-border-danger",
  "aria-checked:border-transparent aria-checked:bg-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:text-icon-disabled",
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

// A card option is a tile around the circle, label and description. The label's ::after covers the tile, so a press
// anywhere on it picks the option. The picked tile rises (raised fill, low shadow) and its edge becomes a 2px accent
// ring, so it stands out by more than the filled circle.
const radioGroupCardClassName = [
  "relative min-w-0 rounded-container p-md ring-1 ring-border",
  "transition-control duration-fast ease-standard hover:overlay-hover",
  "[&_label]:cursor-pointer [&_label]:after:absolute [&_label]:after:inset-0",
  "has-aria-checked:bg-background-raised has-aria-checked:shadow-low has-aria-checked:ring-2 has-aria-checked:ring-accent",
  "has-disabled:pointer-events-none",
  "in-data-[orientation=horizontal]:flex-1",
].join(" ")

type RadioGroupProps = Omit<React.ComponentProps<typeof RadioGroupPrimitive.Root>, "orientation"> &
  VariantProps<typeof radioGroupCva> &
  GroupName

type RadioGroupVariant = NonNullable<VariantProps<typeof radioGroupCva>["variant"]>

// A disabled group dims every option's label, not only the circles the primitive disables. The variant tells each
// option whether to draw itself as a card.
const RadioGroupContext = React.createContext<{ disabled: boolean; variant: RadioGroupVariant }>({ disabled: false, variant: "default" })

function RadioGroup({ className, orientation = "vertical", variant = "default", disabled = false, ref, ...props }: RadioGroupProps) {
  const groupRef = React.useRef<HTMLDivElement>(null)
  const setRefs = React.useMemo(() => composeRefs(groupRef, ref), [ref])
  useAgentChoice(groupRef, {
    kind: "radiogroup",
    option: '[role="radio"]',
    selected: (element) => element.getAttribute("aria-checked") === "true",
    valueOf: (element) => (element as HTMLButtonElement).value,
  })
  const context = React.useMemo(() => ({ disabled, variant: variant ?? "default" }), [disabled, variant])
  return (
    <RadioGroupContext.Provider value={context}>
      <RadioGroupPrimitive.Root
        ref={setRefs}
        data-slot="radio-group"
        data-variant={variant}
        orientation={orientation ?? undefined}
        disabled={disabled}
        className={cn(radioGroupVariants({ orientation, variant }), className)}
        {...props}
      />
    </RadioGroupContext.Provider>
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
  const { disabled: groupDisabled, variant } = React.useContext(RadioGroupContext)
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
      className={cn(variant === "card" && radioGroupCardClassName, className)}
    >
      {item}
    </LabelRow>
  )
}

export {
  RadioGroup,
  RadioGroupItem,
  radioGroupCardClassName,
  radioGroupVariants,
  radioGroupItemClassName,
  radioGroupIndicatorClassName,
  type RadioGroupProps,
  type RadioGroupItemProps,
}
