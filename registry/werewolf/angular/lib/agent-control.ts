import { DestroyRef, InjectionToken, afterNextRender, inject } from "@angular/core"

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

/** What a component registers with. The AgentBridge provides it; without one there is nothing to inject. */
export const AGENT_REGISTRY = new InjectionToken<AgentRegistry>("werewolf-agent-registry")

/**
 * Set by a component that opens a DropdownMenu itself, as ContextMenu does from its own trigger: the menu registers
 * with this kind and name, stands for the owner's trigger while closed, and opens through the owner.
 */
export const AGENT_MENU_OWNER = new InjectionToken<AgentMenuOwner>("werewolf-agent-menu-owner")

/**
 * Registers a component with the nearest AgentBridge while it is mounted. `read` builds the control from the component's
 * current state each time the bridge looks, so it always sees the latest value. Without a bridge it does nothing beyond
 * the inject, so components can call it unconditionally in a field or a constructor.
 */
export function useAgentControl(read: () => AgentControl) {
  const registry = inject(AGENT_REGISTRY, { optional: true })
  if (!registry) return
  const destroyRef = inject(DestroyRef)
  afterNextRender(() => destroyRef.onDestroy(registry.register(defineAgentControl(read))))
}
