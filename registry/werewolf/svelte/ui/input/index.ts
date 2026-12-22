import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes, HTMLButtonAttributes, HTMLInputAttributes } from "svelte/elements"
import { cva, type VariantProps } from "class-variance-authority"

import {
  fieldDisabledClassName,
  fieldFocusClassName,
  fieldHasDisabledClassName,
  fieldHasFocusClassName,
  fieldHoverClassName,
  fieldSurfaceClassName,
} from "@/registry/werewolf/lib/field-surface"

export { default as Input } from "./Input.svelte"
export { default as InputGroup } from "./InputGroup.svelte"
export { default as InputGroupAddon } from "./InputGroupAddon.svelte"
export { default as InputGroupButton } from "./InputGroupButton.svelte"

// Token bindings mirror components/input.spec.json. Every color, radius, height, spacing, font and motion value
// is a token class.
export const inputVariants = cva(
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
export const inputGroupVariants = cva(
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
export const inputInGroupClassName = [
  "h-full w-full min-w-0 flex-1 bg-transparent p-0",
  "font-sans text-input tracking-body text-text-primary caret-accent-hot",
  "outline-hidden",
  "placeholder:text-text-secondary",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

export const inputIconClassName = "flex shrink-0 items-center"

// Fixed text joined to the field (https://, USD, kg): a sunken segment from edge to edge, split from the value by a
// border-border line. The group drops its padding on that side and clips the segment to its corners.
export const inputTextVariants = cva(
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

export const inputTextDisabledClassName = "bg-transparent text-text-disabled"

// A small control inside the field box: a clear button, a show-password toggle, a copy button. 24px square at
// most, ghost look, a transparent ::before that grows the hit area to size-target-min (24px mouse, 44px touch).
export const inputGroupButtonClassName = [
  "relative inline-flex h-inline-md min-w-inline-md shrink-0 items-center justify-center gap-2xs rounded-inner px-2xs",
  "bg-transparent font-sans text-sm font-medium text-text-secondary [&_svg]:text-icon-secondary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:overlay-hover hover:text-text-primary hover:[&_svg]:text-icon-primary active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
  "disabled:pointer-events-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
].join(" ")

export const inputSpinnerClassName =
  "inline-flex shrink-0 items-center text-icon-secondary transition-opacity duration-fast ease-standard not-data-initial:starting:opacity-0"

// The clear button keeps its space while the field is empty, so the text never changes width as it fades.
export const inputClearClassName = "inline-flex shrink-0 transition-opacity duration-fast ease-standard inert:opacity-0"

// A real control or a hint (Kbd) inside an InputGroup. Unlike leadingIcon it is not hidden from screen readers.
export const inputGroupAddonClassName = "flex shrink-0 items-center gap-xs"

export type InputSize = NonNullable<VariantProps<typeof inputVariants>["size"]>

// Inside an InputGroup, Input draws no box of its own: the group is the field.
export const inputGroupKey = Symbol("werewolf-input-group")
export type InputGroupContext = { readonly size: InputSize }

// WebKit paints a bordered box around a number field's arrows on a coarse pointer. Drop that box and keep the arrows.
export const numberSpinClassName = [
  "[&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:border-0 [&::-webkit-outer-spin-button]:bg-transparent",
  "[&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:border-0 [&::-webkit-inner-spin-button]:bg-transparent [&::-webkit-inner-spin-button]:opacity-100",
].join(" ")

/**
 * The group is the visible field, so a press anywhere on it (an icon, the padding) focuses the input, as a press on
 * the input would. preventDefault keeps focus from landing on the body first. Real controls inside are left alone.
 */
export function focusInput(event: PointerEvent) {
  const group = event.currentTarget as HTMLElement
  const input = group.querySelector("input")
  const target = event.target as HTMLElement
  if (!input || input.disabled || target === input || target.closest("button, a, select, textarea")) return
  event.preventDefault()
  input.focus()
}

export type InputProps = {
  size?: InputSize
  type?: string
  /** The value: bind it with bind:value. */
  value?: string | number
  defaultValue?: string | number
  /** Fixed text before the value, such as https:// or a currency. Read out with the field as its description. */
  leadingText?: string | Snippet
  /** Fixed text after the value, such as a unit (kg) or a domain (.com). */
  trailingText?: string | Snippet
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  invalid?: boolean
  /** A clear button at the end while the field has a value. Escape clears a search field too. */
  clearable?: boolean
  /** Name of the clear button, such as "Clear search". Default "Clear". */
  clearLabel?: string
  /** A spinner at the end while the value is checked or searched. Sets aria-busy on the input. */
  loading?: boolean
  /** What the spinner says to a screen reader. Default "Loading". */
  loadingLabel?: string
  /** On type="password" only: a button at the end that shows the password as text. It is a toggle (aria-pressed). */
  showPasswordToggle?: boolean
  /** Name of the toggle. Default "Show password". */
  showPasswordLabel?: string
  disabled?: boolean
  readonly?: boolean
  "aria-describedby"?: string
  "aria-invalid"?: boolean | "true" | "false"
  /** The box around the input (the input itself when nothing sits beside it). Attributes go on the <input>. */
  class?: ClassValue
  /** A decorative icon at the start, such as <IconSearch size={16} />. */
  leadingIcon?: Snippet
  /** A decorative icon at the end. */
  trailingIcon?: Snippet
  onValueChange?: (value: string) => void
  /** Escape in a search field counts too. */
  onClear?: () => void
  /** The <input> element, with bind:ref. */
  ref?: HTMLInputElement | null
} & Omit<HTMLInputAttributes, "size" | "type" | "value" | "class" | "disabled" | "readonly" | "aria-invalid" | "aria-describedby">

export type InputGroupProps = {
  size?: InputSize
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLAttributes<HTMLDivElement>, "class" | "children">

export type InputGroupAddonProps = { class?: ClassValue; children?: Snippet } & Omit<HTMLAttributes<HTMLSpanElement>, "class" | "children">

export type InputGroupButtonProps = {
  /** A square button holding only an icon. Give it an aria-label. */
  iconOnly?: boolean
  type?: "button" | "submit" | "reset"
  class?: ClassValue
  children?: Snippet
} & Omit<HTMLButtonAttributes, "class" | "children" | "type">
