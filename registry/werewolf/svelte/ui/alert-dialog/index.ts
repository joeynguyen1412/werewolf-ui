import type { Snippet } from "svelte"
import type { ClassValue } from "svelte/elements"
import type { AlertDialog as AlertDialogPrimitive } from "bits-ui"

import { cn } from "@/registry/werewolf/lib/utils"
import { dialogContentClassName } from "@/registry/werewolf/svelte/ui/dialog"

export { default as AlertDialog } from "./AlertDialog.svelte"
export { default as AlertDialogTrigger } from "./AlertDialogTrigger.svelte"
export { default as AlertDialogContent } from "./AlertDialogContent.svelte"
export { default as AlertDialogMedia } from "./AlertDialogMedia.svelte"
export { default as AlertDialogHeader } from "./AlertDialogHeader.svelte"
export { default as AlertDialogFooter } from "./AlertDialogFooter.svelte"
export { default as AlertDialogTitle } from "./AlertDialogTitle.svelte"
export { default as AlertDialogDescription } from "./AlertDialogDescription.svelte"
export { default as AlertDialogAction } from "./AlertDialogAction.svelte"
export { default as AlertDialogCancel } from "./AlertDialogCancel.svelte"

// Token bindings mirror components/alert-dialog.spec.json. Same look as Dialog (classes imported, not copied), narrower
// panel. The primitive gives role="alertdialog", aria-labelledby / aria-describedby, the focus trap, Escape to cancel,
// no close on a scrim click, and focus on Cancel when it opens. No corner close: Cancel or Escape are the way out.
export const alertDialogContentClassName = cn(dialogContentClassName, "max-w-md")

// sm narrows the panel to max-w-sm for a one-line question; md (default) is the max-w-md above.
export const alertDialogSizeClassNames = { sm: "max-w-sm", md: "" } as const

// A warning icon above the title, on the danger soft fill: 40px circle, 20px icon.
export const alertDialogMediaClassName = cn(
  "mb-xs inline-flex size-10 shrink-0",
  "items-center justify-center",
  "rounded-full",
  "bg-background-danger text-text-danger",
  "[&_svg]:pointer-events-none",
  "[&_svg]:size-icon-lg [&_svg]:shrink-0"
)

export type AlertDialogContentProps = Omit<AlertDialogPrimitive.ContentProps, "child" | "children" | "class"> & {
  size?: keyof typeof alertDialogSizeClassNames
  class?: ClassValue
  children?: Snippet
}

/** Context key: closes the dialog, for AlertDialogAction. */
export const alertDialogCloseKey = Symbol("alert-dialog-close")

export type {
  DialogDescriptionProps as AlertDialogDescriptionProps,
  DialogPartProps as AlertDialogPartProps,
  DialogProps as AlertDialogProps,
  DialogTitleProps as AlertDialogTitleProps,
  DialogTriggerProps as AlertDialogTriggerProps,
} from "@/registry/werewolf/svelte/ui/dialog"
