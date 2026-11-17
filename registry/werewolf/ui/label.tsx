"use client"

import * as React from "react"
import { IconInfoCircle } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { Tooltip } from "@/registry/werewolf/ui/tooltip"

// Token bindings mirror components/label.spec.json. The visible name of a form control: 14px medium secondary text
// (labels are font-medium), so the value in the control stays louder. A label has no :disabled, so disabled is a prop that sets data-disabled.
const labelClassName = [
  "inline-flex items-baseline gap-xs",
  "font-sans text-sm font-medium text-text-secondary",
  "data-disabled:text-text-disabled",
].join(" ")

// The text beside a checkbox, switch or radio is the value, so it stays primary.
const choiceLabelColorClassName = "text-text-primary"
const choiceLabelClassName = cn(labelClassName, choiceLabelColorClassName)

// Required and Optional are quiet notes at the end of the label row, set apart by place and size, not by color.
// ms-auto pushes the note to the far edge when the label spans its field (a vertical Field stretches it).
const labelNoteClassName = "ms-auto font-regular text-xs text-text-tertiary in-data-disabled:text-text-disabled"
const labelOptionalClassName = labelNoteClassName
const labelMarkerClassName = labelNoteClassName

// A decorative 16px icon before the text, level with the first line. self-center: the row is items-baseline, and a
// baseline-aligned box with no text would drop the icon to the text bottom.
const labelIconClassName = "flex h-lh shrink-0 self-center items-center [&_svg]:text-icon-secondary [&_svg:not([class*='size-'])]:size-icon-md"

// With a tooltip, the label and its info button sit side by side. The button stays outside the <label>, or its name
// would become part of the control's name ("Email More about Email").
const labelGroupClassName = "inline-flex items-center gap-xs"

// A 20px circle around the 16px info icon, with the neutral hover and pressed overlays and a size-target-min hit area,
// like Token's remove button. Not transition-colors: it would fade the focus ring in from the text color.
const labelInfoClassName = [
  "relative inline-flex h-icon-lg w-icon-lg shrink-0 items-center justify-center rounded-full text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

// A form marks either the few required fields or the few optional ones, never both on one label. A tooltip button
// has only an icon, so it must be named.
type LabelProps = React.ComponentProps<"label"> & {
  /** Decorative Tabler icon before the text, size={16}. Hidden from screen readers. */
  leadingIcon?: React.ReactNode
  /** Matches a disabled control next to it. */
  disabled?: boolean
} & (
    | {
        /** Shows a Required note at the end of the row. Also set required on the control: that is what screen readers announce. */
        required?: boolean
        optional?: undefined
      }
    | {
        required?: undefined
        /** Shows an Optional note at the end of the row, for a form where most fields are required. */
        optional?: boolean
      }
  ) & {
    /** The required note, for a page in another language. Default "Required". */
    requiredText?: React.ReactNode
    /** The optional note, for a page in another language. Default "Optional". */
    optionalText?: React.ReactNode
  } &
  (
    | { tooltip?: undefined; tooltipLabel?: undefined }
    | {
        /** Extra help behind an info button after the label. Keep what the user needs to fill the field in a description. */
        tooltip: React.ReactNode
        /** Name of the info button, with the field in it: "About API keys". */
        tooltipLabel: string
      }
  )

// FieldLabel passes its own data-slot through the label's props.
type WithSlot = {
  "data-slot": string
}

// The tooltip opens on hover and focus, and a press toggles it, so it also opens on touch screens, where nothing hovers.
function LabelInfo({ content, label }: { content: React.ReactNode; label: string }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Tooltip content={content} open={open} onOpenChange={setOpen}>
      <button
        type="button"
        data-slot="label-info"
        aria-label={label}
        className={labelInfoClassName}
        onClick={(event) => {
          // The primitive closes the tooltip on a press; a press here toggles it instead.
          event.preventDefault()
          setOpen((o) => !o)
        }}
      >
        <IconInfoCircle size={16} />
      </button>
    </Tooltip>
  )
}

function Label({
  className,
  leadingIcon,
  required = false,
  optional = false,
  requiredText = "Required",
  optionalText = "Optional",
  disabled = false,
  tooltip,
  tooltipLabel,
  children,
  ...props
}: LabelProps) {
  const text = (
    <>
      {leadingIcon && (
        <span data-slot="label-icon" aria-hidden="true" className={labelIconClassName}>
          {leadingIcon}
        </span>
      )}
      {children}
      {/* Hidden from screen readers: the control's required attribute says it once, in their words. */}
      {required && (
        <span data-slot="label-marker" aria-hidden="true" className={labelMarkerClassName}>
          {requiredText}
        </span>
      )}
      {optional && (
        <span data-slot="label-optional" className={labelOptionalClassName}>
          {optionalText}
        </span>
      )}
    </>
  )
  if (!tooltip) {
    return (
      <label data-slot="label" data-disabled={disabled ? "" : undefined} className={cn(labelClassName, className)} {...props}>
        {text}
      </label>
    )
  }

  // className and a data-slot passed in (FieldLabel's) go on the outer element, so a Field lays out the label and
  // its button as one part.
  const {
    "data-slot": slot = "label",
    ...labelProps
  } = props as typeof props & Partial<WithSlot>
  const group = {
    "data-slot": slot,
  }
  return (
    <span {...group} className={cn(labelGroupClassName, className)}>
      <label data-slot="label-text" data-disabled={disabled ? "" : undefined} className={labelClassName} {...labelProps}>
        {text}
      </label>
      <LabelInfo content={tooltip} label={tooltipLabel!} />
    </span>
  )
}

// A checkbox, radio or switch with its label after it and an optional description under the label. The row is
// text-sm, so the control's slot (h-lh) is one label line tall and the control sits level with the first line however
// the label wraps.
const labelRowClassName = "flex items-start gap-sm text-sm"
const labelRowControlClassName = "flex h-lh shrink-0 items-center"
const labelRowTextClassName = "flex min-w-0 flex-col gap-xs"
const labelDescriptionClassName = "font-sans text-sm text-text-secondary"

// A control with a size prop (Switch) steps its label and description one font size per size step: xs at sm, the
// default sm at md, md at lg (Switch passes lg for xl too). The row takes the same size, so its h-lh slot stays one label line
// tall. md adds nothing, so a row without a size (Checkbox, RadioGroup) renders exactly as before.
const labelRowSizeClassName = {
  sm: "text-xs",
  md: "",
  lg: "text-sm",
} as const

type LabelRowProps = {
  /** The control: a Checkbox, a RadioGroupItem, a Switch. It must carry `id`, and `descriptionId` in aria-describedby. */
  children: React.ReactNode
  id: string
  label: React.ReactNode
  description?: React.ReactNode
  descriptionId: string
  required?: boolean
  /** The Required note, for a page in another language. */
  requiredText?: React.ReactNode
  disabled?: boolean
  /** The control's size; the label and description text follow it. Default md (14px). */
  size?: keyof typeof labelRowSizeClassName
  className?: string
}

// The description sits outside the <label>, so it describes the control instead of joining its name.
function LabelRow({ children, id, label, description, descriptionId, required, requiredText, disabled, size = "md", className }: LabelRowProps) {
  const text = labelRowSizeClassName[size]
  return (
    <div data-slot="label-row" className={cn(labelRowClassName, text, className)}>
      <span className={labelRowControlClassName}>{children}</span>
      <div className={labelRowTextClassName}>
        <Label htmlFor={id} required={required} requiredText={requiredText} disabled={disabled} className={cn(choiceLabelColorClassName, text || undefined)}>
          {label}
        </Label>
        {description && (
          <p data-slot="label-description" id={descriptionId} className={cn(labelDescriptionClassName, text)}>
            {description}
          </p>
        )}
      </div>
    </div>
  )
}

export {
  Label,
  LabelRow,
  choiceLabelClassName,
  labelClassName,
  labelDescriptionClassName,
  labelGroupClassName,
  labelInfoClassName,
  labelIconClassName,
  labelMarkerClassName,
  labelOptionalClassName,
  labelRowClassName,
  labelRowControlClassName,
  labelRowSizeClassName,
  labelRowTextClassName,
  type LabelProps,
  type LabelRowProps,
}
