import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as Alert } from "./Alert.svelte"

export type AlertVariant = "info" | "success" | "warning" | "danger"
export const alertClassName = "flex items-start gap-md rounded-container border px-lg py-md font-sans text-sm text-text-primary"
export const alertColors: Record<AlertVariant, string> = {
  info: "border-border-info bg-background-info",
  success: "border-border-success bg-background-success",
  warning: "border-border-warning bg-background-warning",
  danger: "border-border-danger bg-background-danger",
}
export const alertIconColors: Record<AlertVariant, string> = {
  info: "[&_svg]:text-text-info",
  success: "[&_svg]:text-text-success",
  warning: "[&_svg]:text-text-warning",
  danger: "[&_svg]:text-text-danger",
}
// The status color is only on the icon; title and body are primary text. The icon sits in a box one line tall
// (h-lh), so it stays level with the title's first line however the title wraps.
export const alertIconClassName = "flex h-lh shrink-0 items-center"
export const alertCloseClassName = [
  "relative inline-flex size-5 shrink-0 items-center justify-center rounded-inner text-icon-primary",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed hover:overlay-hover active:overlay-pressed",
  "outline-hidden focus-visible:focus-ring",
].join(" ")

export type AlertProps = {
  variant?: AlertVariant
  /** The heading. A snippet takes richer content. */
  title?: string | Snippet
  /** Leaves out the status icon. An `icon` snippet replaces it instead. */
  hideIcon?: boolean
  /** Shows a close button that calls `onDismiss`. Give it a dismissLabel. */
  dismissible?: boolean
  /** The close button's name, such as "Dismiss". */
  dismissLabel?: string
  class?: ClassValue
  "aria-label"?: string
  "aria-labelledby"?: string
  onDismiss?: () => void
  /** Replaces the status icon. */
  icon?: Snippet
  /** Actions under the body, such as a Button. */
  action?: Snippet
  children?: Snippet
} & Omit<HTMLAttributes<HTMLElement>, "class" | "title" | "children">
