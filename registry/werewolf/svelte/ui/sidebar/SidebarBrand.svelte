<script lang="ts">
  import { onMount } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import SidebarTrigger from "./SidebarTrigger.svelte"
  import { useDesktop, useSidebar } from "./state.svelte"
  import { sidebarCompactHiddenClassName, sidebarCompactScreenReaderClassName, type SidebarBrandProps } from "."

  let { name, logo, class: className, ...rest }: SidebarBrandProps = $props()
  const sidebar = useSidebar()
  onMount(() => sidebar.registerBrand?.())
  const desktop = useDesktop()
  const label = $derived(sidebar.mobileSurface ? "Close sidebar" : desktop.current && !sidebar.collapsed ? "Collapse sidebar" : "Expand sidebar")
</script>

<div data-slot="sidebar-brand" class={cn("flex items-center gap-sm", className)} {...rest}>
  {#if !sidebar.rail}
    <span
      data-slot="sidebar-logo"
      aria-hidden="true"
      class={cn(
        "flex size-element-md shrink-0 items-center justify-center rounded-element border border-border bg-background-raised font-sans text-xs font-medium text-text-secondary",
        sidebarCompactHiddenClassName,
      )}
    >
      {#if logo}{@render logo()}{:else}W{/if}
    </span>
  {/if}
  <span class={sidebar.rail ? "sr-only" : cn("min-w-0 flex-1 truncate font-sans text-sm font-medium text-text-primary", sidebarCompactScreenReaderClassName)}>{name}</span>
  <SidebarTrigger {label} class={cn("shrink-0", !sidebar.rail && "ms-auto max-md:in-data-compact:ms-0")} />
</div>
