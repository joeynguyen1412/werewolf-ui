<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { useInitial, usePresence } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { collapsibleBodyClassName, collapsibleContentClassName, collapsibleKey, type CollapsibleContentProps, type CollapsibleContext } from "."

  let { forceMount = false, id, class: className, children }: CollapsibleContentProps = $props()
  const root = getContext<CollapsibleContext>(collapsibleKey)
  const initial = useInitial(() => root.open)
  const presence = usePresence(() => root.open)
</script>

<!-- Leaves the page once its closing animation ends, unless forceMount keeps it, hidden. -->
{#if presence.present || forceMount}
  <div
    {@attach presence.attach}
    id={id ?? root.contentId}
    data-slot="collapsible-content"
    data-state={root.open ? "open" : "closed"}
    data-initial={initial.current || undefined}
    data-disabled={root.disabled ? "" : undefined}
    hidden={!presence.present && forceMount ? true : undefined}
    class={collapsibleContentClassName}
  >
    <div data-slot="collapsible-body" class={cn(collapsibleBodyClassName, className)}>{@render children?.()}</div>
  </div>
{/if}
