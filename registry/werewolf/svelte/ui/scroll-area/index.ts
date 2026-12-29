import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"

export { default as ScrollArea } from "./ScrollArea.svelte"

// A grid track stays within max-height even when the root has no explicit height.
export const scrollAreaRootClassName = "relative grid min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden"

export const scrollAreaViewportClassName = [
  "min-h-0 w-full overscroll-contain outline-hidden focus-visible:focus-ring",
  "[scrollbar-width:thin] [scrollbar-color:var(--color-border-strong)_transparent]",
].join(" ")

export const scrollAreaOrientationClassName = {
  vertical: "overflow-x-hidden overflow-y-auto",
  horizontal: "overflow-x-auto overflow-y-hidden",
  both: "overflow-auto",
} as const

export const scrollAreaTypeClassName = {
  auto: "",
  always: "[scrollbar-gutter:stable]",
} as const

export type ScrollAreaOrientation = keyof typeof scrollAreaOrientationClassName
export type ScrollAreaType = keyof typeof scrollAreaTypeClassName

export interface ScrollAreaProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "tabindex"> {
  /** Which axes scroll. */
  orientation?: ScrollAreaOrientation
  /** auto uses the native overflow behavior; always reserves scrollbar space. */
  type?: ScrollAreaType
  /** Accessible name for the scrolling region when it can take focus. */
  label?: string
  "aria-label"?: string
  tabindex?: number
  class?: ClassValue
  children?: Snippet
}

// A region that holds no control of its own takes focus itself, so a keyboard user can still scroll it.
export function hasFocusableChild(viewport: HTMLDivElement | null): boolean {
  if (!viewport) return false
  return [...viewport.querySelectorAll("*")].some((node) => {
    const element = node as HTMLElement
    if (element.tabIndex < 0 || element.matches(":disabled")) return false

    for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
      if (ancestor.hidden || ancestor.inert || ancestor.getAttribute("aria-hidden") === "true") return false
      const style = window.getComputedStyle(ancestor)
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false
    }

    return true
  })
}
