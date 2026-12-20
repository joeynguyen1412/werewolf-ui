import type { HTMLAttributes, InjectionKey, Ref } from "vue"
import type { SelectContentProps as PrimitiveContentProps } from "reka-ui"
import { cva } from "class-variance-authority"

import type { selectParts } from "@/registry/werewolf/vue/lib/agent-control"

import {
  fieldDisabledClassName,
  fieldFocusClassName,
  fieldHoverClassName,
  fieldSurfaceClassName,
} from "@/registry/werewolf/lib/field-surface"

export { default as Select } from "./Select.vue"
export { default as SelectTrigger } from "./SelectTrigger.vue"
export { default as SelectValue } from "./SelectValue.vue"
export { default as SelectContent } from "./SelectContent.vue"
export { default as SelectGroup } from "./SelectGroup.vue"
export { default as SelectLabel } from "./SelectLabel.vue"
export { default as SelectSeparator } from "./SelectSeparator.vue"
export { default as SelectItem } from "./SelectItem.vue"

// Token bindings mirror components/select.spec.json. The trigger shares Input's fill, border and sizes.
/**
 * What a Select's trigger, value and items register with, so the AgentBridge lists every option even while the list
 * is closed. Provided only while an AgentBridge is mounted.
 */
export const selectAgentKey: InjectionKey<{ parts: ReturnType<typeof selectParts>; trigger: Ref<HTMLElement | null> }> = Symbol("werewolf-select-agent")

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
  defaultValue?: string
  defaultOpen?: boolean
  required?: boolean
  disabled?: boolean
  name?: string
  dir?: "ltr" | "rtl"
}

export interface SelectTriggerProps {
  size?: SelectSize
  /** Marks the value as wrong: sets aria-invalid, which draws the danger border. Pair it with an error message. */
  invalid?: boolean
  ariaInvalid?: boolean | "true" | "false"
  disabled?: boolean
  class?: HTMLAttributes["class"]
}

export interface SelectValueProps {
  placeholder?: string
  class?: HTMLAttributes["class"]
}

export interface SelectContentProps {
  /** Over the trigger with the current option aligned to it (the default), or below it like a popover. */
  position?: PrimitiveContentProps["position"]
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
  sideOffset?: number
  class?: HTMLAttributes["class"]
}

export interface SelectItemProps {
  value: string
  disabled?: boolean
  textValue?: string
  class?: HTMLAttributes["class"]
}

export interface SelectPartProps {
  class?: HTMLAttributes["class"]
}
