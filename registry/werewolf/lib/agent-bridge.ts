"use client"

import * as React from "react"

import { createAgentBridge, publishAgentBridge, type AgentBridgeApi, type AgentBridgeOptions } from "@/registry/werewolf/lib/agent-core"
import { AgentControlContext } from "@/registry/werewolf/lib/agent-control"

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

export type AgentBridgeProps = AgentBridgeOptions & {
  /**
   * Publishes the bridge on `window.__werewolfAgentBridge`, where the MCP `operate_page` tool and browser agents find it.
   * Default true.
   */
  expose?: boolean
  children?: React.ReactNode
}

type Registry = ReturnType<typeof createAgentBridge>

/**
 * Lets an agent read the interactive components on the page and act through them, without screenshots. Mount it once
 * near the root; components register only while it is mounted, so a page without it exposes nothing.
 */
function AgentBridge({ allow, onRequest, expose = true, children }: AgentBridgeProps) {
  const options = React.useRef<AgentBridgeOptions>({ allow, onRequest })
  options.current = { allow, onRequest }
  const registry = React.useMemo<Registry>(() => createAgentBridge(() => options.current), [])

  React.useEffect(() => {
    if (!expose) return
    return publishAgentBridge(registry.api)
  }, [expose, registry])

  return React.createElement(AgentControlContext.Provider, { value: registry }, children)
}

/** The bridge's snapshot and invoke, for an in-app assistant. Null when no AgentBridge is mounted. */
export function useAgentBridge(): AgentBridgeApi | null {
  return (React.useContext(AgentControlContext) as Registry | null)?.api ?? null
}

export { AgentBridge }
