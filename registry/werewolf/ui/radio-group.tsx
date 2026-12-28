"use client"

import * as React from "react"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { cva, type VariantProps } from "class-variance-authority"

import { ProvidedDirection, useInheritedDirection } from "@/registry/werewolf/lib/direction"
import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/lib/presence"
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
      // Grouped sculpted obsidian/ceramic container: unselected rows stay open with no border; only the checked row fills with surface-picked.
      card: "gap-2xs rounded-shell border border-transparent bg-background-surface [--ring-offset-color:var(--color-background-surface)] p-sm shadow-panel",
    },
  },
  defaultVariants: {
    orientation: "vertical",
    variant: "default",
  },
})

const radioGroupVariants = (...args: Parameters<typeof radioGroupCva>) => cn(radioGroupCva(...args))

// A hollow ring (border-control, 3:1 on every background) with a lit dot when picked. Disabled rings and dots take the
// disabled pair, the dot through currentColor.
const radioGroupItemClassName = [
  "relative inline-flex size-6 shrink-0 items-center justify-center",
  "rounded-full border border-border-control bg-transparent",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
  "aria-invalid:border-border-danger aria-checked:border-border-control",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:text-icon-disabled",
  "aria-checked:disabled:bg-background-disabled",
].join(" ")

// The dot scales in on the tactile curve and fades out when another item takes over.
const radioGroupIndicatorClassName = [
  "block size-2.5 rounded-full bg-accent-hot glow-accent",
  "transition-[opacity,scale] duration-tactile ease-tactile not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:scale-50",
  "data-[state=unchecked]:animate-exit-fade",
  "data-disabled:bg-current data-disabled:shadow-none",
].join(" ")

// A group must be named, by the visible heading over it (aria-labelledby) or by its own text (aria-label).
type GroupName =
  | {
      "aria-labelledby": string
    }
  | {
      "aria-label": string
    }

// Unselected rows sit borderless and flush inside the grouped RadioGroup panel; only the picked row fills, with surface-picked.
const radioGroupCardClassName = [
  "relative min-w-0 rounded-[calc(var(--radius-shell)-var(--spacing-sm)-var(--border-width))] border border-transparent bg-transparent p-md",
  "transition-control duration-fast ease-standard hover:overlay-hover",
  "[&_label]:cursor-pointer [&_label]:after:absolute [&_label]:after:inset-0",
  "has-aria-checked:surface-picked",
  "has-disabled:pointer-events-none",
  "in-data-[orientation=horizontal]:flex-1",
].join(" ")

type RadioGroupProps = Omit<React.ComponentProps<typeof RadioGroupPrimitive.Root>, "orientation"> &
  VariantProps<typeof radioGroupCva> &
  GroupName

type RadioGroupVariant = NonNullable<VariantProps<typeof radioGroupCva>["variant"]>

// A disabled group dims every option's label, not only the circles the primitive disables. The variant tells each
// option whether to draw itself as a card.
const RadioGroupContext = React.createContext<{ disabled: boolean; variant: RadioGroupVariant; value?: string | null }>({
  disabled: false,
  variant: "default",
})

function RadioGroup({ className, orientation = "vertical", variant = "default", disabled = false, ref, onValueChange, dir, asChild, children, ...props }: RadioGroupProps) {
  const [inner, setInner] = React.useState(props.defaultValue)
  const value = props.value !== undefined ? props.value : inner
  const groupRef = React.useRef<HTMLDivElement>(null)
  const setRefs = React.useMemo(() => composeRefs(groupRef, ref), [ref])
  const child = asChild ? React.Children.only(children) as React.ReactElement<{ dir?: string }> : null
  const childDir = child?.props.dir
  const explicit = childDir === "ltr" || childDir === "rtl" ? childDir : dir
  const inherited = useInheritedDirection(groupRef, explicit)
  useAgentChoice(groupRef, {
    kind: "radiogroup",
    option: '[role="radio"]',
    selected: (element) => element.getAttribute("aria-checked") === "true",
    valueOf: (element) => (element as HTMLButtonElement).value,
  })
  const context = React.useMemo(() => ({ disabled, variant: variant ?? "default", value }), [disabled, variant, value])
  return (
    <RadioGroupContext.Provider value={context}>
      <RadioGroupPrimitive.Root asChild>
        <ProvidedDirection>
          {(provided) => {
            const own = explicit ?? provided
            return (
              <RadioGroupPrimitive.Root
                ref={setRefs}
                data-slot="radio-group"
                data-variant={variant}
                orientation={orientation ?? undefined}
                disabled={disabled}
                className={cn(radioGroupVariants({ orientation, variant }), className)}
                {...props}
                onValueChange={(next) => {
                  setInner(next)
                  onValueChange?.(next)
                }}
                dir={own ?? inherited}
                asChild
              >
                {child ? React.cloneElement(child, { dir: childDir ?? own }) : <div dir={own}>{children}</div>}
              </RadioGroupPrimitive.Root>
            )
          }}
        </ProvidedDirection>
      </RadioGroupPrimitive.Root>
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
  const { disabled: groupDisabled, variant, value: groupValue } = React.useContext(RadioGroupContext)
  const initial = useInitial(groupValue === props.value)
  const id = idProp ?? (label ? generatedId : undefined)
  const item = (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      id={id}
      aria-describedby={[describedBy, description ? descriptionId : undefined].filter(Boolean).join(" ") || undefined}
      className={cn(radioGroupItemClassName, !label && className)}
      {...props}
    >
      <RadioGroupPrimitive.Indicator data-slot="radio-group-indicator" data-initial={initial || undefined} className={radioGroupIndicatorClassName} />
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
