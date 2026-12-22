<script lang="ts">
  import { getContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { useInitial } from "@/registry/werewolf/svelte/lib/presence.svelte"
  import { tabsContentClassName, tabsContentId, tabsKey, tabsPendingStatusClassName, tabsTriggerId, type TabsContentProps, type TabsContext } from "."

  let { value, pending = false, pendingLabel = "Loading", forceMount = false, class: className, children, ...rest }: TabsContentProps = $props()
  const tabs = getContext<TabsContext>(tabsKey)
  const selected = $derived(tabs.value === value)
  // The panel that was open at the first render does not play its entrance.
  const initial = useInitial(() => selected)
</script>

<!-- The status sits outside the panel, because some screen readers hold back what changes inside an aria-busy region.
     It is always there, empty until pending, so screen readers are already listening when the label arrives. -->
<span data-slot="tabs-pending-status" role="status" aria-live="polite" class={tabsPendingStatusClassName}>{pending ? pendingLabel : null}</span>
<div
  data-slot="tabs-content"
  {...rest}
  data-state={selected ? "active" : "inactive"}
  data-orientation={tabs.orientation}
  role="tabpanel"
  aria-labelledby={tabsTriggerId(tabs.baseId, value)}
  hidden={selected || forceMount ? (selected ? undefined : true) : true}
  id={tabsContentId(tabs.baseId, value)}
  tabindex={0}
  data-initial={initial.current || undefined}
  data-pending={pending || undefined}
  aria-busy={pending || undefined}
  class={cn(tabsContentClassName, className)}
>
  {#if selected || forceMount}{@render children?.()}{/if}
</div>
