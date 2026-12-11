"use client"

import * as React from "react"

import {
  AgentControlContext,
  accessibleName,
  isControlDisabled,
  pressElement,
  type AgentActionArgs,
  type AgentControl,
  type AgentRegistry,
  type AgentRisk,
} from "@/registry/werewolf/lib/agent-control"

export { accessibleName } from "@/registry/werewolf/lib/agent-control"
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
  /** Set when the action may submit or reset a form or delete something, so `allow` can ask a person first. */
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

// Button stays a server component, so it cannot register with a hook. The bridge finds it in the page instead.
const BUTTON_SELECTOR = 'button[data-slot="button"]'

function buttonRisk(button: HTMLButtonElement): AgentRisk | undefined {
  if ((button.getAttribute("data-variant") ?? "").startsWith("destructive")) return "destructive"
  if (button.type === "submit") return "submit"
  if (button.type === "reset") return "reset"
  return undefined
}

const buttonControls = new WeakMap<HTMLButtonElement, AgentControl>()

/** One control per Button element, kept for the element's life so invoke can find it again after the action. */
function buttonControl(button: HTMLButtonElement): AgentControl {
  let control = buttonControls.get(button)
  if (!control) {
    control = {
      kind: "button",
      element: () => button,
      state: () => {
        const risk = buttonRisk(button)
        return {
          type: button.type,
          ...(button.getAttribute("data-variant") ? { variant: button.getAttribute("data-variant") } : {}),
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
      const owners = registered.map((control) => control.element()).filter((element): element is HTMLElement => element !== null)
      // A Button inside a registered control (a trigger or a clear button) is part of that control, not its own entry.
      const buttons =
        typeof document === "undefined"
          ? []
          : [...document.querySelectorAll<HTMLButtonElement>(BUTTON_SELECTOR)]
              .filter((button) => !button.closest('[aria-hidden="true"], [hidden]'))
              .filter((button) => !owners.some((owner) => owner === button || owner.contains(button)))
              .map(buttonControl)
      const present = [...registered, ...buttons]
        .map((control) => ({ control, element: control.element() }))
        .filter((entry): entry is { control: AgentControl; element: HTMLElement } => entry.element !== null && entry.element.isConnected)
        .filter(({ control, element }) => !control.sensitive && !isSensitiveElement(element))
      present.sort((a, b) => (a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      const seen = new Map<string, number>()
      return present.map(({ control, element }) => {
        const base = accessibleName(element) || control.kind
        const count = (seen.get(base) ?? 0) + 1
        seen.set(base, count)
        return { control, element, name: count === 1 ? base : `${base} (${count})` }
      })
    }
    const entryOf = ({ control, element, name }: { control: AgentControl; element: HTMLElement; name: string }): AgentSnapshotEntry => ({
      name,
      kind: control.kind,
      state: control.state(),
      actions: Object.keys(control.actions),
      disabled: isControlDisabled(element),
    })

    const api: AgentBridgeApi = {
      version: 1,
      snapshot: () => list().map(entryOf),
      invoke: async (name, action, args = {}) => {
        const found = list().find((entry) => entry.name === name)
        const risk = found?.control.risk?.()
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
