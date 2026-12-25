// What React's and Vue's AgentBridge share: the control types, how a control reads and acts on the page, the controls
// each component registers, and the bridge that lists them and runs an agent's requests. No framework code.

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

/**
 * Set by a component that opens a DropdownMenu itself, as ContextMenu does from its own trigger: the menu registers
 * with this kind and name, stands for the owner's trigger while closed, and opens through the owner.
 */
export type AgentMenuOwner = { kind: string; name: () => string; trigger: () => HTMLElement | null; open: () => void }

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

/** Sets a field's value the way typing does, so the component's own change handler runs. */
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

/** A number from an agent's value: a number, or text that reads as one. */
export function numberArg(value: unknown): number {
  const parsed = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value.trim()) : Number.NaN
  if (!Number.isFinite(parsed)) throw new Error(`${String(value)} is not a number.`)
  return parsed
}

export const checkedOf = (element: HTMLElement | null): boolean | "mixed" => {
  const value = element?.getAttribute("aria-checked")
  return value === "mixed" ? "mixed" : value === "true"
}

export const isPressed = (element: HTMLElement | null) => element?.getAttribute("aria-pressed") === "true"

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

function decimalCount(value: number): number {
  const parts = String(value).split(".")
  return parts[1]?.length ?? 0
}

function roundToPrecision(value: number, precision: number): number {
  const factor = 10 ** precision
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function snapSliderValue(raw: number, min: number, max: number, step: number): number {
  if (max <= min) return min
  const clamped = Math.min(max, Math.max(min, raw))
  if (!(step > 0)) return clamped
  const precision = Math.max(decimalCount(min), decimalCount(step))
  const stepped = roundToPrecision(Math.round((clamped - min) / step) * step + min, precision)
  return Math.min(max, Math.max(min, stepped))
}

export type AgentComboboxOption = { value: string; label: string; disabled: boolean }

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

// The controls each component registers, built from getters so React and Vue share them. React passes values read in
// its render; Vue passes reactive reads. A commit callback changes the component's own state, as a person's input does.

/** A control whose kind, actions and sensitivity are read again each time the bridge looks, from the latest getters. */
export function defineAgentControl(read: () => AgentControl): AgentControl {
  return {
    get kind() {
      return read().kind
    },
    get sensitive() {
      return read().sensitive
    },
    name: () => read().name?.() ?? "",
    element: () => read().element(),
    state: () => read().state(),
    risk: (action, args) => read().risk?.(action, args),
    get actions() {
      return read().actions
    },
  }
}

/** A text field: its value, and setValue and clear actions that type into it. */
export function fieldControl(
  field: () => HTMLInputElement | HTMLTextAreaElement | null,
  { kind, sensitive = false, extra }: { kind: "input" | "textarea" | "composer"; sensitive?: boolean; extra?: () => Record<string, unknown> },
): AgentControl {
  return {
    kind,
    sensitive,
    element: field,
    state: () => {
      const current = field()
      if (!current) return {}
      return {
        value: current.value,
        ...(current instanceof HTMLInputElement ? { type: current.type } : {}),
        ...(current.placeholder ? { placeholder: current.placeholder } : {}),
        invalid: current.getAttribute("aria-invalid") === "true",
        required: current.required,
        readOnly: current.readOnly,
        ...extra?.(),
      }
    },
    actions: {
      setValue: ({ value }) => {
        const current = field()
        if (!current || current.readOnly) throw new Error("The field is read-only.")
        setFieldValue(current, String(value ?? ""))
      },
      clear: () => {
        const current = field()
        if (!current || current.readOnly) throw new Error("The field is read-only.")
        setFieldValue(current, "")
      },
    },
  }
}

export type AgentNumberOptions = {
  kind: "numberinput" | "counter"
  element: () => HTMLElement | null
  input: () => HTMLInputElement | null
  value: number | null
  min?: number
  max?: number
  step: number
  readOnly: boolean
  set: (value: number | null) => void
  stepBy: (direction: -1 | 1) => void
  clearable: boolean
}

/**
 * A number field (NumberInput, Counter): its value and range, and setValue, stepUp and stepDown actions that go through
 * the component's own commit and step, so the value is clamped and rounded as typing and Enter would. `element` holds
 * the field and its step buttons; the name and error text come from the field.
 */
export function numberControl({ kind, element, input, value, min, max, step, readOnly, set, stepBy, clearable }: AgentNumberOptions): AgentControl {
  return {
    kind,
    name: () => {
      const field = input()
      return field ? accessibleName(field) : ""
    },
    element,
    state: () => {
      const field = input()
      const invalid = field?.getAttribute("aria-invalid") === "true"
      const error = field && invalid ? errorText(field) : ""
      return {
        value,
        ...(min !== undefined ? { min } : {}),
        ...(max !== undefined ? { max } : {}),
        step,
        invalid,
        ...(error ? { error } : {}),
        required: field?.required ?? false,
        ...(readOnly ? { readOnly: true } : {}),
      }
    },
    actions: readOnly
      ? {}
      : {
          setValue: ({ value: next }) => {
            if (next === null || next === undefined || next === "") {
              if (!clearable) throw new Error("The field needs a number.")
              set(null)
              return
            }
            set(numberArg(next))
          },
          stepUp: () => stepBy(1),
          stepDown: () => stepBy(-1),
          ...(clearable ? { clear: () => set(null) } : {}),
        },
  }
}

/**
 * A list of typed values (Tokenizer): the values and their cap, and add, remove, setValue and clear actions that change
 * the list through the component's own change handler.
 */
export function tokensControl({
  input,
  values,
  max,
  change,
}: {
  input: () => HTMLInputElement | null
  values: string[]
  max?: number
  change: (next: string[]) => void
}): AgentControl {
  const room = (count: number) => {
    if (max !== undefined && count > max) throw new Error(`It takes at most ${max} values.`)
  }
  const text = (value: unknown) => {
    const next = typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : ""
    if (!next) throw new Error("Give a value as text.")
    return next
  }
  return {
    kind: "tokenizer",
    element: input,
    state: () => ({
      value: values,
      ...(max !== undefined ? { max } : {}),
      invalid: input()?.getAttribute("aria-invalid") === "true",
    }),
    actions: {
      add: ({ value }) => {
        const next = text(value)
        if (values.includes(next)) throw new Error(`${next} is already there.`)
        room(values.length + 1)
        change([...values, next])
      },
      remove: ({ value }) => {
        const target = text(value)
        if (!values.includes(target)) throw new Error(`No value ${target}.`)
        change(values.filter((existing) => existing !== target))
      },
      setValue: ({ value }) => {
        if (!Array.isArray(value)) throw new Error("Give the values as a list.")
        const next = [...new Set(value.map(text))]
        room(next.length)
        change(next)
      },
      clear: () => change([]),
    },
  }
}

/** An on and off control (Switch, Checkbox): checked, and toggle and setChecked actions that press it. */
export function toggleControl(element: () => HTMLElement | null, { kind }: { kind: "switch" | "checkbox" }): AgentControl {
  return {
    kind,
    element,
    state: () => ({ checked: checkedOf(element()) }),
    actions: {
      toggle: () => {
        const current = element()
        if (current) pressElement(current)
      },
      setChecked: ({ value }) => {
        const current = element()
        if (current && checkedOf(current) !== Boolean(value)) pressElement(current)
      },
    },
  }
}

/**
 * A one-of-many control (RadioGroup, Tabs) by its container: the selected value, the options, and a select action that
 * presses the option with that value.
 */
export function choiceControl(
  container: () => HTMLElement | null,
  { kind, option, selected, valueOf }: { kind: "radiogroup" | "tabs"; option: string; selected: (element: HTMLElement) => boolean; valueOf: (element: HTMLElement) => string },
): AgentControl {
  const options = () => [...(container()?.querySelectorAll<HTMLElement>(option) ?? [])]
  return {
    kind,
    element: container,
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
  }
}

/** A two-state button (Toggle): pressed, and toggle and setPressed actions that press it. */
export function pressableControl(element: () => HTMLElement | null): AgentControl {
  return {
    kind: "toggle",
    element,
    state: () => ({ pressed: isPressed(element()) }),
    actions: {
      toggle: () => {
        const current = element()
        if (current) pressElement(current)
      },
      setPressed: ({ value }) => {
        const current = element()
        if (current && isPressed(current) !== Boolean(value)) pressElement(current)
      },
    },
  }
}

/**
 * A ToggleGroup by its container. A single group reports one value or null, a multiple group a list. Items are found by
 * `data-slot="toggle-group-item"` and read their value from `data-value`.
 */
export function toggleGroupControl(container: () => HTMLElement | null, { type }: { type: "single" | "multiple" }): AgentControl {
  const items = () => [...(container()?.querySelectorAll<HTMLElement>('[data-slot="toggle-group-item"]') ?? [])]
  // data-state, because a single group marks an on item with aria-checked and a multiple group with aria-pressed.
  const isOn = (element: HTMLElement) => element.getAttribute("data-state") === "on"
  const valueOf = (element: HTMLElement) => element.getAttribute("data-value") ?? ""
  const item = (value: unknown) => {
    const target = items().find((element) => valueOf(element) === String(value))
    if (!target) throw new Error(`No option ${String(value)}.`)
    if (isControlDisabled(target)) throw new Error(`${String(value)} is disabled.`)
    return target
  }
  return {
    kind: "togglegroup",
    element: container,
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
  }
}

/** The items and placeholders a Select's parts register, so a snapshot sees every option even while closed. */
export function selectParts() {
  const items = new Set<AgentSelectItemEntry>()
  const placeholders = new Set<string>()
  const options = (): AgentSelectOption[] => {
    const entries = [...items]
      .map((entry) => ({ entry, node: entry.element() }))
      .filter((pair): pair is { entry: AgentSelectItemEntry; node: HTMLElement } => pair.node !== null)
    entries.sort((a, b) => (a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    return entries.map(({ entry }) => ({ value: entry.value, label: entry.label(), disabled: entry.disabled }))
  }
  const bridge: AgentSelectBridge = {
    registerItem: (entry) => {
      items.add(entry)
      return () => {
        items.delete(entry)
      }
    },
    registerPlaceholder: (text) => {
      placeholders.add(text)
      return () => {
        placeholders.delete(text)
      }
    },
  }
  return { bridge, options, placeholder: () => [...placeholders].find(Boolean) }
}

/** A Select by its trigger, with the options its items registered, and a select action through its own change. */
export function selectControl({
  trigger,
  parts,
  value,
  required,
  onSelect,
}: {
  trigger: () => HTMLElement | null
  parts: ReturnType<typeof selectParts>
  value: string | undefined
  required?: boolean
  onSelect: (value: string) => void
}): AgentControl {
  return {
    kind: "select",
    element: trigger,
    state: () => {
      const placeholder = parts.placeholder()
      return {
        value: value || null,
        ...(placeholder ? { placeholder } : {}),
        invalid: trigger()?.getAttribute("aria-invalid") === "true",
        required: Boolean(required),
        options: parts.options(),
      }
    },
    actions: {
      select: ({ value: next }) => {
        if (next === undefined || next === null) throw new Error(`No option ${String(next)}.`)
        const key = String(next)
        const target = parts.options().find((option) => option.value === key)
        if (!target) throw new Error(`No option ${key}.`)
        if (target.disabled) throw new Error(`${key} is disabled.`)
        onSelect(target.value)
      },
    },
  }
}

export type AgentSliderOptions = {
  element: () => HTMLElement | null
  values: number[]
  min: number
  max: number
  step: number
  orientation: "horizontal" | "vertical"
  minStepsBetweenThumbs?: number
  preserveThumbOrder?: boolean
  onCommit: (next: number[]) => void
}

/** A single or range Slider, exposing bounds and step and committing snapped values through its handlers. */
export function sliderControl({
  element,
  values,
  min,
  max,
  step,
  orientation,
  minStepsBetweenThumbs = 0,
  preserveThumbOrder = false,
  onCommit,
}: AgentSliderOptions): AgentControl {
  const resolveElement = () => {
    const root = element()
    if (!root) return null
    if (values.length > 1) return root
    return root.querySelector<HTMLElement>('[role="slider"]') ?? root
  }

  const commitIfChanged = (next: number[]) => {
    if (next.length === values.length && next.every((v, i) => v === values[i])) return
    onCommit(next)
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

  return {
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
  }
}

/** A Combobox input with its options, select and clear actions. */
export function comboboxControl({
  input,
  value,
  options,
  onSelect,
  onClear,
}: {
  input: () => HTMLInputElement | null
  value: string
  options: AgentComboboxOption[]
  onSelect: (option: AgentComboboxOption) => void
  onClear: () => void
}): AgentControl {
  return {
    kind: "combobox",
    element: input,
    state: () => {
      const field = input()
      const placeholder = field?.getAttribute("placeholder")?.trim()
      return {
        value: value || null,
        ...(placeholder ? { placeholder } : {}),
        invalid: field?.getAttribute("aria-invalid") === "true",
        options,
      }
    },
    actions: {
      select: ({ value: next }) => {
        if (input()?.readOnly) throw new Error("The field is read-only.")
        if (next === undefined || next === null) throw new Error(`No option ${String(next)}.`)
        const key = String(next)
        const target = options.find((option) => option.value === key)
        if (!target) throw new Error(`No option ${key}.`)
        if (target.disabled) throw new Error(`${key} is disabled.`)
        onSelect(target)
      },
      clear: () => {
        if (input()?.readOnly) throw new Error("The field is read-only.")
        onClear()
      },
    },
  }
}

export type AgentDatePickerOptions = {
  trigger: () => HTMLElement | null
  mode: "single" | "range"
  value: Date | AgentDateRange | undefined
  placeholder?: string
  minDate?: Date
  maxDate?: Date
  disabled?: boolean | ((date: Date) => boolean)
  onCommit: (next: Date | { from: Date; to?: Date } | undefined) => void
}

/** A single or range DatePicker trigger, with local ISO YYYY-MM-DD dates. */
export function datePickerControl({ trigger, mode, value, placeholder, minDate, maxDate, disabled, onCommit }: AgentDatePickerOptions): AgentControl {
  return {
    kind: "datepicker",
    element: trigger,
    state: () => {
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
        invalid: trigger()?.getAttribute("aria-invalid") === "true",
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
          onCommit(to ? { from, to } : { from, to: undefined })
          return
        }
        const date = parseIsoDate(raw)
        validateCalendarDate(date, { minDate, maxDate, disabled })
        onCommit(date)
      },
      clear: () => onCommit(undefined),
    },
  }
}

/**
 * An Accordion, by its root: which sections are open, and expand, collapse and toggle actions that press a section's
 * trigger. A section is named by its AccordionItem value or by its trigger's label.
 */
export function accordionControl(root: () => HTMLElement | null, { type }: { type: "single" | "multiple" }): AgentControl {
  const sections = () => {
    const current = root()
    if (!current) return []
    return [...current.querySelectorAll<HTMLElement>('[data-slot="accordion-item"]')]
      .filter((item) => item.closest('[data-slot="accordion"]') === current)
      .map((item) => {
        const trigger = [...item.querySelectorAll<HTMLElement>('[data-slot="accordion-trigger"]')].find(
          (candidate) => candidate.closest('[data-slot="accordion-item"]') === item,
        )
        return { item, trigger, value: item.getAttribute("data-value") ?? "", open: item.getAttribute("data-state") === "open" }
      })
  }
  const section = (value: unknown) => {
    const target = sections().find((entry) => entry.value === String(value) || (entry.trigger && accessibleName(entry.trigger) === String(value)))
    if (!target?.trigger) throw new Error(`No section ${String(value)}.`)
    if (isControlDisabled(target.trigger)) throw new Error(`${String(value)} is disabled.`)
    return target as typeof target & { trigger: HTMLElement }
  }
  return {
    kind: "accordion",
    name: () => {
      const current = root()
      return (current ? labelledName(current) : "") || "accordion"
    },
    element: root,
    state: () => {
      const list = sections()
      const open = list.filter((entry) => entry.open).map((entry) => entry.value)
      return {
        type,
        value: type === "single" ? (open[0] ?? null) : open,
        items: list.map((entry) => ({
          value: entry.value,
          label: entry.trigger ? accessibleName(entry.trigger) : "",
          open: entry.open,
          disabled: entry.trigger ? isControlDisabled(entry.trigger) : true,
        })),
      }
    },
    actions: {
      expand: ({ value }) => {
        const target = section(value)
        if (!target.open) pressElement(target.trigger)
      },
      collapse: ({ value }) => {
        const target = section(value)
        if (target.open) pressElement(target.trigger)
      },
      toggle: ({ value }) => pressElement(section(value).trigger),
    },
  }
}

const AGENT_MENU_ITEM_KINDS: Record<string, string> = { menuitem: "item", menuitemcheckbox: "checkbox", menuitemradio: "radio" }

// The app's data-agent-risk on an item wins, so an Approve or Pay item can say so; otherwise a destructive item is one.
function menuItemRisk(item: HTMLElement): AgentRisk | undefined {
  return markedRisk(item) ?? (item.hasAttribute("data-destructive") ? "destructive" : undefined)
}

// The label a person reads, without the shortcut drawn at the end of the item.
function menuItemLabel(item: HTMLElement) {
  const textValue = item.getAttribute("data-text-value")
  if (textValue) return textValue.trim()
  // Text and elements only: a framework's placeholder comments carry text of their own.
  return [...item.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE)
    .filter((node) => !(node instanceof HTMLElement && node.matches('[data-slot="dropdown-menu-shortcut"]')))
    .map((node) => node.textContent ?? "")
    .join("")
    .replace(/\s+/g, " ")
    .trim()
}

export type AgentMenuOptions = {
  /** Whether the menu is open now. */
  open: boolean
  /** The open menu surface, or null while closed. */
  surface: () => HTMLElement | null
  /** The menu's own trigger. */
  trigger: () => HTMLElement | null
  /** A component that opens the menu itself, as ContextMenu does from its own trigger. */
  owner?: AgentMenuOwner | null
}

/**
 * A DropdownMenu, by its trigger while closed and by its open surface while open (the rest of the page, the trigger
 * included, is hidden then). The open menu lists its items; open, close and select press the trigger, Escape and the
 * item, as a person does. Items of submenus are not listed. A menu owner (ContextMenu) supplies the kind, the name, the
 * closed element and the way to open.
 */
export function menuControl({ open, surface, trigger, owner }: AgentMenuOptions): AgentControl {
  const items = (menu: HTMLElement) =>
    [...menu.querySelectorAll<HTMLElement>("[role]")].filter(
      (element) => element.getAttribute("role")! in AGENT_MENU_ITEM_KINDS && element.closest('[role="menu"]') === menu,
    )
  const item = (value: unknown) => {
    const menu = surface()
    if (!menu) throw new Error("The menu is closed. Run open first.")
    const target = items(menu).find((element) => menuItemLabel(element) === String(value))
    if (!target) throw new Error(`No item ${String(value)}.`)
    if (target.hasAttribute("data-disabled")) throw new Error(`${String(value)} is disabled.`)
    return target
  }
  return {
    kind: owner?.kind ?? "menu",
    name: () => {
      if (owner) return owner.name()
      const current = trigger()
      return current ? accessibleName(current) : ""
    },
    element: () => surface() ?? (owner ? owner.trigger() : trigger()),
    state: () => {
      const menu = surface()
      if (!menu) return { open: false }
      return {
        open: true,
        items: items(menu).map((element) => {
          const checked = element.getAttribute("aria-checked")
          return {
            label: menuItemLabel(element),
            kind: AGENT_MENU_ITEM_KINDS[element.getAttribute("role")!],
            disabled: element.hasAttribute("data-disabled"),
            ...(checked !== null ? { checked: checked === "mixed" ? "mixed" : checked === "true" } : {}),
            ...(menuItemRisk(element) ? { risk: menuItemRisk(element) } : {}),
            ...(element.matches('[data-slot="dropdown-menu-sub-trigger"]') ? { submenu: true } : {}),
          }
        }),
      }
    },
    risk: (action, { value }) => {
      if (action !== "select") return undefined
      const menu = surface()
      const target = menu ? items(menu).find((element) => menuItemLabel(element) === String(value)) : undefined
      return target ? menuItemRisk(target) : undefined
    },
    actions: {
      open: () => {
        if (open) return
        if (owner) return owner.open()
        const current = trigger()
        if (current) pressElement(current)
      },
      close: () => {
        const menu = surface()
        if (menu) pressEscape(menu)
      },
      select: ({ value }) => pressElement(item(value)),
    },
  }
}

/**
 * An open Dialog, AlertDialog or Sheet by its content, which mounts only while open: its title as the name, its
 * description, and a close action that presses Escape, so the layer's own Escape handling decides.
 */
export function layerControl(content: () => HTMLElement | null, { kind }: { kind: "dialog" | "alertdialog" | "sheet" }): AgentControl {
  // A layer that is playing its exit animation is already closed for an agent.
  const open = () => {
    const element = content()
    return element && element.getAttribute("data-state") !== "closed" ? element : null
  }
  return {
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
  }
}

export type AgentSnapshotEntry = {
  /** Stable name: the accessible name, with " (2)", " (3)" for repeats in page order. Pass it to invoke. */
  name: string
  kind: string
  state: Record<string, unknown>
  actions: string[]
  disabled: boolean
}

export type AgentRequest = {
  name: string
  action: string
  args: AgentActionArgs
  kind: string
  source: "agent"
  /**
   * Set when the action may submit or reset a form or delete something (a destructive Button or menu item), so `allow`
   * can ask a person first.
   */
  risk?: AgentRisk
}

export type AgentResult =
  | { ok: true; entry: AgentSnapshotEntry | null }
  | { ok: false; reason: "read-only" | "refused" | "not-found" | "unknown-action" | "disabled" | "failed"; message: string }

export type AgentBridgeApi = {
  version: 1
  snapshot: () => AgentSnapshotEntry[]
  invoke: (name: string, action: string, args?: AgentActionArgs) => Promise<AgentResult>
}

export type AgentBridgeOptions = {
  /**
   * Approves or refuses each action. Without it the bridge is read-only: snapshot works, invoke refuses. Return false to
   * refuse.
   */
  allow?: (request: AgentRequest) => boolean | Promise<boolean>
  /** Every request, allowed or refused, with its result, so the app can log it. */
  onRequest?: (request: AgentRequest, result: AgentResult) => void
}

// Button stays a server component, so it cannot register with a hook. The bridge finds it in the page instead. An
// AlertDialog's own buttons are Buttons with their own slot names, and a trigger or close part given a Button through
// asChild puts its slot name on the Button, which keeps its data-variant. The triggers that open a Sidebar group or a
// Navbar submenu are listed the same way, with expanded, so an agent can reach the links behind them. The other buttons
// components draw themselves (a Table column's sort, a Token's remove, a pressable List row and its swipe actions) are
// found the same way, and so is any element the app marks with data-agent-control, for a row or a tile it draws itself.
const BUTTON_PART_SLOTS = ["dialog-trigger", "dialog-close", "alert-dialog-trigger", "sheet-trigger", "sheet-close", "popover-trigger", "popover-close"]
const BUTTON_SELECTOR = [
  'button[data-slot="button"]',
  'button[data-slot="alert-dialog-action"]',
  'button[data-slot="alert-dialog-cancel"]',
  'button[data-slot="sidebar-group-trigger"]',
  'button[data-slot="navbar-submenu-trigger"]',
  'button[data-slot="table-sort"]',
  'button[data-slot="token-remove"]',
  'button[data-slot="list-item"]',
  'button[data-slot="list-swipe-action"]',
  ...BUTTON_PART_SLOTS.map((slot) => `button[data-slot="${slot}"][data-variant]`),
].join(", ")

/** The attribute an app puts on an element it draws itself (a row, a tile, a chip) so the bridge lists it. */
const MARKED_SELECTOR = "[data-agent-control]"

const text = (node: Element | null) => (node?.textContent ?? "").replace(/\s+/g, " ").trim()

function buttonRisk(button: HTMLElement): AgentRisk | undefined {
  const marked = markedRisk(button)
  if (marked) return marked
  if ((button.getAttribute("data-variant") ?? "").startsWith("destructive")) return "destructive"
  if (button.matches('[data-slot="list-swipe-action"][data-tone="danger"]')) return "destructive"
  if (button instanceof HTMLButtonElement && button.type === "submit") return "submit"
  if (button instanceof HTMLButtonElement && button.type === "reset") return "reset"
  return undefined
}

/** A pressable List row is named by its title, not by all of its text; other buttons use their accessible name. */
function buttonName(button: HTMLElement) {
  if (button.matches('[data-slot="list-item"]')) return text(button.querySelector('[data-slot="list-title"]'))
  return ""
}

/** aria-pressed, aria-selected and aria-current, when the element carries them, as a person reads them. */
function ariaState(element: HTMLElement) {
  const pressed = element.getAttribute("aria-pressed")
  const selected = element.getAttribute("aria-selected")
  const current = element.getAttribute("aria-current")
  return {
    ...(pressed !== null ? { pressed: pressed === "mixed" ? "mixed" : pressed === "true" } : {}),
    ...(selected !== null ? { selected: selected === "true" } : {}),
    ...(current !== null && current !== "false" ? { current: true } : {}),
  }
}

const buttonControls = new WeakMap<HTMLElement, AgentControl>()

/** One control per Button element, kept for the element's life so invoke can find it again after the action. */
function buttonControl(button: HTMLElement): AgentControl {
  let control = buttonControls.get(button)
  if (!control) {
    control = {
      kind: "button",
      name: () => buttonName(button),
      element: () => button,
      state: () => {
        const risk = buttonRisk(button)
        const expanded = button.getAttribute("aria-expanded")
        const sort = button.matches('[data-slot="table-sort"]') ? (button.closest("th")?.getAttribute("aria-sort") ?? "none") : null
        return {
          ...(button instanceof HTMLButtonElement ? { type: button.type } : {}),
          ...(button.getAttribute("data-variant") ? { variant: button.getAttribute("data-variant") } : {}),
          ...(expanded !== null ? { expanded: expanded === "true" } : {}),
          ...(sort !== null ? { sort } : {}),
          ...ariaState(button),
          ...(button.getAttribute("aria-busy") === "true" ? { busy: true } : {}),
          ...(risk ? { risk } : {}),
        }
      },
      risk: () => buttonRisk(button),
      actions: { press: () => pressElement(button) },
    }
    buttonControls.set(button, control)
  }
  return control
}

// The destinations of Sidebar, Navbar, BottomNav and Pagination, found in the page like Button. Pagination stays a
// server component; the others render a link (or, before routing exists, a button) with a slot name of their own. Link,
// a Breadcrumb link, a List row with href and a Button given a link through asChild are links too.
const LINK_SELECTOR = [
  '[data-slot="sidebar-item"]',
  '[data-slot="navbar-link"]',
  '[data-slot="bottom-nav-item"]',
  '[data-slot="pagination-link"]',
  'a[data-slot="link"]',
  '[data-slot="breadcrumb-link"]',
  'a[data-slot="list-item"]',
  'a[data-slot="button"]',
].join(", ")

/** The label a person reads on a Sidebar or BottomNav item without its count, or a List row's title; other links use their accessible name. */
function linkName(link: HTMLElement) {
  return text(link.querySelector('[data-slot="sidebar-item-label"], [data-slot="bottom-nav-label"], [data-slot="list-title"]'))
}

const linkControls = new WeakMap<HTMLElement, AgentControl>()

/** One control per link. follow presses it, so a router link or a page callback runs as it does for a person. */
function linkControl(link: HTMLElement): AgentControl {
  let control = linkControls.get(link)
  if (!control) {
    control = {
      kind: "link",
      name: () => linkName(link),
      element: () => link,
      state: () => {
        const href = link.getAttribute("href")
        const current = link.getAttribute("aria-current")
        const risk = markedRisk(link)
        return {
          ...(href !== null ? { href } : {}),
          ...(link.matches('[data-slot="button"]') && link.getAttribute("data-variant") ? { variant: link.getAttribute("data-variant") } : {}),
          current: current !== null && current !== "false",
          ...(risk ? { risk } : {}),
        }
      },
      risk: () => markedRisk(link),
      actions: { follow: () => pressElement(link) },
    }
    linkControls.set(link, control)
  }
  return control
}

/** A marked element is a link when it is one; anything else is pressed like a button. */
function markedControl(element: HTMLElement): AgentControl {
  return element.matches("a[href]") ? linkControl(element) : buttonControl(element)
}

// Stepper is a server component too: the bridge reads its steps from the list it renders.
const STEPPER_SELECTOR = 'ol[data-slot="stepper"]'

function stepStatus(step: HTMLElement) {
  if (step.hasAttribute("data-error")) return "error"
  if (step.hasAttribute("data-completed")) return "completed"
  if (step.hasAttribute("data-current")) return "current"
  return "upcoming"
}

/** A step's label without the status words that are there for screen readers. */
function stepLabel(step: HTMLElement) {
  const label = step.querySelector('[data-slot="stepper-label"]')
  if (!label) return ""
  return [...label.childNodes]
    .filter((node) => !(node instanceof HTMLElement && node.classList.contains("sr-only")))
    .map((node) => node.textContent ?? "")
    .join("")
    .replace(/\s+/g, " ")
    .trim()
}

const stepperControls = new WeakMap<HTMLOListElement, AgentControl>()

/** One control per Stepper list. select goes back to a completed step by pressing it, as a person does. */
function stepperControl(list: HTMLOListElement): AgentControl {
  let control = stepperControls.get(list)
  if (!control) {
    const steps = () => [...list.querySelectorAll<HTMLElement>(':scope > [data-slot="stepper-step"]')]
    control = {
      kind: "stepper",
      name: () => labelledName(list) || "stepper",
      element: () => list,
      state: () => {
        const all = steps()
        return {
          current: all.findIndex((step) => step.getAttribute("aria-current") === "step"),
          steps: all.map((step) => ({ label: stepLabel(step), status: stepStatus(step) })),
        }
      },
      actions: {
        select: ({ value }) => {
          const all = steps()
          const index = typeof value === "number" ? value : all.findIndex((step) => stepLabel(step) === String(value))
          const step = all[index]
          if (!step) throw new Error(`No step ${String(value)}.`)
          const back = step.querySelector<HTMLElement>('[data-slot="stepper-back-button"]')
          if (!back) throw new Error(`Only a completed step can be selected; ${stepLabel(step)} is ${stepStatus(step)}.`)
          pressElement(back)
        },
      },
    }
    stepperControls.set(list, control)
  }
  return control
}

// Kinds that hold other content: the Buttons inside them (a Dialog's footer, a Toast's action) are entries of their own.
const CONTAINER_KINDS = new Set(["dialog", "alertdialog", "sheet", "toast", "accordion", "contextmenu", "tree", "sortablelist"])

/** Not drawn: the element or one of its ancestors is display: none, as a view shown only at another width is. */
function isNotDisplayed(element: Element) {
  const view = element.ownerDocument.defaultView
  if (!view) return false
  // checkVisibility also says no for display: contents, which draws no box of its own but shows its children.
  if (typeof element.checkVisibility === "function" && view.getComputedStyle(element).display !== "contents") {
    return !element.checkVisibility()
  }
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (view.getComputedStyle(node).display === "none") return true
  }
  return false
}

/** Out of reach while a modal layer is open, or hidden by the page or its CSS: a person cannot reach it either. */
const isHiddenElement = (element: Element) =>
  element.closest('[aria-hidden="true"], [hidden], [inert]') !== null || isNotDisplayed(element)

const SENSITIVE_AUTOCOMPLETE = /\b(?:one-time-code|current-password|new-password|cc-[a-z-]+)\b/

/** Password, payment and one-time-code fields, and anything inside `data-agent-sensitive`, never reach an agent. */
export function isSensitiveElement(element: Element | null): boolean {
  if (!element) return false
  if (element.closest("[data-agent-sensitive]")) return true
  if (element instanceof HTMLInputElement) {
    if (element.type === "password") return true
    if (SENSITIVE_AUTOCOMPLETE.test(element.autocomplete || element.getAttribute("autocomplete") || "")) return true
  }
  return false
}

let activeRequest: AgentRequest | null = null

/**
 * The agent request that is running right now, or null. Read it inside a change handler to tell an agent's change from
 * a person's (`source: "agent"`), for example to ask for confirmation.
 */
export function currentAgentRequest(): AgentRequest | null {
  return activeRequest
}

const nextFrame = () =>
  new Promise<void>((resolve) => (typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => resolve()) : setTimeout(resolve, 0)))

/**
 * The bridge itself, for a framework's AgentBridge to hold: components register into it, and its api is what an agent
 * reads and calls. `options` is read on every request, so the latest allow and onRequest apply.
 */
export function createAgentBridge(options: () => AgentBridgeOptions): AgentRegistry & { api: AgentBridgeApi } {
  const controls = new Set<AgentControl>()
  const list = () => {
    const registered = [...controls]
    // A Button inside a registered control (a trigger or a clear button) is part of that control, not its own entry.
    const owners = registered
      .filter((control) => !CONTAINER_KINDS.has(control.kind))
      .map((control) => control.element())
      .filter((element): element is HTMLElement => element !== null)
    const owned = (element: HTMLElement) => owners.some((owner) => owner === element || owner.contains(element))
    // An element that matches more than one selector (a Button link the app also marks) is listed once.
    const found = new Set<HTMLElement>()
    const once = (element: HTMLElement) => !found.has(element) && found.add(element) !== undefined
    const scanned =
      typeof document === "undefined"
        ? []
        : [
            ...[...document.querySelectorAll<HTMLButtonElement>(BUTTON_SELECTOR)]
              // A Tokenizer lists its own values with a remove action, so its Tokens' remove buttons are not repeated.
              .filter((button) => !owned(button) && !button.matches('[data-slot="token-remove"]:is([data-slot="tokenizer"] *)'))
              .filter(once)
              .map(buttonControl),
            ...[...document.querySelectorAll<HTMLElement>(LINK_SELECTOR)].filter((link) => !owned(link)).filter(once).map(linkControl),
            ...[...document.querySelectorAll<HTMLElement>(MARKED_SELECTOR)].filter((element) => !owned(element)).filter(once).map(markedControl),
            ...[...document.querySelectorAll<HTMLOListElement>(STEPPER_SELECTOR)].map(stepperControl),
          ]
    const present = [...registered, ...scanned]
      .map((control) => ({ control, element: control.element() }))
      .filter((entry): entry is { control: AgentControl; element: HTMLElement } => entry.element !== null && entry.element.isConnected)
      .filter(({ element }) => !isHiddenElement(element))
      .filter(({ control, element }) => !control.sensitive && !isSensitiveElement(element))
    present.sort((a, b) => (a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    const seen = new Map<string, number>()
    return present.map(({ control, element }) => {
      const base = control.name?.() || accessibleName(element) || control.kind
      const count = (seen.get(base) ?? 0) + 1
      seen.set(base, count)
      return { control, element, name: count === 1 ? base : `${base} (${count})` }
    })
  }
  const entryOf = ({ control, element, name }: { control: AgentControl; element: HTMLElement; name: string }): AgentSnapshotEntry => {
    const state = control.state()
    const error = state["invalid"] === true ? errorText(element) : ""
    const marked = state["risk"] === undefined ? markedRisk(element) : undefined
    return {
      name,
      kind: control.kind,
      state: { ...state, ...(error ? { error } : {}), ...(marked ? { risk: marked } : {}) },
      actions: Object.keys(control.actions),
      disabled: isControlDisabled(element),
    }
  }

  const api: AgentBridgeApi = {
    version: 1,
    snapshot: () => list().map(entryOf),
    invoke: async (name, action, args = {}) => {
      const found = list().find((entry) => entry.name === name)
      // The component's own risk (a menu item's, a Button's) comes first; data-agent-risk on a registered control's
      // element covers the rest, such as a Switch that turns on automatic payments.
      const risk = found ? (found.control.risk?.(action, args) ?? markedRisk(found.element)) : undefined
      const request: AgentRequest = { name, action, args, kind: found?.control.kind ?? "", source: "agent", ...(risk ? { risk } : {}) }
      const finish = (result: AgentResult) => {
        options().onRequest?.(request, result)
        return result
      }
      if (!found) return finish({ ok: false, reason: "not-found", message: `No control named ${name}.` })
      const run = found.control.actions[action]
      if (!run) return finish({ ok: false, reason: "unknown-action", message: `${name} has no ${action} action.` })
      if (isControlDisabled(found.element)) return finish({ ok: false, reason: "disabled", message: `${name} is disabled.` })
      const gate = options().allow
      if (!gate) return finish({ ok: false, reason: "read-only", message: "The app allows reading only." })
      if (!(await gate(request))) return finish({ ok: false, reason: "refused", message: `The app refused ${action} on ${name}.` })
      activeRequest = request
      try {
        run(args)
      } catch (error) {
        return finish({ ok: false, reason: "failed", message: String((error as Error)?.message ?? error) })
      } finally {
        activeRequest = null
      }
      await nextFrame()
      const after = list().find((entry) => entry.control === found.control)
      return finish({ ok: true, entry: after ? entryOf(after) : null })
    },
  }
  return {
    api,
    register: (control) => {
      controls.add(control)
      return () => controls.delete(control)
    },
  }
}

/** Publishes the bridge on `window.__werewolfAgentBridge`, where the MCP `operate_page` tool and browser agents find it. */
export function publishAgentBridge(api: AgentBridgeApi): () => void {
  if (typeof window === "undefined") return () => {}
  const target = window as Window & { __werewolfAgentBridge?: AgentBridgeApi }
  target.__werewolfAgentBridge = api
  return () => {
    if (target.__werewolfAgentBridge === api) delete target.__werewolfAgentBridge
  }
}
