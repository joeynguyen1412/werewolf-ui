<script module lang="ts">
  import { getContext } from "svelte"

  import type { AgentBridgeApi, AgentRegistry } from "@/registry/werewolf/lib/agent-core"
  import { agentRegistryKey } from "@/registry/werewolf/svelte/lib/agent-control"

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

  /** The bridge's snapshot and invoke, for an in-app assistant. Null when no AgentBridge is mounted. */
  export function useAgentBridge(): AgentBridgeApi | null {
    return getContext<(AgentRegistry & { api: AgentBridgeApi }) | undefined>(agentRegistryKey)?.api ?? null
  }
</script>

<script lang="ts">
  import { setContext, type Snippet } from "svelte"

  import { createAgentBridge, publishAgentBridge, type AgentRequest, type AgentResult } from "@/registry/werewolf/lib/agent-core"

  /**
   * Lets an agent read the interactive components on the page and act through them, without screenshots. Mount it once
   * near the root, around the app; components register only while it is mounted, so a page without it exposes nothing.
   * `allow` approves or refuses each action: without it the bridge is read-only. `onRequest` reports every request with
   * its result, so the app can log it.
   */
  let {
    allow,
    onRequest,
    expose = true,
    children,
  }: {
    allow?: (request: AgentRequest) => boolean | Promise<boolean>
    onRequest?: (request: AgentRequest, result: AgentResult) => void
    /**
     * Publishes the bridge on `window.__werewolfAgentBridge`, where the MCP `operate_page` tool and browser agents find
     * it. Default true.
     */
    expose?: boolean
    children?: Snippet
  } = $props()

  const registry = createAgentBridge(() => ({ allow, onRequest }))
  setContext(agentRegistryKey, registry)

  $effect(() => {
    if (expose) return publishAgentBridge(registry.api)
  })
</script>

{@render children?.()}
