"use client"

import * as React from "react"

export type AgentActionArgs = { value?: unknown }

export type AgentControl = {
  /** Component kind as an agent should read it: input, textarea, switch, checkbox, radiogroup, tabs. */
  kind: string
  /** The element that carries the control's accessible name, focus and state. */
  element: () => HTMLElement | null
  /** Current state, read when a snapshot is taken: value, checked, selected, options, invalid. */
  state: () => Record<string, unknown>
  /**
   * Named actions. Each one does what a person's input does on the element (a click, a typed value), so the
   * component's own change handler, validation and the app's callbacks run the same way.
   */
  actions: Record<string, (args: AgentActionArgs) => void>
  /** Leaves the control out of every snapshot, whatever the app passes. */
  sensitive?: boolean
}

/** What a component registers with. The AgentBridge provider supplies it; without one the context is null. */
export type AgentRegistry = { register: (control: AgentControl) => () => void }

export const AgentControlContext = React.createContext<AgentRegistry | null>(null)

/** A short accessible name: aria-labelledby, aria-label, a label element, then a placeholder or the element's own text. */
export function accessibleName(element: HTMLElement): string {
  const doc = element.ownerDocument
  const text = (node: Element | null) => (node?.textContent ?? "").replace(/\s+/g, " ").trim()
  const labelledBy = element.getAttribute("aria-labelledby")
  if (labelledBy) {
    const joined = labelledBy
      .split(/\s+/)
      .map((id) => text(doc.getElementById(id)))
      .filter(Boolean)
      .join(" ")
    if (joined) return joined
  }
  const label = element.getAttribute("aria-label")?.trim()
  if (label) return label
  if (element.id) {
    const forLabel = [...doc.querySelectorAll("label")].find((candidate) => candidate.htmlFor === element.id) ?? null
    if (forLabel && text(forLabel)) return text(forLabel)
  }
  const wrapping = element.closest("label")
  if (wrapping && text(wrapping)) return text(wrapping)
  const placeholder = element.getAttribute("placeholder")?.trim()
  if (placeholder) return placeholder
  return text(element)
}

/** Sets a field's value the way typing does, so React's onChange runs. */
export function setFieldValue(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(element, value)
  element.dispatchEvent(new Event("input", { bubbles: true }))
}

export function isControlDisabled(element: HTMLElement) {
  return (
    element.matches(":disabled") ||
    element.getAttribute("aria-disabled") === "true" ||
    element.hasAttribute("data-disabled") ||
    element.closest("[inert]") !== null
  )
}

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
      element: () => latest.current.element(),
      state: () => latest.current.state(),
      get actions() {
        return latest.current.actions
      },
    }
    return registry.register(stable)
  }, [registry])
}

/** Presses an element the way a pointer does: pointerdown, mousedown, pointerup, mouseup and click. */
export function pressElement(element: HTMLElement) {
  const init = { bubbles: true, cancelable: true, button: 0 }
  const PointerCtor = typeof PointerEvent === "function" ? PointerEvent : MouseEvent
  element.dispatchEvent(new PointerCtor("pointerdown", { ...init, pointerType: "mouse" } as PointerEventInit))
  element.dispatchEvent(new MouseEvent("mousedown", init))
  element.dispatchEvent(new PointerCtor("pointerup", { ...init, pointerType: "mouse" } as PointerEventInit))
  element.dispatchEvent(new MouseEvent("mouseup", init))
  element.click()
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
  { kind, sensitive = false }: { kind: "input" | "textarea"; sensitive?: boolean }
) {
  useAgentControl({
    kind,
    sensitive,
    element: () => ref.current,
    state: () => {
      const field = ref.current
      if (!field) return {}
      return {
        value: field.value,
        ...(field instanceof HTMLInputElement ? { type: field.type } : {}),
        ...(field.placeholder ? { placeholder: field.placeholder } : {}),
        invalid: field.getAttribute("aria-invalid") === "true",
        required: field.required,
        readOnly: field.readOnly,
      }
    },
    actions: {
      setValue: ({ value }) => {
        const field = ref.current
        if (!field || field.readOnly) throw new Error("The field is read-only.")
        setFieldValue(field, String(value ?? ""))
      },
      clear: () => {
        const field = ref.current
        if (!field || field.readOnly) throw new Error("The field is read-only.")
        setFieldValue(field, "")
      },
    },
  })
}

const checkedOf = (element: HTMLElement | null): boolean | "mixed" => {
  const value = element?.getAttribute("aria-checked")
  return value === "mixed" ? "mixed" : value === "true"
}

/** Registers an on and off control (Switch, Checkbox): checked, and toggle and setChecked actions that press it. */
export function useAgentToggle(ref: React.RefObject<HTMLElement | null>, { kind }: { kind: "switch" | "checkbox" }) {
  useAgentControl({
    kind,
    element: () => ref.current,
    state: () => ({ checked: checkedOf(ref.current) }),
    actions: {
      toggle: () => {
        if (ref.current) pressElement(ref.current)
      },
      setChecked: ({ value }) => {
        const element = ref.current
        if (element && checkedOf(element) !== Boolean(value)) pressElement(element)
      },
    },
  })
}

/**
 * Registers a one-of-many control (RadioGroup, Tabs) by its container: the selected value, the options, and a select
 * action that presses the option with that value.
 */
export function useAgentChoice(
  ref: React.RefObject<HTMLElement | null>,
  { kind, option, selected, valueOf }: { kind: "radiogroup" | "tabs"; option: string; selected: (element: HTMLElement) => boolean; valueOf: (element: HTMLElement) => string }
) {
  const options = () => [...(ref.current?.querySelectorAll<HTMLElement>(option) ?? [])]
  useAgentControl({
    kind,
    element: () => ref.current,
    state: () => {
      const list = options()
      const current = list.find(selected)
      return {
        value: current ? valueOf(current) : null,
        options: list.map((element) => ({ value: valueOf(element), label: accessibleName(element), disabled: isControlDisabled(element) })),
      }
    },
    actions: {
      select: ({ value }) => {
        const target = options().find((element) => valueOf(element) === String(value))
        if (!target) throw new Error(`No option ${String(value)}.`)
        if (isControlDisabled(target)) throw new Error(`${String(value)} is disabled.`)
        pressElement(target)
      },
    },
  })
}
