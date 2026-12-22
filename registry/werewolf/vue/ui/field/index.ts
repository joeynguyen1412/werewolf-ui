import { Comment, Fragment, Text, isVNode, type ComputedRef, type HTMLAttributes, type InjectionKey } from "vue"
import { cva } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import type { LabelProps } from "@/registry/werewolf/vue/ui/label"

export { default as Field } from "./Field.vue"
export { default as FieldLabel } from "./FieldLabel.vue"
export { default as FieldControl } from "./FieldControl.vue"
export { default as FieldDescription } from "./FieldDescription.vue"
export { default as FieldError } from "./FieldError.vue"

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
  opened: () => boolean
}

export const fieldKey: InjectionKey<ComputedRef<FieldContext>> = Symbol("field")

export type FieldProps = {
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
  class?: HTMLAttributes["class"]
}

// A field marks either required or optional; required comes from Field, so the label only takes optional.
export type FieldLabelProps = Omit<LabelProps, "for" | "required" | "disabled" | "optional"> & {
  /** Shows an Optional note at the end of the row, for a form where most fields are required. Ignored when the Field is required. */
  optional?: boolean
}

export interface FieldTextProps {
  class?: HTMLAttributes["class"]
}

// An empty string counts as no text, so <FieldError>{{ error }}</FieldError> renders nothing while error is "".
export function hasText(nodes: unknown): boolean {
  return (Array.isArray(nodes) ? nodes : [nodes]).some((node) => {
    if (!isVNode(node)) return typeof node === "string" ? node.trim() !== "" : node !== null && node !== undefined && node !== false
    if (node.type === Comment) return false
    if (node.type === Text) return String(node.children).trim() !== ""
    if (node.type === Fragment) return hasText(node.children)
    return true
  })
}
