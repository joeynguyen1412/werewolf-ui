<script lang="ts">
  import type { Snippet } from "svelte"
  import type { HTMLAttributes } from "svelte/elements"

  import { indicatorStyle, useIndicatorBox } from "@/registry/werewolf/svelte/lib/indicator.svelte"
  import { navbarIndicatorClassName } from "."

  // A list of links with one sliding fill for the current one. Its own component, so the sheet's list measures when the
  // sheet mounts it.
  let { selected, children, ...rest }: Omit<HTMLAttributes<HTMLUListElement>, "children"> & { selected: string; children?: Snippet } = $props()
  let list = $state<HTMLUListElement | null>(null)
  // svelte-ignore state_referenced_locally
  const indicator = useIndicatorBox(() => list, {
    selected,
    items: '[data-slot="navbar-link"],[data-slot="navbar-submenu-trigger"],[data-slot="navbar-submenu"]',
  })
</script>

<ul bind:this={list} {...rest} data-indicator={indicator.box ? "" : undefined}>
  {#if indicator.box}<li data-slot="navbar-indicator" aria-hidden="true" class={navbarIndicatorClassName} style={indicatorStyle(indicator.box, indicator.slide, "both")}></li>{/if}
  {@render children?.()}
</ul>
