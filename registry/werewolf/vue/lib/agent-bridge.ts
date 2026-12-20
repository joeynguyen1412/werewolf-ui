import { defineComponent, inject, onBeforeUnmount, onMounted, provide, watch, type PropType } from "vue"

import { createAgentBridge, publishAgentBridge, type AgentBridgeApi, type AgentRequest, type AgentResult } from "@/registry/werewolf/lib/agent-core"
import { agentRegistryKey } from "@/registry/werewolf/vue/lib/agent-control"

export { accessibleName, currentAgentRequest, errorText, isSensitiveElement, markedRisk } from "@/registry/werewolf/lib/agent-core"
export type {
  AgentActionArgs,
  AgentBridgeApi,
  AgentControl,
  AgentRequest,
  AgentResult,
  AgentRisk,
  AgentSnapshotEntry,
} from "@/registry/werewolf/lib/agent-core"

type Registry = ReturnType<typeof createAgentBridge>

/**
 * Lets an agent read the interactive components on the page and act through them, without screenshots. Mount it once
 * near the root, around the app; components register only while it is mounted, so a page without it exposes nothing.
 * `allow` approves or refuses each action: without it the bridge is read-only. `@request` reports every request with
 * its result, so the app can log it.
 */
export const AgentBridge = defineComponent({
  name: "AgentBridge",
  props: {
    allow: { type: Function as PropType<(request: AgentRequest) => boolean | Promise<boolean>>, default: undefined },
    /**
     * Publishes the bridge on `window.__werewolfAgentBridge`, where the MCP `operate_page` tool and browser agents find
     * it. Default true.
     */
    expose: { type: Boolean, default: true },
  },
  emits: { request: (_request: AgentRequest, _result: AgentResult) => true },
  setup(props, { emit, slots }) {
    const registry: Registry = createAgentBridge(() => ({
      allow: props.allow,
      onRequest: (request, result) => emit("request", request, result),
    }))
    provide(agentRegistryKey, registry)
    let unpublish: (() => void) | undefined
    onMounted(() => {
      watch(
        () => props.expose,
        (expose) => {
          unpublish?.()
          unpublish = expose ? publishAgentBridge(registry.api) : undefined
        },
        { immediate: true },
      )
    })
    onBeforeUnmount(() => unpublish?.())
    return () => slots.default?.()
  },
})

/** The bridge's snapshot and invoke, for an in-app assistant. Null when no AgentBridge is mounted. */
export function useAgentBridge(): AgentBridgeApi | null {
  return (inject(agentRegistryKey, null) as Registry | null)?.api ?? null
}
