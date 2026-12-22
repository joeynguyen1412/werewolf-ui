"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { IconEye, IconEyeOff, IconLoader2, IconX } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import { useInitial } from "@/registry/werewolf/lib/presence"
import { useAgentField } from "@/registry/werewolf/lib/agent-control"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
  fieldHasFocusClassName,
  fieldDisabledClassName,
  fieldHasDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/input.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
const inputVariants = cva(
  [
    "flex w-full min-w-0",
    // A raised field with a light edge at rest; the edge steps up to border-control on hover and to the focus-ring
    // color on focus, with a soft ring-border halo (DECISIONS 2026-10-20). Invalid keeps border-danger while focused.
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input tracking-body text-text-primary caret-accent-hot",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden",
    fieldHoverClassName,
    fieldFocusClassName,
    "placeholder:text-text-secondary",
    fieldDisabledClassName,
    "aria-invalid:border-border-danger",
  ],
  {
    variants: {
      size: {
        sm: "h-element-sm px-md",
        md: "h-element-md px-md",
        lg: "h-element-lg px-md",
        xl: "h-element-xl px-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

// With an icon, the group is the field box: same fill, border, radius and height as the input alone. The input's
// own states (focus, disabled, invalid) show on the group through :has().
const inputGroupVariants = cva(
  [
    "flex w-full min-w-0 cursor-text items-center",
    "rounded-element font-sans text-input tracking-body text-text-primary",
    fieldSurfaceClassName,
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    fieldHoverClassName,
    fieldHasFocusClassName,
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    fieldHasDisabledClassName,
    "has-disabled:[&_svg]:text-icon-disabled",
    "has-aria-invalid:border-border-danger",
  ],
  {
    variants: {
      // Icon sizes must match the size prop passed to the icon (DESIGN.md 9.1), because CSS width and
      // height override the icon's own attributes: 16px up to lg, 20px in xl. Gaps follow Button.
      size: {
        sm: "h-element-sm gap-xs px-md [&_svg:not([class*='size-'])]:size-icon-md",
        md: "h-element-md gap-sm px-md [&_svg:not([class*='size-'])]:size-icon-md",
        lg: "h-element-lg gap-sm px-md [&_svg:not([class*='size-'])]:size-icon-md",
        xl: "h-element-xl gap-sm px-lg [&_svg:not([class*='size-'])]:size-icon-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
)

// The input inside a group fills it and draws no box of its own. Text classes stay on the input itself.
const inputInGroupClassName = [
  "h-full w-full min-w-0 flex-1 bg-transparent p-0",
  "font-sans text-input tracking-body text-text-primary caret-accent-hot",
  "outline-hidden",
  "placeholder:text-text-secondary",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

const inputIconClassName = "flex shrink-0 items-center"

// Fixed text joined to the field (https://, USD, kg): a sunken segment from edge to edge, split from the value by a
// border-border line. The group drops its padding on that side and clips the segment to its corners.
const inputTextVariants = cva(
  "flex shrink-0 items-center self-stretch bg-background-sunken font-sans text-input whitespace-nowrap text-text-secondary border-border",
  {
    variants: {
      position: {
        leading: "border-e",
        trailing: "border-s",
      },
      size: {
        sm: "px-sm",
        md: "px-sm",
        lg: "px-md",
        xl: "px-lg",
      },
    },
    defaultVariants: {
      position: "leading",
      size: "md",
    },
  }
)

const inputTextDisabledClassName = "bg-transparent text-text-disabled"

// A small control inside the field box: a clear button, a show-password toggle, a copy button. 24px square at
// most, ghost look, a transparent ::before that grows the hit area to size-target-min (24px mouse, 44px touch).
const inputGroupButtonClassName = [
  "relative inline-flex h-inline-md min-w-inline-md shrink-0 items-center justify-center gap-2xs rounded-inner px-2xs",
  "bg-transparent font-sans text-sm font-medium text-text-secondary [&_svg]:text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:overlay-hover hover:text-text-primary hover:[&_svg]:text-icon-primary active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
].join(" ")

const inputSpinnerClassName =
  "inline-flex shrink-0 items-center text-icon-secondary transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0"

// The clear button keeps its space while the field is empty, so the text never changes width as it fades.
const inputClearClassName = "inline-flex shrink-0 transition-opacity duration-fast ease-standard inert:opacity-0"

// A real control or a hint (Kbd) inside an InputGroup. Unlike leadingIcon it is not hidden from screen readers.
const inputGroupAddonClassName = "flex shrink-0 items-center gap-xs"

type InputSize = NonNullable<VariantProps<typeof inputVariants>["size"]>

// Inside an InputGroup, Input draws no box of its own: the group is the field.
const InputGroupContext = React.createContext<{ size: InputSize } | null>(null)

type InputBaseProps = Omit<React.ComponentProps<"input">, "size" | "type"> &
  VariantProps<typeof inputVariants> & {
    /** Decorative icon before the text, e.g. <IconSearch size={16} />. */
    leadingIcon?: React.ReactNode
    /** Decorative icon after the text. */
    trailingIcon?: React.ReactNode
    /** Fixed text before the value, such as https:// or a currency. Read out with the field as its description. */
    leadingText?: React.ReactNode
    /** Fixed text after the value, such as a unit (kg) or a domain (.com). */
    trailingText?: React.ReactNode
    /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
    invalid?: boolean
    /** A clear button at the end while the field has a value. Escape clears a search field too. */
    clearable?: boolean
    onClear?: () => void
    /** Name of the clear button, such as "Clear search". Default "Clear". */
    clearLabel?: string
    /** A spinner at the end while the value is checked or searched. Sets aria-busy on the input. */
    loading?: boolean
    /** What the spinner says to a screen reader. Default "Loading". */
    loadingLabel?: string
  }

type InputProps = InputBaseProps & {
  type?: React.HTMLInputTypeAttribute
  /** On type="password" only: a button at the end that shows the password as text. It is a toggle (aria-pressed). */
  showPasswordToggle?: boolean
  /** Name of the toggle. Default "Show password". */
  showPasswordLabel?: string
}

// The group is the visible field, so a press anywhere on it (an icon, the padding) focuses the input, as a press on
// the input would. preventDefault keeps focus from landing on the body first. Real controls inside are left alone.
function focusInput(event: React.PointerEvent<HTMLDivElement>) {
  const input = event.currentTarget.querySelector("input")
  const target = event.target as HTMLElement
  if (!input || input.disabled || target === input || target.closest("button, a, select, textarea")) return
  event.preventDefault()
  input.focus()
}

// WebKit paints a bordered box around a number field's arrows on a coarse pointer. Drop that box and keep the arrows.
const numberSpinClassName = [
  "[&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:border-0 [&::-webkit-outer-spin-button]:bg-transparent",
  "[&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:border-0 [&::-webkit-inner-spin-button]:bg-transparent [&::-webkit-inner-spin-button]:opacity-100",
].join(" ")

// Empties the field the way typing would, so a controlled parent hears it through onChange.
function clearValue(input: HTMLInputElement) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
  setter?.call(input, "")
  input.dispatchEvent(new Event("input", { bubbles: true }))
}

function Input({
  className,
  size = "md",
  type = "text",
  leadingIcon,
  trailingIcon,
  leadingText,
  trailingText,
  invalid = false,
  clearable = false,
  onClear,
  clearLabel = "Clear",
  loading = false,
  loadingLabel = "Loading",
  showPasswordToggle: showPasswordToggleProp = false,
  showPasswordLabel = "Show password",
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  ref,
  value,
  defaultValue,
  onChange,
  onKeyDown,
  ...props
}: InputProps) {
  // The toggle reveals a password; on any other type it has nothing to reveal.
  const showPasswordToggle = showPasswordToggleProp && type === "password"
  const leadingTextId = React.useId()
  const trailingTextId = React.useId()
  const group = React.useContext(InputGroupContext)
  const inputRef = React.useRef<HTMLInputElement>(null)
  // The type it was given: a password stays out of agent snapshots even while its toggle shows the text.
  useAgentField(inputRef, { kind: "input", sensitive: type === "password" })
  const setRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref]
  )
  const [typed, setTyped] = React.useState(() => String(defaultValue ?? "").length > 0)
  const hasValue = value === undefined ? typed : String(value).length > 0
  const loadingInitially = useInitial(loading)
  const [passwordShown, setPasswordShown] = React.useState(false)
  const fieldSize = group?.size ?? size ?? "md"

  const clear = () => {
    const input = inputRef.current
    if (!input) return
    clearValue(input)
    setTyped(false)
    onClear?.()
    input.focus()
  }

  const inputProps = {
    ref: setRef,
    "data-slot": "input",
    "data-size": fieldSize,
    type: showPasswordToggle && passwordShown ? "text" : type,
    value,
    defaultValue,
    "aria-invalid": invalid ? true : ariaInvalid,
    "aria-busy": loading || undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      setTyped(event.currentTarget.value.length > 0)
      onChange?.(event)
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(event)
      if (event.defaultPrevented) return
      if (clearable && type === "search" && event.key === "Escape" && event.currentTarget.value) {
        event.preventDefault()
        clear()
      }
    },
    ...props,
  }

  const hasEnd = clearable || loading || showPasswordToggle
  if (!group && !leadingIcon && !trailingIcon && !leadingText && !trailingText && !hasEnd) {
    return (
      <input
        {...inputProps}
        className={cn(inputVariants({ size: fieldSize }), type === "number" && numberSpinClassName, className)}
        aria-describedby={describedBy}
      />
    )
  }

  const textClassName = (position: "leading" | "trailing") =>
    cn(inputTextVariants({ position, size: fieldSize }), props.disabled && inputTextDisabledClassName)
  // The fixed text is part of what the value means, so the input points at it after any description passed in.
  const describedByAll = [describedBy, leadingText ? leadingTextId : undefined, trailingText ? trailingTextId : undefined]
    .filter(Boolean)
    .join(" ")

  const parts = (
    <>
      {leadingText && (
        <span data-slot="input-text" data-position="leading" id={leadingTextId} className={textClassName("leading")}>
          {leadingText}
        </span>
      )}
      {leadingIcon && (
        <span data-slot="input-icon" data-position="leading" aria-hidden="true" className={inputIconClassName}>
          {leadingIcon}
        </span>
      )}
      <input
        {...inputProps}
        className={cn(inputInGroupClassName, type === "number" && numberSpinClassName, group && className)}
        aria-describedby={describedByAll || undefined}
      />
      {loading && (
        // The Spinner arc inline (16px, secondary icon color), so Input adds no registry dependency.
        <span
          role="status"
          data-slot="input-spinner"
          data-initial={loadingInitially || undefined}
          className={inputSpinnerClassName}
        >
          <IconLoader2 size={16} aria-hidden="true" className="motion-safe:animate-spin" />
          <span className="sr-only">{loadingLabel}</span>
        </span>
      )}
      {clearable && !props.disabled && !props.readOnly && (
        <span data-slot="input-clear-slot" inert={!hasValue || undefined} className={inputClearClassName}>
          <button
            type="button"
            data-slot="input-clear"
            aria-label={clearLabel}
            className={inputGroupButtonClassName}
            onClick={clear}
          >
            <IconX size={fieldSize === "xl" ? 20 : 16} aria-hidden="true" />
          </button>
        </span>
      )}
      {showPasswordToggle && (
        <button
          type="button"
          data-slot="input-password-toggle"
          aria-label={showPasswordLabel}
          aria-pressed={passwordShown}
          disabled={props.disabled}
          className={inputGroupButtonClassName}
          onClick={() => setPasswordShown((shown) => !shown)}
        >
          {/* Both eyes stay mounted in one cell and cross-fade, so the mark changes in place (DESIGN.md 11). */}
          <span aria-hidden="true" className="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
            <IconEye size={fieldSize === "xl" ? 20 : 16} className={cn(passwordShown && "opacity-0")} />
            <IconEyeOff size={fieldSize === "xl" ? 20 : 16} className={cn(!passwordShown && "opacity-0")} />
          </span>
        </button>
      )}
      {trailingIcon && (
        <span data-slot="input-icon" data-position="trailing" aria-hidden="true" className={inputIconClassName}>
          {trailingIcon}
        </span>
      )}
      {trailingText && (
        <span data-slot="input-text" data-position="trailing" id={trailingTextId} className={textClassName("trailing")}>
          {trailingText}
        </span>
      )}
    </>
  )

  // Inside an InputGroup the group draws the box; className then styles the input.
  if (group) return parts

  // className styles the field box in both shapes: the input alone, or the group around it.
  return (
    <div
      data-slot="input-group"
      data-size={fieldSize}
      className={cn(
        inputGroupVariants({ size: fieldSize }),
        (leadingText || trailingText) && "overflow-hidden",
        leadingText && "ps-0",
        trailingText && "pe-0",
        className
      )}
      onPointerDown={focusInput}
    >
      {parts}
    </div>
  )
}

type InputGroupProps = React.ComponentProps<"div"> & VariantProps<typeof inputGroupVariants>

/** The field box around an Input and real controls: an InputGroupButton, a Kbd hint in an InputGroupAddon. */
function InputGroup({ className, size = "md", onPointerDown, children, ...props }: InputGroupProps) {
  const s = size ?? "md"
  const context = React.useMemo(() => ({ size: s }), [s])
  return (
    <InputGroupContext.Provider value={context}>
      <div
        data-slot="input-group"
        data-size={s}
        className={cn(inputGroupVariants({ size: s }), className)}
        onPointerDown={(event) => {
          onPointerDown?.(event)
          if (!event.defaultPrevented) focusInput(event)
        }}
        {...props}
      >
        {children}
      </div>
    </InputGroupContext.Provider>
  )
}

/** Anything that is not the input inside an InputGroup: a Kbd hint, a badge, a group of buttons. */
function InputGroupAddon({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="input-group-addon" className={cn(inputGroupAddonClassName, className)} {...props} />
}

type InputGroupButtonProps = React.ComponentProps<"button"> & {
  /** A square button holding only an icon. Give it an aria-label. */
  iconOnly?: boolean
}

/** A small ghost button inside an InputGroup: copy, send, open a picker. */
function InputGroupButton({ className, type = "button", iconOnly = false, ...props }: InputGroupButtonProps) {
  return (
    <button
      data-slot="input-group-button"
      data-icon-only={iconOnly || undefined}
      type={type}
      className={cn(inputGroupButtonClassName, iconOnly && "px-0", className)}
      {...props}
    />
  )
}

export {
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  inputGroupAddonClassName,
  inputGroupButtonClassName,
  inputGroupVariants,
  inputIconClassName,
  inputInGroupClassName,
  inputTextDisabledClassName,
  inputTextVariants,
  inputVariants,
  type InputGroupButtonProps,
  type InputGroupProps,
  type InputProps,
}
