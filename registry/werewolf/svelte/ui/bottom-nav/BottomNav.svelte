<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { enableMaterialRefraction, refractMaterial } from "@/registry/werewolf/lib/material"
  import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/svelte/lib/indicator.svelte"
  import {
    bottomNavClassName,
    bottomNavIndicatorClassName,
    bottomNavKey,
    bottomNavListClassName,
    bottomNavMaterialClassNames,
    type BottomNavContext,
    type BottomNavProps,
  } from "."

  let { label = "Main", value, showLabels = true, countLabel, dotLabel, material = "chrome", class: className, children, ...rest }: BottomNavProps = $props()
  setContext<BottomNavContext>(bottomNavKey, {
    get value() {
      return value
    },
    get showLabels() {
      return showLabels
    },
    get countLabel() {
      return countLabel ?? ((itemLabel: string, count: number) => `${itemLabel}, ${count} new`)
    },
    get dotLabel() {
      return dotLabel ?? ((itemLabel: string) => `${itemLabel}, new`)
    },
  })

  let list = $state<HTMLUListElement | null>(null)
  // Measured from the current link, so the pill follows it in either direction and through any width.
  const indicator = useIndicatorBox(() => list, {
    selected: '[data-slot="bottom-nav-item"][aria-current="page"]',
    items: '[data-slot="bottom-nav-item"]',
  })

  $effect(() => {
    if (!list || material !== "chrome") return
    enableMaterialRefraction()
    return refractMaterial(list)
  })
</script>

<nav {...rest} data-slot="bottom-nav" aria-label={label} class={cn(bottomNavClassName, className)}>
  <ul
    bind:this={list}
    data-slot="bottom-nav-list"
    data-material={material}
    data-indicator={indicator.box ? "" : undefined}
    class={cn(bottomNavListClassName, bottomNavMaterialClassNames[material])}
  >
    {#if indicator.box}
      <li data-slot="bottom-nav-indicator" aria-hidden="true" class={bottomNavIndicatorClassName} style={indicatorStyle(indicator.box, indicator.slide, "x")}></li>
    {/if}
    {@render children?.()}
  </ul>
</nav>
