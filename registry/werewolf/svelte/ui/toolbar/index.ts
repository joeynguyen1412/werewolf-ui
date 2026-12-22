import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as Toolbar } from "./Toolbar.svelte"
export { default as ToolbarGroup } from "./ToolbarGroup.svelte"
export { default as ToolbarSeparator } from "./ToolbarSeparator.svelte"

// Token bindings mirror components/toolbar.spec.json. A row (or column) of controls with a small gap. Separators are
// 1px lines in the divider color that run across the toolbar.
export const toolbarClassName = "flex w-fit items-center gap-xs font-sans data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch"
export const toolbarGroupClassName = "flex items-center gap-xs in-data-[orientation=vertical]:flex-col in-data-[orientation=vertical]:items-stretch"
export const toolbarSeparatorClassName = [
  "shrink-0 border-border",
  "in-data-[orientation=horizontal]:mx-2xs in-data-[orientation=horizontal]:self-stretch in-data-[orientation=horizontal]:border-s",
  "in-data-[orientation=vertical]:my-2xs in-data-[orientation=vertical]:border-t",
].join(" ")

export type ToolbarOrientation = "horizontal" | "vertical"

/** Context key: a getter for the toolbar's orientation, read by ToolbarSeparator. */
export const toolbarOrientationKey = Symbol("toolbar-orientation")

// A toolbar and each named group in it take their name from aria-label or aria-labelledby.
export interface ToolbarProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "dir"> {
  /** horizontal: a row, moved through with Left and Right. vertical: a column, moved through with Up and Down. */
  orientation?: ToolbarOrientation
  /** Wraps from the last item to the first and back. Default true. */
  loop?: boolean
  /** Writing direction of the arrow keys. Read from the page when left out. */
  dir?: "ltr" | "rtl"
  class?: ClassValue
  children?: Snippet
}

export interface ToolbarPartProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> {
  class?: ClassValue
  children?: Snippet
}
