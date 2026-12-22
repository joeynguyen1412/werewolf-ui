<script lang="ts">
  import { cn } from "@/registry/werewolf/lib/utils"
  import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/svelte/lib/indicator.svelte"
  import { readSidebar } from "./state.svelte"
  import {
    sidebarCompactPaddingClassName,
    sidebarContentClassName,
    sidebarIndicatorClassName,
    sidebarRailPaddingClassName,
    type SidebarContentProps,
  } from "."

  // The scrolling content is the sidebar's one navigation landmark; its sections are named groups inside it.
  let { label = "Main", class: className, children, ...rest }: SidebarContentProps = $props()
  const sidebar = readSidebar()
  let nav: HTMLElement | null = $state(null)
  // Null while no item here is current, while the current item is inside a closed group, and without layout: the
  // current item then draws its own fill.
  const indicator = useIndicatorBox(() => nav, {
    selected: '[data-slot="sidebar-item"][aria-current="page"]',
    items: '[data-slot="sidebar-item"],[data-slot="sidebar-group-content"],[data-slot="sidebar-section"]',
  })
</script>

<nav
  bind:this={nav}
  data-slot="sidebar-content"
  aria-label={label}
  data-indicator={indicator.box ? "" : undefined}
  class={cn(sidebarContentClassName, sidebar?.rail && sidebarRailPaddingClassName, sidebarCompactPaddingClassName, className)}
  {...rest}
>
  {#if indicator.box}
    <span data-slot="sidebar-indicator" aria-hidden="true" class={sidebarIndicatorClassName} style={indicatorStyle(indicator.box, indicator.slide, "both")}></span>
  {/if}
  {@render children?.()}
</nav>
