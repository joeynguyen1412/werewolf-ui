<script lang="ts">
  import Self from "./ChartNodes.svelte"
  import ChartSvgNodes from "./ChartSvgNodes.svelte"
  import { chartEntries, type ChartNode } from "./h"

  // Draws a chart tree from createElement. An <svg> hands its children to ChartSvgNodes, which draws them as SVG.
  let { nodes }: { nodes: ChartNode } = $props()
  const entries = $derived(chartEntries(nodes))
</script>

{#each entries as entry (entry.id)}
  {#if typeof entry.node === "string"}
    {entry.node}
  {:else if entry.node.type === "svg"}
    <svg {...entry.node.props}><ChartSvgNodes nodes={entry.node.children} /></svg>
  {:else}
    <svelte:element this={entry.node.type} {...entry.node.props}><Self nodes={entry.node.children} /></svelte:element>
  {/if}
{/each}
