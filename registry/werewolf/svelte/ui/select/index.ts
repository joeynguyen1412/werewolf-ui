import type { Snippet } from "svelte"
import type { ClassValue, HTMLAttributes } from "svelte/elements"
import type { Select as SelectPrimitive } from "bits-ui"
import { cva } from "class-variance-authority"

import {
  fieldDisabledClassName,
  fieldFocusClassName,
  fieldHoverClassName,
  fieldSurfaceClassName,
} from "@/registry/werewolf/lib/field-surface"
import type { selectParts } from "@/registry/werewolf/svelte/lib/agent-control"

export { default as Select } from "./Select.svelte"
export { default as SelectTrigger } from "./SelectTrigger.svelte"
export { default as SelectValue } from "./SelectValue.svelte"
export { default as SelectContent } from "./SelectContent.svelte"
export { default as SelectGroup } from "./SelectGroup.svelte"
export { default as SelectLabel } from "./SelectLabel.svelte"
export { default as SelectSeparator } from "./SelectSeparator.svelte"
export { default as SelectItem } from "./SelectItem.svelte"

// Token bindings mirror components/select.spec.json. The trigger shares Input's fill, border and sizes.
/**
 * What the parts read from Select: the value, whether the list is open, and the label each option last showed, for
 * SelectValue.
 */
export type SelectOption = { value: string; label: string; disabled: boolean; element: HTMLElement | null }

export type SelectContext = {
  readonly value: string | undefined
  readonly open: boolean
  readonly dir: "ltr" | "rtl" | undefined
  labels: Map<string, string>
  /** The options of the closed list, so typing on the trigger can pick one. Joined in any order: read their place from the page. */
  options: Set<SelectOption>
  pick: (value: string) => void
  /** The trigger, which says which form the Select belongs to. */
  trigger: HTMLElement | null
}

/** Context key for SelectContext. */
export const selectKey = Symbol("werewolf-select")

/**
 * What a Select's trigger, value and items register with, so the AgentBridge lists every option even while the list
 * is closed. Set only while an AgentBridge is mounted.
 */
export type SelectAgent = { parts: ReturnType<typeof selectParts>; trigger: () => HTMLElement | null }

/** Context key for SelectAgent. */
export const selectAgentKey = Symbol("werewolf-select-agent")

/**
 * Set around the copy of the options SelectContent draws off the page while the list is closed: the parts draw plain
 * markup there, so the items can show their words and register without the primitive's open list.
 */
export const selectCollectKey = Symbol("werewolf-select-collect")

export const selectTriggerVariants = cva(
  [
    "relative flex w-full min-w-0 items-center justify-between gap-sm",
    "rounded-element",
    fieldSurfaceClassName,
    "font-sans text-input text-text-primary",
    // Not transition-colors: it includes outline-color, so the focus ring would fade in from the text color.
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-hidden",
    fieldHoverClassName,
    fieldFocusClassName,
    "data-placeholder:text-text-secondary",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
    // sm is 28px; the hit area keeps it a 44px target on touch without changing its look.
    "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
    fieldDisabledClassName,
    "disabled:[&_svg]:text-icon-disabled",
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

export const selectContentClassName = [
  "relative z-popover overflow-hidden",
  "rounded-container border border-border bg-background-raised [--ring-offset-color:var(--color-background-raised)] p-xs font-sans text-text-primary shadow-med",
  // Fades and scales in on open, only when the user allows motion; otherwise it fades in. The Select list closes at
  // once: its primitive removes it without waiting for an animation. Combobox reuses these classes in a popover,
  // which does wait, so there it leaves the same way it came, faster, and grows from the edge facing the field.
  "transition-[scale,opacity] duration-medium ease-enter starting:opacity-0 motion-safe:starting:scale-95",
  "data-[state=closed]:animate-exit-scale",
  "data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left",
].join(" ")

export const selectItemClassName = [
  "flex h-element-md w-full cursor-default items-center justify-between gap-sm select-none",
  "rounded-item px-sm text-sm text-text-primary",
  "outline-hidden data-highlighted:overlay-hover",
].join(" ")

export const selectIndicatorClassName = "flex items-center text-icon-primary"

// The heading of a group of options: one step smaller than an option, secondary text, the same inline padding so the
// two line up. Not focusable; the group is labelled by it.
export const selectLabelClassName = "flex h-element-sm items-center px-sm text-xs font-medium text-text-secondary"

// A line between groups, across the full list: -mx-xs cancels the list padding.
export const selectSeparatorClassName = "-mx-xs my-xs border-t border-border"

// Only rendered while options are out of view above or below.
export const selectScrollButtonClassName = "flex cursor-default items-center justify-center py-xs text-icon-secondary"

// The leading icon sits with the value on the start side: 16px in sm, md and lg, 20px in xl, like Input.
// gap-xs between icon and value in sm, gap-sm from md up (DESIGN.md icon gaps).
export const selectLeadingClassName = "flex min-w-0 flex-1 items-center"
export const selectLeadingGaps = { sm: "gap-xs", md: "gap-sm", lg: "gap-sm", xl: "gap-sm" } as const
export const selectLeadingIconSizes = {
  sm: "[&_svg:not([class*='size-'])]:size-icon-md",
  md: "[&_svg:not([class*='size-'])]:size-icon-md",
  lg: "[&_svg:not([class*='size-'])]:size-icon-md",
  xl: "[&_svg:not([class*='size-'])]:size-icon-lg",
} as const

export type SelectSize = "sm" | "md" | "lg" | "xl"

export interface SelectProps {
  /** The chosen option, with bind:value; leave it out and the Select keeps its own from defaultValue. */
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** bind:open to control the list. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  required?: boolean
  disabled?: boolean
  name?: string
  dir?: "ltr" | "rtl"
  children?: Snippet
}

export type SelectTriggerProps = Omit<SelectPrimitive.TriggerProps, "child" | "children" | "class"> & {
  size?: SelectSize
  /** Marks the value as wrong: sets aria-invalid, which draws the danger border. Pair it with an error message. */
  invalid?: boolean
  class?: ClassValue
  children?: Snippet
  /** A decorative icon before the value (a globe for language). Hidden from screen readers. */
  leadingIcon?: Snippet
}

export interface SelectValueProps {
  placeholder?: string
  class?: ClassValue
}

export type SelectContentProps = Omit<SelectPrimitive.ContentProps, "child" | "children" | "class" | "side" | "align" | "sideOffset"> & {
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  sideOffset?: number
  class?: ClassValue
  children?: Snippet
}

export type SelectItemProps = Omit<SelectPrimitive.ItemProps, "child" | "children" | "class" | "label" | "value" | "disabled"> & {
  value: string
  disabled?: boolean
  /** The words typeahead matches and the trigger shows, when the option holds more than its text. */
  textValue?: string
  class?: ClassValue
  children?: Snippet
}

export type SelectPartProps = Omit<SelectPrimitive.GroupProps, "child" | "children" | "class"> & {
  class?: ClassValue
  children?: Snippet
}

export type SelectSeparatorProps = Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> & { class?: ClassValue }
