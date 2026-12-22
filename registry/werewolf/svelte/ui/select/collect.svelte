<script lang="ts">
  import { setContext, type Snippet } from "svelte"

  import { selectCollectKey } from "."

  // The options while the list is closed, drawn hidden for the AgentBridge only.
  let { children }: { children?: Snippet } = $props()
  setContext(selectCollectKey, true)
</script>

<div hidden data-slot="select-agent-options">{@render children?.()}</div>
