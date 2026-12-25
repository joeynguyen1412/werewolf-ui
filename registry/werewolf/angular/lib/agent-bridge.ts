import { Directive, booleanAttribute, effect, inject, input, output } from "@angular/core"

import { createAgentBridge, publishAgentBridge, type AgentBridgeApi, type AgentRequest, type AgentResult } from "@/registry/werewolf/lib/agent-core"
import { AGENT_REGISTRY } from "@/registry/werewolf/angular/lib/agent-control"

export { accessibleName, currentAgentRequest, errorText, isSensitiveElement, markedRisk } from "@/registry/werewolf/lib/agent-core"
export type { AgentActionArgs, AgentBridgeApi, AgentControl, AgentRequest, AgentResult, AgentRisk, AgentSnapshotEntry } from "@/registry/werewolf/lib/agent-core"

/**
 * Lets an agent read the interactive components on the page and act through them, without screenshots. Put it once
 * around the app; components register only while it is there, so a page without it exposes nothing:
 * `<ng-container wwAgentBridge [allow]="allow" (request)="log($event)"><router-outlet /></ng-container>`.
 */
@Directive({
  selector: "ng-container[wwAgentBridge]",
  providers: [{ provide: AGENT_REGISTRY, useFactory: () => inject(AgentBridge).registry }],
})
export class AgentBridge {
  /** Approves or refuses each action. Without it the bridge is read-only. */
  readonly allow = input<(request: AgentRequest) => boolean | Promise<boolean>>()
  /** Every request with its result, so the app can log it. */
  readonly request = output<{ request: AgentRequest; result: AgentResult }>()
  /**
   * Publishes the bridge on `window.__werewolfAgentBridge`, where the MCP `operate_page` tool and browser agents find it.
   * Default true.
   */
  readonly expose = input(true, { transform: booleanAttribute })

  readonly registry = createAgentBridge(() => ({
    allow: this.allow(),
    onRequest: (request, result) => this.request.emit({ request, result }),
  }))

  constructor() {
    effect((onCleanup) => {
      if (this.expose()) onCleanup(publishAgentBridge(this.registry.api))
    })
  }
}

/** The bridge's snapshot and invoke, for an in-app assistant. Null when there is no bridge around it. */
export function useAgentBridge(): AgentBridgeApi | null {
  return inject(AgentBridge, { optional: true })?.registry.api ?? null
}
