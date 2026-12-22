<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { useSidebar } from "./state.svelte"
  import {
    sidebarCompactHiddenClassName,
    sidebarListKey,
    sidebarSectionClassName,
    sidebarSectionLabelClassName,
    sidebarSectionListClassName,
    type SidebarSectionProps,
  } from "."

  // A named group of items: role group, labelled by its visible heading, or by aria-label on the rail where the heading
  // is hidden. Each SidebarItem and SidebarGroup inside draws its own list item.
  let { label, class: className, children, ...rest }: SidebarSectionProps = $props()
  const sidebar = useSidebar()
  const uid = $props.id()
  const labelId = `${uid}-label`
  const showLabel = $derived(Boolean(label) && !sidebar.rail)
  setContext(sidebarListKey, true)
</script>

<div
  data-slot="sidebar-section"
  role={label ? "group" : undefined}
  aria-labelledby={showLabel ? labelId : undefined}
  aria-label={label && !showLabel ? label : undefined}
  class={cn(sidebarSectionClassName, className)}
  {...rest}
>
  {#if showLabel}
    <div id={labelId} data-slot="sidebar-section-label" class={cn(sidebarSectionLabelClassName, sidebarCompactHiddenClassName)} style="padding-inline: var(--sidebar-item-pad)">
      {label}
    </div>
  {/if}
  <ul data-slot="sidebar-section-list" class={sidebarSectionListClassName}>{@render children?.()}</ul>
</div>
