import { getContext, onMount } from "svelte"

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

/** What a component registers with. The AgentBridge sets it; without one, getContext finds nothing. */
export const agentRegistryKey = Symbol("werewolf-agent-registry")

/**
 * Set by a component that opens a DropdownMenu itself, as ContextMenu does from its own trigger: the menu registers
 * with this kind and name, stands for the owner's trigger while closed, and opens through the owner.
 */
export const agentMenuOwnerKey = Symbol("werewolf-agent-menu-owner")

/** The menu owner set by an enclosing component, or undefined. Call it while the component initializes. */
export function readAgentMenuOwner(): AgentMenuOwner | undefined {
  return getContext<AgentMenuOwner | undefined>(agentMenuOwnerKey)
}

/**
 * Registers a component with the nearest AgentBridge while it is mounted. `read` builds the control from the component's
 * current state each time the bridge looks, so it always sees the latest value. Without a bridge it does nothing beyond
 * the getContext, so components can call it unconditionally while they initialize.
 */
export function useAgentControl(read: () => AgentControl) {
  const registry = getContext<AgentRegistry | undefined>(agentRegistryKey)
  if (!registry) return
  onMount(() => registry.register(defineAgentControl(read)))
}
