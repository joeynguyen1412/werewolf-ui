import type { ComputedRef, HTMLAttributes, InjectionKey } from "vue"

export { default as Toolbar } from "./Toolbar.vue"
export { default as ToolbarGroup } from "./ToolbarGroup.vue"
export { default as ToolbarSeparator } from "./ToolbarSeparator.vue"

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

export const toolbarOrientationKey: InjectionKey<ComputedRef<ToolbarOrientation>> = Symbol("toolbar-orientation")

// A toolbar and each named group in it take their name from aria-label or aria-labelledby.
export interface ToolbarProps {
  /** horizontal: a row, moved through with Left and Right. vertical: a column, moved through with Up and Down. */
  orientation?: ToolbarOrientation
  /** Wraps from the last item to the first and back. Default true. */
  loop?: boolean
  /** Writing direction of the arrow keys. Read from the page when left out. */
  dir?: "ltr" | "rtl"
  class?: HTMLAttributes["class"]
}

export interface ToolbarPartProps {
  class?: HTMLAttributes["class"]
}
