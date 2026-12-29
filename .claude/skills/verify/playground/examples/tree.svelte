<script lang="ts">
  import { Tree, TreeItem } from "@/registry/werewolf/svelte/ui/tree"
  import data from "../../../../../apps/docs/test/tree-scenarios.json"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"
  import { treeProps, type TreeItemData } from "../../../../../apps/docs/test/helpers/tree-app"

  const initial: Record<string, any> = (window as any).scenarioProps ?? {}
  let held = $state<Record<string, any>>({ ...initial })
  let own = $state<{ value?: string[]; expanded?: string[] }>({})
  const set = (next: Record<string, unknown>) => Object.assign(held, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const passed = $derived.by(() => {
    const { value: _value, expanded: _expanded, ...rest } = treeProps(held, initial)
    return rest
  })
</script>

{#snippet treeNodes(items: readonly TreeItemData[])}
  {#each items as item (item.value)}
    {#if item.children?.length}
      <TreeItem value={item.value} label={item.label} textValue={item.textValue} trailing={item.trailing} disabled={item.disabled}>
        {@render treeNodes(item.children)}
      </TreeItem>
    {:else}
      <TreeItem value={item.value} label={item.label} textValue={item.textValue} trailing={item.trailing} disabled={item.disabled} />
    {/if}
  {/each}
{/snippet}

<div>
  <button type="button" id="prev">Prev</button>
  <Tree
    aria-label="Files"
    {...passed}
    bind:value={() => ("value" in initial ? (held.value ?? []) : own.value), (next) => { if (!("value" in initial)) own.value = next }}
    bind:expanded={() => ("expanded" in initial ? (held.expanded ?? []) : own.expanded), (next) => { if (!("expanded" in initial)) own.expanded = next }}
    onValueChange={(value) => app.change("value", value)}
    onExpandedChange={(expanded) => app.change("expanded", expanded)}
    onAction={(value) => app.change("action", value)}
  >
    {@render treeNodes(held.items ?? data.items)}
  </Tree>
  <button type="button" id="next">Next</button>
  <p id="outside" style="margin-top: 800px">Outside</p>
</div>

<style>
  :global([data-slot="tree-group"]) { animation: none !important; transition: none !important }
</style>
