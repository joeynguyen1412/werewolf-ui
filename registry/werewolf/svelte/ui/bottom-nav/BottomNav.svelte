<script lang="ts">
  import { setContext } from "svelte"

  import { cn } from "@/registry/werewolf/lib/utils"
  import { enableMaterialRefraction, refractMaterial } from "@/registry/werewolf/lib/material"
  import { indicatorStyle, useIndicatorBox, type IndicatorBox } from "@/registry/werewolf/svelte/lib/indicator.svelte"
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

  function pillBox(box: IndicatorBox, container: HTMLElement | null): IndicatorBox {
    if (!container || container.clientWidth <= 0) return box
    const style = getComputedStyle(container)
    const inset = parseFloat(style.paddingTop) || 0
    const overhang = Math.max(0, (parseFloat(style.paddingLeft) || 0) - inset)
    if (overhang <= 0) return box
    const minX = inset
    const maxRight = container.clientWidth - inset
    const left = Math.max(minX, box.x - overhang)
    const right = Math.min(maxRight, box.x + box.width + overhang)
    if (right <= left) return box
    return { ...box, x: left, width: right - left }
  }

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
      <li data-slot="bottom-nav-indicator" aria-hidden="true" class={bottomNavIndicatorClassName} style={indicatorStyle(pillBox(indicator.box, list), indicator.slide, "x")}></li>
    {/if}
    {@render children?.()}
  </ul>
</nav>
