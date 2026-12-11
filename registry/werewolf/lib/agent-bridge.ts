"use client"

import * as React from "react"

import {
  AgentControlContext,
  accessibleName,
  errorText,
  isControlDisabled,
  labelledName,
  markedRisk,
  pressElement,
  type AgentActionArgs,
  type AgentControl,
  type AgentRegistry,
  type AgentRisk,
} from "@/registry/werewolf/lib/agent-control"

export { accessibleName, errorText, markedRisk } from "@/registry/werewolf/lib/agent-control"
export type { AgentActionArgs, AgentControl, AgentRisk } from "@/registry/werewolf/lib/agent-control"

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

export type AgentBridgeProps = {
  /**
   * Approves or refuses each action. Without it the bridge is read-only: snapshot works, invoke refuses. Return false to
   * refuse.
   */
  allow?: (request: AgentRequest) => boolean | Promise<boolean>
  /** Every request, allowed or refused, with its result, so the app can log it. */
  onRequest?: (request: AgentRequest, result: AgentResult) => void
  /**
   * Publishes the bridge on `window.__werewolfAgentBridge`, where the MCP `operate_page` tool and browser agents find it.
   * Default true.
   */
  expose?: boolean
  children?: React.ReactNode
}

type Registry = AgentRegistry & { api: AgentBridgeApi }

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
 * Lets an agent read the interactive components on the page and act through them, without screenshots. Mount it once
 * near the root; components register only while it is mounted, so a page without it exposes nothing.
 */
function AgentBridge({ allow, onRequest, expose = true, children }: AgentBridgeProps) {
  const controls = React.useRef(new Set<AgentControl>())
  const options = React.useRef({ allow, onRequest })
  options.current = { allow, onRequest }

  const registry = React.useMemo<Registry>(() => {
    const list = () => {
      const registered = [...controls.current]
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
      const error = state.invalid === true ? errorText(element) : ""
      const marked = state.risk === undefined ? markedRisk(element) : undefined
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
          options.current.onRequest?.(request, result)
          return result
        }
        if (!found) return finish({ ok: false, reason: "not-found", message: `No control named ${name}.` })
        const run = found.control.actions[action]
        if (!run) return finish({ ok: false, reason: "unknown-action", message: `${name} has no ${action} action.` })
        if (isControlDisabled(found.element)) return finish({ ok: false, reason: "disabled", message: `${name} is disabled.` })
        const gate = options.current.allow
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
        controls.current.add(control)
        return () => controls.current.delete(control)
      },
    }
  }, [])

  React.useEffect(() => {
    if (!expose || typeof window === "undefined") return
    const target = window as Window & { __werewolfAgentBridge?: AgentBridgeApi }
    target.__werewolfAgentBridge = registry.api
    return () => {
      if (target.__werewolfAgentBridge === registry.api) delete target.__werewolfAgentBridge
    }
  }, [expose, registry])

  return React.createElement(AgentControlContext.Provider, { value: registry }, children)
}

/** The bridge's snapshot and invoke, for an in-app assistant. Null when no AgentBridge is mounted. */
export function useAgentBridge(): AgentBridgeApi | null {
  return (React.useContext(AgentControlContext) as Registry | null)?.api ?? null
}

export { AgentBridge }
