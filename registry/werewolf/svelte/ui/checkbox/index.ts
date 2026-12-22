import type { Snippet } from "svelte"
import type { ClassValue, HTMLButtonAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"

export { default as Checkbox } from "./Checkbox.svelte"

// Token bindings mirror components/checkbox.spec.json. A 16px box: raised with a light edge and low shadow when off, the
// accent with an on-accent check when on, a minus when partly on. Overlays layer on the fill, and a checked box takes
// the accent's own pair, so its states are joined with aria-checked (aria-checked:hover:) and outrank the plain ones.
export const checkboxClassName = [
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
export const checkboxIndicatorClassName = [
  "flex items-center justify-center",
  "transition-[opacity,scale] duration-fast ease-standard not-data-initial:starting:opacity-0 motion-safe:not-data-initial:starting:scale-50",
  "data-[state=unchecked]:animate-exit-fade",
].join(" ")

export type CheckboxChecked = boolean | "indeterminate"

export type CheckboxProps = {
  /** Sets aria-invalid, which draws the danger border. Pair it with error text linked through aria-describedby. */
  invalid?: boolean
  /** The visible name, after the control. A press on it toggles the control. A snippet takes richer content. */
  label?: string | Snippet
  /** A second line under the label, linked to the control with aria-describedby. Only with a label. */
  description?: string | Snippet
  /** The Required note shown with required, for a page in another language. Default "Required". */
  requiredText?: string
  /** Initial state when nothing binds checked. */
  defaultChecked?: CheckboxChecked
  disabled?: boolean
  required?: boolean
  name?: string
  value?: string
  id?: string
  "aria-describedby"?: string
  class?: ClassValue
  /** On, off or "indeterminate" (partly on): bind it with bind:checked. */
  checked?: CheckboxChecked
  onCheckedChange?: (checked: CheckboxChecked) => void
} & Omit<HTMLButtonAttributes, "class" | "children" | "value" | "name" | "disabled" | "id">
