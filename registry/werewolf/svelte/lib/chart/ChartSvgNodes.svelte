<svelte:options namespace="svg" />

<script lang="ts">
  import Self from "./ChartSvgNodes.svelte"
  import { chartEntries, type ChartNode } from "./h"

  // Draws a chart tree inside an <svg>: every element here is an SVG element.
  let { nodes }: { nodes: ChartNode } = $props()
  const entries = $derived(chartEntries(nodes))
</script>

{#each entries as entry (entry.id)}
  {#if typeof entry.node === "string"}{entry.node}{:else}<svelte:element this={entry.node.type} {...entry.node.props}><Self nodes={entry.node.children} /></svelte:element>{/if}
{/each}
