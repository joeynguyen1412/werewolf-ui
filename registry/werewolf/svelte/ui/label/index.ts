import type { Snippet } from "svelte"
import type { ClassValue, HTMLLabelAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Label } from "./Label.svelte"
export { default as LabelRow } from "./LabelRow.svelte"

// Token bindings mirror components/label.spec.json. The visible name of a form control: 14px medium secondary text
// (labels are font-medium), so the value in the control stays louder. A label has no :disabled, so disabled is a prop that sets data-disabled.
export const labelClassName = [
  "inline-flex items-baseline gap-xs",
  "font-sans text-sm font-medium text-text-secondary",
  "data-disabled:text-text-disabled",
].join(" ")

// The text beside a checkbox, switch or radio is the value, so it stays primary.
export const choiceLabelColorClassName = "text-text-primary"
export const choiceLabelClassName = cn(labelClassName, choiceLabelColorClassName)

// Required and Optional are quiet notes at the end of the label row, set apart by place and size, not by color.
// ms-auto pushes the note to the far edge when the label spans its field (a vertical Field stretches it).
export const labelNoteClassName = "ms-auto font-regular text-xs text-text-tertiary in-data-disabled:text-text-disabled"
export const labelOptionalClassName = labelNoteClassName
export const labelMarkerClassName = labelNoteClassName

// A decorative 16px icon before the text, level with the first line. self-center: the row is items-baseline, and a
// baseline-aligned box with no text would drop the icon to the text bottom.
export const labelIconClassName = "flex h-lh shrink-0 self-center items-center [&_svg]:text-icon-secondary [&_svg:not([class*='size-'])]:size-icon-md"

// With a tooltip, the label and its info button sit side by side. The button stays outside the <label>, or its name
// would become part of the control's name ("Email More about Email").
export const labelGroupClassName = "inline-flex items-center gap-xs"

// A 20px circle around the 16px info icon, with the neutral hover and pressed overlays and a size-target-min hit area,
// like Token's remove button. Not transition-colors: it would fade the focus ring in from the text color.
export const labelInfoClassName = [
  "relative inline-flex h-icon-lg w-icon-lg shrink-0 items-center justify-center rounded-full text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden hover:overlay-hover active:overlay-pressed focus-visible:focus-ring",
].join(" ")

// A form marks either the few required fields or the few optional ones, never both on one label. A tooltip button
// has only an icon, so it must be named.
export type LabelProps = {
  /** Matches a disabled control next to it. */
  disabled?: boolean
  /** Shows a Required note at the end of the row. Also set required on the control: that is what screen readers announce. */
  required?: boolean
  /** Shows an Optional note at the end of the row, for a form where most fields are required. */
  optional?: boolean
  /** The required note, for a page in another language. Default "Required". */
  requiredText?: string
  /** The optional note, for a page in another language. Default "Optional". */
  optionalText?: string
  /** Extra help behind an info button after the label. Keep what the user needs to fill the field in a description. */
  tooltip?: string | Snippet
  /** Name of the info button, with the field in it: "About API keys". */
  tooltipLabel?: string
  /** The control the label names. */
  for?: string
  class?: ClassValue
  children?: Snippet
  /** A decorative Tabler icon before the text, size={16}. Hidden from screen readers. */
  leadingIcon?: Snippet
} & Omit<HTMLLabelAttributes, "class" | "for" | "children">

// A checkbox, radio or switch with its label after it and an optional description under the label. The row is
// text-sm, so the control's slot (h-lh) is one label line tall and the control sits level with the first line however
// the label wraps.
export const labelRowClassName = "flex items-start gap-sm text-sm"
export const labelRowControlClassName = "flex h-lh shrink-0 items-center"
export const labelRowTextClassName = "flex min-w-0 flex-col gap-xs"
export const labelDescriptionClassName = "font-sans text-sm text-text-secondary"

// A control with a size prop (Switch) steps its label and description one font size per size step: xs at sm, the
// default sm at md, md at lg (Switch passes lg for xl too). The row takes the same size, so its h-lh slot stays one label line
// tall. md adds nothing, so a row without a size (Checkbox, RadioGroup) renders exactly as before.
export const labelRowSizeClassName = {
  sm: "text-xs",
  md: "",
  lg: "text-sm",
} as const

export type LabelRowProps = {
  /** The control's id. The control must also carry `descriptionId` in aria-describedby. */
  id: string
  label?: string | Snippet
  description?: string | Snippet
  descriptionId: string
  required?: boolean
  /** The Required note, for a page in another language. */
  requiredText?: string
  disabled?: boolean
  /** The control's size; the label and description text follow it. Default md (14px). */
  size?: keyof typeof labelRowSizeClassName
  class?: ClassValue
  /** The control. */
  children: Snippet
}
