<script lang="ts">
  import { setContext } from "svelte"
  import { Portal } from "bits-ui"

  import { agentMenuOwnerKey, type AgentMenuOwner } from "@/registry/werewolf/svelte/lib/agent-control"
  import { omitProps } from "@/registry/werewolf/svelte/lib/props"
  import { DropdownMenuTrigger } from "@/registry/werewolf/svelte/ui/dropdown-menu"

  // The point the menu opens from. Only its own trigger stands for the ContextMenu, so a DropdownMenu inside the
  // ContextMenu's trigger or items keeps its own entry.
  let { owner, style }: { owner: AgentMenuOwner; style: string } = $props()
  // svelte-ignore state_referenced_locally
  setContext(agentMenuOwnerKey, owner)
</script>

<Portal>
  <DropdownMenuTrigger data-slot="context-menu-anchor" tabindex={-1} aria-hidden="true">
    {#snippet child({ props })}<span {...omitProps(props, ["type"])} aria-hidden="true" {style}></span>{/snippet}
  </DropdownMenuTrigger>
</Portal>
