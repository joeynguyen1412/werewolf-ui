import { inject, onBeforeUnmount, onMounted, type InjectionKey } from "vue"

import { defineAgentControl, type AgentControl, type AgentMenuOwner, type AgentRegistry } from "@/registry/werewolf/lib/agent-core"

export {
  accessibleName,
  accordionControl,
  choiceControl,
  comboboxControl,
  datePickerControl,
  describedText,
  errorText,
  fieldControl,
  isControlDisabled,
  labelledName,
  layerControl,
  markedRisk,
  menuControl,
  numberControl,
  pressElement,
  pressEscape,
  pressableControl,
  selectControl,
  selectParts,
  setFieldValue,
  sliderControl,
  toggleControl,
  toggleGroupControl,
  tokensControl,
} from "@/registry/werewolf/lib/agent-core"
export type { AgentActionArgs, AgentControl, AgentMenuOwner, AgentRegistry, AgentRisk } from "@/registry/werewolf/lib/agent-core"

/** What a component registers with. The AgentBridge provides it; without one, inject finds nothing. */
export const agentRegistryKey: InjectionKey<AgentRegistry> = Symbol("werewolf-agent-registry")

/**
 * Provided by a component that opens a DropdownMenu itself, as ContextMenu does from its own trigger: the menu registers
 * with this kind and name, stands for the owner's trigger while closed, and opens through the owner.
 */
export const agentMenuOwnerKey: InjectionKey<AgentMenuOwner> = Symbol("werewolf-agent-menu-owner")

/**
 * Registers a component with the nearest AgentBridge while it is mounted. `read` builds the control from the component's
 * current state each time the bridge looks, so it always sees the latest value. Without a bridge it does nothing beyond
 * the inject, so components can call it unconditionally.
 */
export function useAgentControl(read: () => AgentControl) {
  const registry = inject(agentRegistryKey, null)
  if (!registry) return
  let unregister: (() => void) | undefined
  onMounted(() => {
    unregister = registry.register(defineAgentControl(read))
  })
  onBeforeUnmount(() => unregister?.())
}

/** The element behind a template ref: the element itself, or the first element of a component or fragment root. */
export function elementOf(target: unknown): HTMLElement | null {
  if (typeof HTMLElement === "undefined") return null
  if (target instanceof HTMLElement) return target
  let node = ((target as { $el?: unknown } | null | undefined)?.$el ?? null) as Node | null
  // Primitives that append a hidden form input render a fragment whose $el is its leading text anchor.
  while (node && !(node instanceof HTMLElement)) node = node.nextSibling
  return node
}

/**
 * Runs once the browser has reset the form around a control. A control with state of its own then goes back to what it
 * started with, as a native one does, and sets its hidden field, which the browser has just put back to its markup.
 */
export function useFormReset(element: () => HTMLElement | null, reset: () => void) {
  let page: Node | undefined
  const listen = (event: Event) => {
    const control = element()
    const form = (control as HTMLButtonElement | null)?.form ?? control?.closest("form")
    // The browser resets its fields after this event, so wait for it.
    if (form && event.target === form) setTimeout(() => !event.defaultPrevented && element() && reset())
  }
  onMounted(() => {
    page = element()?.getRootNode()
    page?.addEventListener("reset", listen)
  })
  onBeforeUnmount(() => page?.removeEventListener("reset", listen))
}
