"use client"

import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { IconCheck, IconMinus } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/lib/presence"
import { composeRefs, useAgentToggle } from "@/registry/werewolf/lib/agent-control"
import { LabelRow } from "@/registry/werewolf/ui/label"

// Token bindings mirror components/checkbox.spec.json. A 16px box: raised with a light edge and low shadow when off, the
// accent with an on-accent check when on, a minus when partly on. Overlays layer on the fill, and a checked box takes
// the accent's own pair, so its states are joined with aria-checked (aria-checked:hover:) and outrank the plain ones.
const checkboxClassName = [
  // A 20px box in a 24px frame (m-2xs), so it lines up with the 24px RadioGroup ring.
  "relative inline-flex size-5 m-2xs shrink-0 items-center justify-center",
  "rounded-inner border border-border-control bg-background-sunken shadow-inset",
  // Hit area: a transparent ::before, never smaller than size-target-min (24px on mouse, 44px on touch).
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  // transition-control, not transition-colors: it fades the hover and pressed overlays, never the focus ring.
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:border-border-strong hover:overlay-hover active:overlay-pressed",
  "aria-invalid:border-border-danger",
  // On and partly on: the accent fill reaches the edge with a subtle ambient glow.
  "aria-checked:border-transparent aria-checked:bg-accent aria-checked:inset-shadow-none aria-checked:glow-accent aria-checked:hover:overlay-hover-on-accent aria-checked:active:overlay-pressed-on-accent",
  "aria-[checked=mixed]:border-transparent aria-[checked=mixed]:bg-accent aria-[checked=mixed]:inset-shadow-none aria-[checked=mixed]:glow-accent aria-[checked=mixed]:hover:overlay-hover-on-accent aria-[checked=mixed]:active:overlay-pressed-on-accent",
  "[&_svg]:pointer-events-none [&_svg]:text-icon-on-accent",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:shadow-none disabled:inset-shadow-none disabled:[&_svg]:text-icon-disabled",
  "aria-checked:disabled:bg-background-disabled aria-checked:disabled:shadow-none aria-[checked=mixed]:disabled:bg-background-disabled aria-[checked=mixed]:disabled:shadow-none",
].join(" ")

// The mark moves with the fill, so checking reads as one change: half size to full on, a fade off.
const checkboxIndicatorClassName = [
  "flex items-center justify-center",
  "transition-[opacity,scale] duration-fast ease-standard not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:scale-50",
  "data-[state=unchecked]:animate-exit-fade",
].join(" ")

// A description is a second line under the label, so it comes only with one.
type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root> & {
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  invalid?: boolean
} &
  (
    | { label?: undefined; description?: undefined; requiredText?: undefined }
    | {
        /** The visible name, after the box. A press on it toggles the box. */
        label: React.ReactNode
        /** A second line under the label, linked to the box with aria-describedby. */
        description?: React.ReactNode
        /** The Required note shown with required, for a page in another language. Default "Required". */
        requiredText?: React.ReactNode
      }
  )

function Checkbox({
  className,
  label,
  description,
  requiredText,
  invalid = false,
  "aria-invalid": ariaInvalid,
  id: idProp,
  "aria-describedby": describedBy,
  ref,
  onCheckedChange,
  ...props
}: CheckboxProps) {
  const [inner, setInner] = React.useState(props.defaultChecked ?? false)
  const initial = useInitial(Boolean(props.checked ?? inner))
  const boxRef = React.useRef<HTMLButtonElement>(null)
  const setRefs = React.useMemo(() => composeRefs(boxRef, ref), [ref])
  useAgentToggle(boxRef, { kind: "checkbox" })
  const generatedId = React.useId()
  const descriptionId = React.useId()
  const id = idProp ?? (label ? generatedId : undefined)
  const box = (
    <CheckboxPrimitive.Root
      ref={setRefs}
      data-slot="checkbox"
      id={id}
      aria-describedby={[describedBy, description ? descriptionId : undefined].filter(Boolean).join(" ") || undefined}
      className={cn(checkboxClassName, !label && className)}
      {...props}
      onCheckedChange={(next) => {
        setInner(next)
        onCheckedChange?.(next)
      }}
      aria-invalid={invalid ? true : ariaInvalid}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" data-initial={initial || undefined} className={checkboxIndicatorClassName}>
        {/* The indicator shows on and partly on; the box's data-state picks the glyph. Icons as in a 16px control. */}
        <IconCheck size={16} className="in-data-[state=indeterminate]:hidden" />
        <IconMinus size={16} className="hidden in-data-[state=indeterminate]:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
  if (!label) return box
  // className goes on the row, the outer element, as with a Label that has a tooltip.
  return (
    <LabelRow
      id={id!}
      label={label}
      description={description}
      descriptionId={descriptionId}
      required={props.required}
      requiredText={requiredText}
      disabled={props.disabled}
      className={className}
    >
      {box}
    </LabelRow>
  )
}

export { Checkbox, checkboxClassName, type CheckboxProps }
