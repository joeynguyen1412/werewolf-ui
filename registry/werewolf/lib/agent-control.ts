"use client"

import * as React from "react"
import { flushSync } from "react-dom"

import {
  choiceControl,
  comboboxControl,
  datePickerControl,
  fieldControl,
  layerControl,
  numberControl,
  pressableControl,
  selectControl,
  selectParts,
  sliderControl,
  toggleControl,
  toggleGroupControl,
  tokensControl,
  type AgentComboboxOption,
  type AgentControl,
  type AgentDatePickerOptions,
  type AgentMenuOwner,
  type AgentNumberOptions,
  type AgentRegistry,
  type AgentSelectBridge,
  type AgentSliderOptions,
} from "@/registry/werewolf/lib/agent-core"

export {
  accessibleName,
  accordionControl,
  describedText,
  errorText,
  isControlDisabled,
  labelledName,
  markedRisk,
  menuControl,
  pressElement,
  pressEscape,
  setFieldValue,
} from "@/registry/werewolf/lib/agent-core"
export type {
  AgentActionArgs,
  AgentComboboxOption,
  AgentControl,
  AgentDateRange,
  AgentMenuOwner,
  AgentRegistry,
  AgentRisk,
  AgentSelectBridge,
  AgentSelectItemEntry,
  AgentSelectOption,
} from "@/registry/werewolf/lib/agent-core"

/** What a component registers with. The AgentBridge provider supplies it; without one the context is null. */
export const AgentControlContext = React.createContext<AgentRegistry | null>(null)

/**
 * Set by a component that opens a DropdownMenu itself, as ContextMenu does from its own trigger: the menu registers
 * with this kind and name, stands for the owner's trigger while closed, and opens through the owner.
 */
export const AgentMenuOwnerContext = React.createContext<AgentMenuOwner | null>(null)

/**
 * Registers a component with the nearest AgentBridge. Without one it does nothing beyond reading the context, so
 * components can call it unconditionally.
 */
export function useAgentControl(control: AgentControl) {
  const registry = React.useContext(AgentControlContext)
  const latest = React.useRef(control)
  latest.current = control
  React.useEffect(() => {
    if (!registry) return
    const stable: AgentControl = {
      get kind() {
        return latest.current.kind
      },
      get sensitive() {
        return latest.current.sensitive
      },
      name: () => latest.current.name?.() ?? "",
      element: () => latest.current.element(),
      state: () => latest.current.state(),
      risk: (action, args) => latest.current.risk?.(action, args),
      get actions() {
        return latest.current.actions
      },
    }
    return registry.register(stable)
  }, [registry])
}

/** One ref callback that sets every ref passed, for a component that keeps its own ref next to the caller's. */
export function composeRefs<T>(...refs: (React.Ref<T> | undefined)[]): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node)
      else if (ref) (ref as React.RefObject<T | null>).current = node
    }
  }
}

/** Registers a text field: its value, and setValue and clear actions that type into it. */
export function useAgentField(
  ref: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  options: { kind: "input" | "textarea" | "composer"; sensitive?: boolean; extra?: () => Record<string, unknown> }
) {
  useAgentControl(fieldControl(() => ref.current, options))
}

/**
 * Registers a number field (NumberInput, Counter): its value and range, and setValue, stepUp and stepDown actions that
 * go through the component's own commit and step, so the value is clamped and rounded as typing and Enter would.
 * `elementRef` is what holds the field and its step buttons; the name and error text come from the field.
 */
export function useAgentNumber({
  elementRef,
  inputRef,
  set,
  stepBy,
  ...rest
}: Omit<AgentNumberOptions, "element" | "input"> & {
  elementRef: React.RefObject<HTMLElement | null>
  inputRef: React.RefObject<HTMLInputElement | null>
}) {
  useAgentControl(
    numberControl({
      ...rest,
      element: () => elementRef.current,
      input: () => inputRef.current,
      set: (value) => flushSync(() => set(value)),
      stepBy: (direction) => flushSync(() => stepBy(direction)),
    })
  )
}

/**
 * Registers a list of typed values (Tokenizer): the values and their cap, and add, remove, setValue and clear actions
 * that change the list through the component's own change handler.
 */
export function useAgentTokens({
  inputRef,
  values,
  max,
  change,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>
  values: string[]
  max?: number
  change: (next: string[]) => void
}) {
  useAgentControl(tokensControl({ input: () => inputRef.current, values, max, change: (next) => flushSync(() => change(next)) }))
}

/** Registers an on and off control (Switch, Checkbox): checked, and toggle and setChecked actions that press it. */
export function useAgentToggle(ref: React.RefObject<HTMLElement | null>, options: { kind: "switch" | "checkbox" }) {
  useAgentControl(toggleControl(() => ref.current, options))
}

/**
 * Registers a one-of-many control (RadioGroup, Tabs) by its container: the selected value, the options, and a select
 * action that presses the option with that value.
 */
export function useAgentChoice(ref: React.RefObject<HTMLElement | null>, options: Parameters<typeof choiceControl>[1]) {
  useAgentControl(choiceControl(() => ref.current, options))
}

/** Registers a two-state button (Toggle): pressed, and toggle and setPressed actions that press it. */
export function useAgentPressable(ref: React.RefObject<HTMLElement | null>) {
  useAgentControl(pressableControl(() => ref.current))
}

/**
 * Registers a ToggleGroup by its container. A single group reports one value or null, a multiple group a list. Items
 * are found by `data-slot="toggle-group-item"` and read their value from `data-value`.
 */
export function useAgentToggleGroup(ref: React.RefObject<HTMLElement | null>, options: { type: "single" | "multiple" }) {
  useAgentControl(toggleGroupControl(() => ref.current, options))
}

/** Extracts normalized plain text from a React node so options and placeholders expose readable labels. */
export function textContentOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textContentOf).join("")
  if (React.isValidElement(node)) return textContentOf((node.props as { children?: React.ReactNode }).children)
  return ""
}

/**
 * Registers a Select trigger and collects items via context so snapshot() sees every option even while closed.
 */
export function useAgentSelect({
  triggerRef,
  value,
  required,
  onSelect,
}: {
  triggerRef: React.RefObject<HTMLElement | null>
  value: string | undefined
  required?: boolean
  onSelect: (value: string) => void
}): AgentSelectBridge {
  const parts = React.useMemo(selectParts, [])
  useAgentControl(selectControl({ trigger: () => triggerRef.current, parts, value, required, onSelect: (next) => flushSync(() => onSelect(next)) }))
  return parts.bridge
}

/** Registers a single or range Slider, exposing bounds and step and committing snapped values through its handlers. */
export function useAgentSlider({ elementRef, onCommit, ...rest }: Omit<AgentSliderOptions, "element"> & { elementRef: React.RefObject<HTMLElement | null> }) {
  useAgentControl(sliderControl({ ...rest, element: () => elementRef.current, onCommit: (next) => flushSync(() => onCommit(next)) }))
}

/** Registers a Combobox input with its options, select and clear actions. */
export function useAgentCombobox({
  inputRef,
  value,
  options,
  onSelect,
  onClear,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>
  value: string
  options: AgentComboboxOption[]
  onSelect: (option: AgentComboboxOption) => void
  onClear: () => void
}) {
  useAgentControl(
    comboboxControl({
      input: () => inputRef.current,
      value,
      options,
      onSelect: (option) => flushSync(() => onSelect(option)),
      onClear: () => flushSync(() => onClear()),
    })
  )
}

/** Registers a single or range DatePicker trigger using local ISO YYYY-MM-DD dates. */
export function useAgentDatePicker({ triggerRef, onCommit, ...rest }: Omit<AgentDatePickerOptions, "trigger"> & { triggerRef: React.RefObject<HTMLElement | null> }) {
  useAgentControl(datePickerControl({ ...rest, trigger: () => triggerRef.current, onCommit: (next) => flushSync(() => onCommit(next)) }))
}

/**
 * Registers an open Dialog, AlertDialog or Sheet by its content, which mounts only while open: its title as the name,
 * its description, and a close action that presses Escape, so the layer's own Escape handling decides.
 */
export function useAgentLayer(ref: React.RefObject<HTMLElement | null>, options: { kind: "dialog" | "alertdialog" | "sheet" }) {
  useAgentControl(layerControl(() => ref.current, options))
}
