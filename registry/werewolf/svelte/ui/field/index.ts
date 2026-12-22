import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import type { LabelProps } from "@/registry/werewolf/svelte/ui/label"

export { default as Field } from "./Field.svelte"
export { default as FieldLabel } from "./FieldLabel.svelte"
export { default as FieldControl } from "./FieldControl.svelte"
export { default as FieldDescription } from "./FieldDescription.svelte"
export { default as FieldError } from "./FieldError.svelte"

// Token bindings mirror components/field.spec.json. One form field: label, control, description and error. Field
// owns the ids, so the label points at the control and the control points at its description and error, and it
// passes required, disabled and invalid down once.
export const fieldCva = cva("min-w-0", {
  variants: {
    orientation: {
      // Label to field and field to helper text are one unit: gap-xs (DESIGN.md 15, rule 6).
      vertical: "flex flex-col gap-xs",
      // The label takes the first third and sits level with the control; the control, description and error share
      // the other two thirds, one per row.
      horizontal: [
        "grid grid-cols-3 items-center gap-x-md gap-y-xs",
        "[&>:not([data-slot=field-label])]:col-span-2 [&>:not([data-slot=field-label])]:col-start-2",
      ].join(" "),
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
})

export const fieldVariants = (...args: Parameters<typeof fieldCva>) => cn(fieldCva(...args))

// The alert icon keeps the error from reading by color alone.
export const fieldDescriptionClassName = "font-sans text-xs text-text-secondary"
export const fieldErrorClassName = "flex items-start gap-xs font-sans text-xs text-text-danger"
// The error opens its own space, so the fields below move with it.
export const fieldErrorRevealClassName = "-mt-xs *:pt-xs"
export const fieldErrorIconClassName = "flex h-lh shrink-0 items-center"

export type FieldPart = "description" | "error"

export type FieldContext = {
  id: string
  name?: string
  required: boolean
  disabled: boolean
  invalid: boolean
  descriptionId: string
  errorId: string
  /** The ids of the description and error that are on screen, for the control's aria-describedby. */
  describedBy?: string
  register: (part: FieldPart) => () => void
  /** False during the first render: an error that is already there shows at once. */
  readonly opened: boolean
}

/** Context key for FieldContext; its fields are getters, so a part reads the Field's current state. */
export const fieldKey = Symbol("field")

export type FieldProps = Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id"> & {
  children?: Snippet
  orientation?: "vertical" | "horizontal"
  /** Id of the control. Generated when left out. */
  id?: string
  /** Form name of the control. */
  name?: string
  /** Marks the label and sets required on the control. */
  required?: boolean
  /** Dims the label and disables the control. */
  disabled?: boolean
  invalid?: boolean
  class?: ClassValue
}

// A field marks either required or optional; required comes from Field, so the label only takes optional.
export type FieldLabelProps = Omit<LabelProps, "for" | "required" | "disabled" | "optional"> & {
  /** Shows an Optional note at the end of the row, for a form where most fields are required. Ignored when the Field is required. */
  optional?: boolean
}

/** The text is the children; empty text, such as {error} while error is "", renders nothing. */
export type FieldTextProps = Omit<HTMLAttributes<HTMLParagraphElement>, "class" | "children" | "id"> & { class?: ClassValue; children?: Snippet }

/** The attributes FieldControl hands its control: spread them on the Input, SelectTrigger or native element. */
export type FieldControlAttributes = {
  id: string
  name?: string
  required?: true
  disabled?: true
  "aria-invalid"?: true
  "aria-describedby"?: string
}

export type FieldControlProps = { child: Snippet<[{ props: FieldControlAttributes }]> }
