"use client"

import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { IconAlertCircle } from "@tabler/icons-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/registry/werewolf/lib/utils"
import { Reveal } from "@/registry/werewolf/lib/reveal"
import { Label, type LabelProps } from "@/registry/werewolf/ui/label"

// Token bindings mirror components/field.spec.json. One form field: label, control, description and error. Field
// owns the ids, so the label points at the control and the control points at its description and error, and it
// passes required, disabled and invalid down once.
const fieldCva = cva("min-w-0", {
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

const fieldVariants = (...args: Parameters<typeof fieldCva>) => cn(fieldCva(...args))

// The alert icon keeps the error from reading by color alone.
const fieldDescriptionClassName = "font-sans text-xs text-text-secondary"
const fieldErrorClassName = "flex items-start gap-xs font-sans text-xs text-text-danger"
// The error opens its own space, so the fields below move with it.
const fieldErrorRevealClassName = "-mt-xs *:pt-xs"
const fieldErrorIconClassName = "flex h-lh shrink-0 items-center"

type Part = "description" | "error"

type FieldContextValue = {
  id: string
  name?: string
  required: boolean
  disabled: boolean
  invalid: boolean
  descriptionId: string
  errorId: string
  /** The ids of the description and error that are on screen, for the control's aria-describedby. */
  describedBy?: string
  register: (part: Part) => () => void
  /** False during the first render: an error that is already there shows at once. */
  opened: { readonly current: boolean }
}

const FieldContext = React.createContext<FieldContextValue | null>(null)

function useField(part: string) {
  const field = React.useContext(FieldContext)
  if (!field) throw new Error(`${part} must be inside a Field`)
  return field
}

// An empty string counts as no text, so <FieldError>{error}</FieldError> renders nothing while error is "".
const hasContent = (children: React.ReactNode) => React.Children.toArray(children).some((child) => child !== "")

type FieldProps = Omit<React.ComponentProps<"div">, "id"> &
  VariantProps<typeof fieldCva> & {
    /** Id of the control. Generated when left out. */
    id?: string
    /** Form name of the control. */
    name?: string
    /** Marks the label and sets required on the control. */
    required?: boolean
    /** Dims the label and disables the control. */
    disabled?: boolean
    invalid?: boolean
  }

function Field({
  className,
  orientation = "vertical",
  id: idProp,
  name,
  required = false,
  disabled = false,
  invalid = false,
  children,
  ...props
}: FieldProps) {
  const generatedId = React.useId()
  const id = idProp ?? generatedId
  const descriptionId = React.useId()
  const errorId = React.useId()
  const [mounted, setMounted] = React.useState<Record<Part, number>>({ description: 0, error: 0 })
  const register = React.useCallback((part: Part) => {
    setMounted((m) => ({ ...m, [part]: m[part] + 1 }))
    return () => setMounted((m) => ({ ...m, [part]: m[part] - 1 }))
  }, [])

  const opened = React.useRef(false)
  React.useEffect(() => {
    opened.current = true
  }, [])

  // Parts that are direct children are known on the first render, so server markup already links them. Parts nested
  // deeper register once they mount.
  const direct = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement<{ children?: React.ReactNode }>[]
  const rendered = (part: Part, type: React.ElementType) =>
    mounted[part] > 0 || direct.some((child) => child.type === type && hasContent(child.props.children))
  const hasDescription = rendered("description", FieldDescription)
  const hasError = rendered("error", FieldError)

  const value = React.useMemo<FieldContextValue>(
    () => ({
      id,
      name,
      required,
      disabled,
      invalid: invalid || hasError,
      descriptionId,
      errorId,
      describedBy: [hasDescription && descriptionId, hasError && errorId].filter(Boolean).join(" ") || undefined,
      register,
      opened,
    }),
    [id, name, required, disabled, invalid, descriptionId, errorId, hasDescription, hasError, register]
  )

  return (
    <FieldContext.Provider value={value}>
      <div
        data-slot="field"
        data-orientation={orientation}
        data-disabled={disabled ? "" : undefined}
        data-invalid={value.invalid ? "" : undefined}
        className={cn(fieldVariants({ orientation }), className)}
        {...props}
      >
        {children}
      </div>
    </FieldContext.Provider>
  )
}

// Omit on each member of the union, so a tooltip still requires its tooltipLabel.
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

// A field marks either required or optional; required comes from Field, so the label only takes optional.
type FieldLabelProps = DistributiveOmit<LabelProps, "htmlFor" | "required" | "disabled" | "optional"> & {
  /** Shows an Optional note at the end of the row, for a form where most fields are required. Ignored when the Field is required. */
  optional?: boolean
}

function FieldLabel({ optional = false, ...props }: FieldLabelProps) {
  const field = useField("FieldLabel")
  const marker = field.required ? { required: true } : { optional }
  return <Label data-slot="field-label" htmlFor={field.id} disabled={field.disabled} {...marker} {...props} />
}

// Passes the field's id, name, state and messages to the one control inside it: an Input, a SelectTrigger, a native
// element. Props set on the control itself win.
function FieldControl(props: React.ComponentProps<typeof Slot>) {
  const field = useField("FieldControl")
  // Slot only types the attributes every element has; name, required and disabled reach the control all the same.
  const control = {
    id: field.id,
    name: field.name,
    required: field.required || undefined,
    disabled: field.disabled || undefined,
    "aria-invalid": field.invalid || undefined,
    "aria-describedby": field.describedBy,
  } as React.HTMLAttributes<HTMLElement>
  return <Slot {...control} {...props} />
}

function FieldDescription({ className, children, ...props }: React.ComponentProps<"p">) {
  const field = useField("FieldDescription")
  const show = hasContent(children)
  const { register } = field
  React.useLayoutEffect(() => (show ? register("description") : undefined), [show, register])
  if (!show) return null
  return (
    <p data-slot="field-description" id={field.descriptionId} className={cn(fieldDescriptionClassName, className)} {...props}>
      {children}
    </p>
  )
}

// Renders only with text, so {error && <FieldError>{error}</FieldError>} and <FieldError>{error}</FieldError> both
// work; only the second can close with motion. With text it sets aria-invalid on the control and joins its description.
function FieldError({ className, children, ...props }: React.ComponentProps<"p">) {
  const field = useField("FieldError")
  const show = hasContent(children)
  const { register } = field
  React.useLayoutEffect(() => (show ? register("error") : undefined), [show, register])
  const [arrives] = React.useState(() => field.opened.current)
  return (
    <Reveal open={show} arrives={arrives} className={fieldErrorRevealClassName}>
      <p data-slot="field-error" id={field.errorId} className={cn(fieldErrorClassName, className)} {...props}>
        <span data-slot="field-error-icon" aria-hidden="true" className={fieldErrorIconClassName}>
          <IconAlertCircle size={12} />
        </span>
        <span>{children}</span>
      </p>
    </Reveal>
  )
}

export {
  Field,
  FieldLabel,
  FieldControl,
  FieldDescription,
  FieldError,
  fieldVariants,
  fieldDescriptionClassName,
  fieldErrorClassName,
  type FieldProps,
  type FieldLabelProps,
}
