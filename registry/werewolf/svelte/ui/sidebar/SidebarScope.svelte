<script lang="ts">
  import type { Snippet } from "svelte"

  import { scopeSidebar } from "./state.svelte"
  import type { SidebarContextValue } from "."

  // The column, the Sheet and a flyout each read the sidebar with a few values of their own: the rail, the surface.
  let { values, children }: { values: () => Partial<SidebarContextValue>; children?: Snippet } = $props()
  // svelte-ignore state_referenced_locally
  scopeSidebar(values)
</script>

{@render children?.()}
