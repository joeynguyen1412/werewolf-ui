"use client"

import * as React from "react"
import { flushSync } from "react-dom"

export type AgentActionArgs = { value?: unknown }

/**
 * What an action may set off beyond the control itself: submit sends a form, reset clears one, destructive is a button
 * styled as a delete or remove, payment spends or moves money, approval grants something (an approval, access, a
 * permission). The bridge passes it to `allow` so the app can ask a person first. The first three are read from the
 * component; payment and approval only come from `data-agent-risk`, because nothing in the markup says what a plain
 * "Approve" or "Pay" button does.
 */
export type AgentRisk = "submit" | "reset" | "destructive" | "payment" | "approval"

const AGENT_RISKS: readonly string[] = ["submit", "reset", "destructive", "payment", "approval"]

/**
 * The risk an app marks on an element with `data-agent-risk`, or undefined when it marks none. A value that is not an
 * AgentRisk counts as destructive, so a typo never makes an action look safe.
 */
export function markedRisk(element: Element | null): AgentRisk | undefined {
  const value = element?.getAttribute("data-agent-risk")
  if (value === null || value === undefined) return undefined
  return AGENT_RISKS.includes(value) ? (value as AgentRisk) : "destructive"
}

export type AgentControl = {
  /**
   * Component kind as an agent should read it: input, textarea, select, switch, checkbox, radiogroup, slider, tabs,
   * combobox, datepicker, toggle, togglegroup, button, dialog, alertdialog, sheet, menu, toast, stepper, rating,
   * accordion, command, numberinput, counter, timepicker, composer, tokenizer, contextmenu, collapsible, tree,
   * sortablelist, link.
   */
  kind: string
  /** A name when the element's accessible name would be all of its text, as for a container. */
  name?: () => string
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
  /** What an action may set off, read when an agent asks to run it. Most controls have none. */
  risk?: (action: string, args: AgentActionArgs) => AgentRisk | undefined
}

/** What a component registers with. The AgentBridge provider supplies it; without one the context is null. */
export type AgentRegistry = { register: (control: AgentControl) => () => void }

export const AgentControlContext = React.createContext<AgentRegistry | null>(null)

/**
 * Set by a component that opens a DropdownMenu itself, as ContextMenu does from its own trigger: the menu registers
 * with this kind and name, stands for the owner's trigger while closed, and opens through the owner.
 */
export type AgentMenuOwner = { kind: string; name: () => string; trigger: () => HTMLElement | null; open: () => void }

export const AgentMenuOwnerContext = React.createContext<AgentMenuOwner | null>(null)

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

/** Only the names an author gave (aria-labelledby, aria-label), not the element's text, for containers. */
export function labelledName(element: HTMLElement): string {
  if (!element.hasAttribute("aria-labelledby") && !element.getAttribute("aria-label")?.trim()) return ""
  return accessibleName(element)
}

/**
 * The error text shown for an invalid control: its aria-errormessage, otherwise the parts of its aria-describedby that
 * are a Field error or an alert. Empty when the control is valid or shows no text.
 */
export function errorText(element: HTMLElement): string {
  if (element.getAttribute("aria-invalid") !== "true") return ""
  const doc = element.ownerDocument
  const read = (ids: string | null, keep: (node: HTMLElement) => boolean) =>
    (ids ?? "")
      .split(/\s+/)
      .map((id) => (id ? doc.getElementById(id) : null))
      .filter((node): node is HTMLElement => node !== null && keep(node))
      .map((node) => (node.textContent ?? "").replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join(" ")
  return (
    read(element.getAttribute("aria-errormessage"), () => true) ||
    read(element.getAttribute("aria-describedby"), (node) => node.getAttribute("data-slot") === "field-error" || node.getAttribute("role") === "alert")
  )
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
  {
    kind,
    sensitive = false,
    extra,
  }: { kind: "input" | "textarea" | "composer"; sensitive?: boolean; extra?: () => Record<string, unknown> }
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
        ...extra?.(),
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

/** A number from an agent's value: a number, or text that reads as one. */
function numberArg(value: unknown): number {
  const parsed = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value.trim()) : Number.NaN
  if (!Number.isFinite(parsed)) throw new Error(`${String(value)} is not a number.`)
  return parsed
}

/**
 * Registers a number field (NumberInput, Counter): its value and range, and setValue, stepUp and stepDown actions that
 * go through the component's own commit and step, so the value is clamped and rounded as typing and Enter would.
 * `elementRef` is what holds the field and its step buttons; the name and error text come from the field.
 */
export function useAgentNumber({
  kind,
  elementRef,
  inputRef,
  value,
  min,
  max,
  step,
  readOnly,
  set,
  stepBy,
  clearable,
}: {
  kind: "numberinput" | "counter"
  elementRef: React.RefObject<HTMLElement | null>
  inputRef: React.RefObject<HTMLInputElement | null>
  value: number | null
  min?: number
  max?: number
  step: number
  readOnly: boolean
  set: (value: number | null) => void
  stepBy: (direction: -1 | 1) => void
  clearable: boolean
}) {
  useAgentControl({
    kind,
    name: () => (inputRef.current ? accessibleName(inputRef.current) : ""),
    element: () => elementRef.current,
    state: () => {
      const input = inputRef.current
      const invalid = input?.getAttribute("aria-invalid") === "true"
      const error = input && invalid ? errorText(input) : ""
      return {
        value,
        ...(min !== undefined ? { min } : {}),
        ...(max !== undefined ? { max } : {}),
        step,
        invalid,
        ...(error ? { error } : {}),
        required: input?.required ?? false,
        ...(readOnly ? { readOnly: true } : {}),
      }
    },
    actions: readOnly
      ? {}
      : {
          setValue: ({ value: next }) => {
            if (next === null || next === undefined || next === "") {
              if (!clearable) throw new Error("The field needs a number.")
              flushSync(() => set(null))
              return
            }
            const parsed = numberArg(next)
            flushSync(() => set(parsed))
          },
          stepUp: () => flushSync(() => stepBy(1)),
          stepDown: () => flushSync(() => stepBy(-1)),
          ...(clearable ? { clear: () => flushSync(() => set(null)) } : {}),
        },
  })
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
  const room = (count: number) => {
    if (max !== undefined && count > max) throw new Error(`It takes at most ${max} values.`)
  }
  const text = (value: unknown) => {
    const next = typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : ""
    if (!next) throw new Error("Give a value as text.")
    return next
  }
  useAgentControl({
    kind: "tokenizer",
    element: () => inputRef.current,
    state: () => ({
      value: values,
      ...(max !== undefined ? { max } : {}),
      invalid: inputRef.current?.getAttribute("aria-invalid") === "true",
    }),
    actions: {
      add: ({ value }) => {
        const next = text(value)
        if (values.includes(next)) throw new Error(`${next} is already there.`)
        room(values.length + 1)
        flushSync(() => change([...values, next]))
      },
      remove: ({ value }) => {
        const target = text(value)
        if (!values.includes(target)) throw new Error(`No value ${target}.`)
        flushSync(() => change(values.filter((existing) => existing !== target)))
      },
      setValue: ({ value }) => {
        if (!Array.isArray(value)) throw new Error("Give the values as a list.")
        const next = [...new Set(value.map(text))]
        room(next.length)
        flushSync(() => change(next))
      },
      clear: () => flushSync(() => change([])),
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

const isPressed = (element: HTMLElement | null) => element?.getAttribute("aria-pressed") === "true"

/** Registers a two-state button (Toggle): pressed, and toggle and setPressed actions that press it. */
export function useAgentPressable(ref: React.RefObject<HTMLElement | null>) {
  useAgentControl({
    kind: "toggle",
    element: () => ref.current,
    state: () => ({ pressed: isPressed(ref.current) }),
    actions: {
      toggle: () => {
        if (ref.current) pressElement(ref.current)
      },
      setPressed: ({ value }) => {
        const element = ref.current
        if (element && isPressed(element) !== Boolean(value)) pressElement(element)
      },
    },
  })
}

/**
 * Registers a ToggleGroup by its container. A single group reports one value or null, a multiple group a list. Items
 * are found by `data-slot="toggle-group-item"` and read their value from `data-value`.
 */
export function useAgentToggleGroup(ref: React.RefObject<HTMLElement | null>, { type }: { type: "single" | "multiple" }) {
  const items = () => [...(ref.current?.querySelectorAll<HTMLElement>('[data-slot="toggle-group-item"]') ?? [])]
  // data-state, because a single group marks an on item with aria-checked and a multiple group with aria-pressed.
  const isOn = (element: HTMLElement) => element.getAttribute("data-state") === "on"
  const valueOf = (element: HTMLElement) => element.getAttribute("data-value") ?? ""
  const item = (value: unknown) => {
    const target = items().find((element) => valueOf(element) === String(value))
    if (!target) throw new Error(`No option ${String(value)}.`)
    if (isControlDisabled(target)) throw new Error(`${String(value)} is disabled.`)
    return target
  }
  useAgentControl({
    kind: "togglegroup",
    element: () => ref.current,
    state: () => {
      const list = items()
      const on = list.filter(isOn).map(valueOf)
      return {
        type,
        value: type === "single" ? (on[0] ?? null) : on,
        options: list.map((element) => ({ value: valueOf(element), label: accessibleName(element), disabled: isControlDisabled(element) })),
      }
    },
    actions: {
      select: ({ value }) => {
        const target = item(value)
        if (!isOn(target)) pressElement(target)
      },
      toggle: ({ value }) => pressElement(item(value)),
      setValue: ({ value }) => {
        if (type === "single") {
          if (value === null || value === undefined || value === "") {
            const current = items().find(isOn)
            if (current) pressElement(item(valueOf(current)))
            return
          }
          const target = item(value)
          if (!isOn(target)) pressElement(target)
          return
        }
        if (!Array.isArray(value)) throw new Error("Expected a list of values.")
        const wanted = value.map(String)
        for (const name of wanted) item(name)
        // Decided before the first press, so it does not depend on when the group re-renders.
        const changes = items().filter((element) => isOn(element) !== wanted.includes(valueOf(element)))
        for (const element of changes) item(valueOf(element))
        for (const element of changes) pressElement(element)
      },
    },
  })
}

export type AgentSelectOption = { value: string; label: string; disabled: boolean }

export type AgentSelectItemEntry = {
  value: string
  disabled: boolean
  element: () => HTMLElement | null
  label: () => string
}

export type AgentSelectBridge = {
  registerItem: (entry: AgentSelectItemEntry) => () => void
  registerPlaceholder: (text: string) => () => void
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
  const itemsRef = React.useRef(new Set<AgentSelectItemEntry>())
  const placeholdersRef = React.useRef(new Set<string>())

  const getOptions = (): AgentSelectOption[] => {
    const entries = [...itemsRef.current]
      .map((entry) => ({ entry, node: entry.element() }))
      .filter((pair): pair is { entry: AgentSelectItemEntry; node: HTMLElement } => pair.node !== null)
    entries.sort((a, b) => (a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    return entries.map(({ entry }) => ({
      value: entry.value,
      label: entry.label(),
      disabled: entry.disabled,
    }))
  }

  useAgentControl({
    kind: "select",
    element: () => triggerRef.current,
    state: () => {
      const trigger = triggerRef.current
      const placeholder = [...placeholdersRef.current].find(Boolean)
      return {
        value: value || null,
        ...(placeholder ? { placeholder } : {}),
        invalid: trigger?.getAttribute("aria-invalid") === "true",
        required: Boolean(required),
        options: getOptions(),
      }
    },
    actions: {
      select: ({ value: next }) => {
        if (next === undefined || next === null) throw new Error(`No option ${String(next)}.`)
        const key = String(next)
        const target = getOptions().find((option) => option.value === key)
        if (!target) throw new Error(`No option ${key}.`)
        if (target.disabled) throw new Error(`${key} is disabled.`)
        flushSync(() => onSelect(target.value))
      },
    },
  })

  return React.useMemo<AgentSelectBridge>(
    () => ({
      registerItem: (entry) => {
        itemsRef.current.add(entry)
        return () => {
          itemsRef.current.delete(entry)
        }
      },
      registerPlaceholder: (text) => {
        placeholdersRef.current.add(text)
        return () => {
          placeholdersRef.current.delete(text)
        }
      },
    }),
    [],
  )
}

function decimalCount(value: number): number {
  const parts = String(value).split(".")
  return parts[1]?.length ?? 0
}

function roundToPrecision(value: number, precision: number): number {
  const factor = 10 ** precision
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function snapSliderValue(raw: number, min: number, max: number, step: number): number {
  if (max <= min) return min
  const clamped = Math.min(max, Math.max(min, raw))
  if (!(step > 0)) return clamped
  const precision = Math.max(decimalCount(min), decimalCount(step))
  const stepped = roundToPrecision(Math.round((clamped - min) / step) * step + min, precision)
  return Math.min(max, Math.max(min, stepped))
}

/** Registers a single or range Slider, exposing bounds and step and committing snapped values through its handlers. */
export function useAgentSlider({
  elementRef,
  values,
  min,
  max,
  step,
  orientation,
  minStepsBetweenThumbs = 0,
  preserveThumbOrder = false,
  onCommit,
}: {
  elementRef: React.RefObject<HTMLElement | null>
  values: number[]
  min: number
  max: number
  step: number
  orientation: "horizontal" | "vertical"
  minStepsBetweenThumbs?: number
  preserveThumbOrder?: boolean
  onCommit: (next: number[]) => void
}) {
  const resolveElement = () => {
    const root = elementRef.current
    if (!root) return null
    if (values.length > 1) return root
    return root.querySelector<HTMLElement>('[role="slider"]') ?? root
  }

  const commitIfChanged = (next: number[]) => {
    if (next.length === values.length && next.every((v, i) => v === values[i])) return
    flushSync(() => onCommit(next))
  }

  const stepThumb = (direction: 1 | -1, thumbArg: unknown) => {
    if (values.length === 0) throw new Error("Slider has no thumbs.")
    let index = 0
    if (thumbArg !== undefined && thumbArg !== null) {
      if (typeof thumbArg !== "number" || !Number.isInteger(thumbArg) || thumbArg < 0 || thumbArg >= values.length) {
        throw new Error(`No thumb at index ${String(thumbArg)}.`)
      }
      index = thumbArg
    }
    const delta = (step > 0 ? step : 1) * direction
    const minDist = minStepsBetweenThumbs * (step > 0 ? step : 1)
    let candidate = snapSliderValue(values[index] + delta, min, max, step)
    if (preserveThumbOrder) {
      const lower = values[index - 1] === undefined ? min : values[index - 1] + minDist
      const upper = values[index + 1] === undefined ? max : values[index + 1] - minDist
      candidate = snapSliderValue(Math.min(upper, Math.max(lower, candidate)), min, max, step)
      const next = [...values]
      next[index] = candidate
      commitIfChanged(next)
      return
    }
    const next = [...values]
    next[index] = candidate
    next.sort((a, b) => a - b)
    if (minDist > 0) {
      for (let i = 0; i < next.length - 1; i++) {
        if (next[i + 1] - next[i] < minDist - 1e-9) return
      }
    }
    commitIfChanged(next)
  }

  useAgentControl({
    kind: "slider",
    element: resolveElement,
    state: () => ({
      value: [...values],
      min,
      max,
      step,
      orientation,
    }),
    actions: {
      setValue: ({ value: raw }) => {
        if (values.length === 0) throw new Error("Slider has no thumbs.")
        let parsed: number[]
        if (values.length === 1) {
          if (typeof raw === "number") parsed = [raw]
          else if (Array.isArray(raw) && raw.length === 1 && typeof raw[0] === "number") parsed = [raw[0]]
          else throw new Error("Expected a finite number or single-element number array.")
        } else {
          if (!Array.isArray(raw) || raw.length !== values.length) {
            throw new Error(`Expected an array of ${values.length} numbers.`)
          }
          parsed = raw as number[]
        }
        if (parsed.some((n) => typeof n !== "number" || !Number.isFinite(n))) {
          throw new Error("Slider values must be finite numbers.")
        }
        const next = parsed.map((n) => snapSliderValue(n, min, max, step)).sort((a, b) => a - b)
        const minDist = minStepsBetweenThumbs * (step > 0 ? step : 1)
        if (minDist > 0) {
          for (let i = 0; i < next.length - 1; i++) {
            if (next[i + 1] - next[i] < minDist - 1e-9) {
              throw new Error("Slider thumbs are closer than minStepsBetweenThumbs.")
            }
          }
        }
        commitIfChanged(next)
      },
      stepUp: ({ value: thumbIndex }) => stepThumb(1, thumbIndex),
      stepDown: ({ value: thumbIndex }) => stepThumb(-1, thumbIndex),
    },
  })
}

export type AgentComboboxOption = { value: string; label: string; disabled: boolean }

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
  useAgentControl({
    kind: "combobox",
    element: () => inputRef.current,
    state: () => {
      const input = inputRef.current
      const placeholder = input?.getAttribute("placeholder")?.trim()
      return {
        value: value || null,
        ...(placeholder ? { placeholder } : {}),
        invalid: input?.getAttribute("aria-invalid") === "true",
        options,
      }
    },
    actions: {
      select: ({ value: next }) => {
        if (inputRef.current?.readOnly) throw new Error("The field is read-only.")
        if (next === undefined || next === null) throw new Error(`No option ${String(next)}.`)
        const key = String(next)
        const target = options.find((option) => option.value === key)
        if (!target) throw new Error(`No option ${key}.`)
        if (target.disabled) throw new Error(`${key} is disabled.`)
        flushSync(() => onSelect(target))
      },
      clear: () => {
        if (inputRef.current?.readOnly) throw new Error("The field is read-only.")
        flushSync(() => onClear())
      },
    },
  })
}

export type AgentDateRange = { from?: Date; to?: Date }

function toIsoDate(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, "0")
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function parseIsoDate(input: unknown): Date {
  if (typeof input !== "string") throw new Error("Expected a YYYY-MM-DD date string.")
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim())
  if (!match) throw new Error(`Invalid date "${input}". Expected YYYY-MM-DD.`)
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  // Local calendar fields avoid the UTC midnight day shift in western timezones.
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error(`Invalid calendar date "${input}".`)
  }
  return date
}

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

type DateLimits = { minDate?: Date; maxDate?: Date; disabled?: boolean | ((date: Date) => boolean) }

function validateCalendarDate(date: Date, { minDate, maxDate, disabled }: DateLimits) {
  const day = startOfLocalDay(date)
  if (minDate && day < startOfLocalDay(minDate)) {
    throw new Error(`Date ${toIsoDate(date)} is before minimum ${toIsoDate(minDate)}.`)
  }
  if (maxDate && day > startOfLocalDay(maxDate)) {
    throw new Error(`Date ${toIsoDate(date)} is after maximum ${toIsoDate(maxDate)}.`)
  }
  if (disabled === true || (typeof disabled === "function" && disabled(date))) {
    throw new Error(`Date ${toIsoDate(date)} is disabled.`)
  }
}

function validateCalendarRange(from: Date, to: Date | undefined, limits: DateLimits) {
  validateCalendarDate(from, limits)
  if (!to) return
  if (startOfLocalDay(to) < startOfLocalDay(from)) {
    throw new Error(`Range end ${toIsoDate(to)} is before start ${toIsoDate(from)}.`)
  }
  validateCalendarDate(to, limits)
  if (typeof limits.disabled === "function") {
    const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate())
    const end = startOfLocalDay(to)
    while (cursor.getTime() <= end) {
      if (limits.disabled(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()))) {
        throw new Error(`Date ${toIsoDate(cursor)} in range is disabled.`)
      }
      cursor.setDate(cursor.getDate() + 1)
    }
  }
}

/** Registers a single or range DatePicker trigger using local ISO YYYY-MM-DD dates. */
export function useAgentDatePicker({
  triggerRef,
  mode,
  value,
  placeholder,
  minDate,
  maxDate,
  disabled,
  onCommit,
}: {
  triggerRef: React.RefObject<HTMLElement | null>
  mode: "single" | "range"
  value: Date | AgentDateRange | undefined
  placeholder?: string
  minDate?: Date
  maxDate?: Date
  disabled?: boolean | ((date: Date) => boolean)
  onCommit: (next: Date | { from: Date; to?: Date } | undefined) => void
}) {
  useAgentControl({
    kind: "datepicker",
    element: () => triggerRef.current,
    state: () => {
      const trigger = triggerRef.current
      let formatted: string | { from: string | null; to: string | null } | null = null
      if (mode === "range") {
        const range = value as AgentDateRange | undefined
        if (range?.from) {
          formatted = {
            from: toIsoDate(range.from),
            to: range.to ? toIsoDate(range.to) : null,
          }
        }
      } else if (value instanceof Date) {
        formatted = toIsoDate(value)
      }
      return {
        mode,
        value: formatted,
        ...(placeholder ? { placeholder } : {}),
        invalid: trigger?.getAttribute("aria-invalid") === "true",
      }
    },
    actions: {
      setValue: ({ value: raw }) => {
        if (mode === "range") {
          if (typeof raw !== "object" || raw === null || !("from" in raw)) {
            throw new Error('Expected { from: "YYYY-MM-DD", to?: "YYYY-MM-DD" }.')
          }
          const { from: rawFrom, to: rawTo } = raw as { from: unknown; to?: unknown }
          const from = parseIsoDate(rawFrom)
          const to = rawTo === undefined || rawTo === null ? undefined : parseIsoDate(rawTo)
          validateCalendarRange(from, to, { minDate, maxDate, disabled })
          flushSync(() => onCommit(to ? { from, to } : { from, to: undefined }))
          return
        }
        const date = parseIsoDate(raw)
        validateCalendarDate(date, { minDate, maxDate, disabled })
        flushSync(() => onCommit(date))
      },
      clear: () => {
        flushSync(() => onCommit(undefined))
      },
    },
  })
}

/** The text of an element's aria-describedby, joined. */
export function describedText(element: HTMLElement): string {
  const doc = element.ownerDocument
  return (element.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .map((id) => (id ? (doc.getElementById(id)?.textContent ?? "") : ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
}

/** Presses Escape on an element, which closes the topmost layer the way the key does. */
export function pressEscape(element: HTMLElement) {
  element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }))
}

/**
 * Registers an open Dialog, AlertDialog or Sheet by its content, which mounts only while open: its title as the name,
 * its description, and a close action that presses Escape, so the layer's own Escape handling decides.
 */
export function useAgentLayer(ref: React.RefObject<HTMLElement | null>, { kind }: { kind: "dialog" | "alertdialog" | "sheet" }) {
  // A layer that is playing its exit animation is already closed for an agent.
  const open = () => {
    const element = ref.current
    return element && element.getAttribute("data-state") !== "closed" ? element : null
  }
  useAgentControl({
    kind,
    name: () => {
      const element = open()
      return element ? labelledName(element) || kind : kind
    },
    element: open,
    state: () => {
      const element = open()
      if (!element) return {}
      const description = describedText(element)
      return { open: true, ...(description ? { description } : {}) }
    },
    actions: {
      close: () => {
        const element = open()
        if (!element) throw new Error("The layer is closed.")
        pressEscape(element)
      },
    },
  })
}
