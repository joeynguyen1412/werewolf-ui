<script lang="ts">
  import { SortableList, SortableListItem } from "@/registry/werewolf/svelte/ui/sortable-list"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"
  import { sortableStart, type SortableHeld } from "../../../../../apps/docs/test/helpers/sortable-app"

  let props = $state<SortableHeld>({ ...sortableStart, ...(window as any).scenarioProps })
  const set = (next: Record<string, unknown>) => Object.assign(props, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const change = (next: string[]) => app.change("value", next)
</script>

{#snippet rows()}
  {#each props.items ?? [] as item (item.value)}
    <SortableListItem value={item.value} label={item.label} disabled={item.disabled} style="height: {item.height ?? 48}px">
      {#if item.field}<input aria-label="Note {item.label}" />{:else}{item.label}{/if}
    </SortableListItem>
  {/each}
{/snippet}

{#if props.mounted !== false}
  {#if props.uncontrolled}
    <SortableList label="Widgets" class="w-80" disabled={props.disabled} defaultValue={props.defaultValue} onValueChange={change}>{@render rows()}</SortableList>
  {:else}
    <SortableList label="Widgets" class="w-80" disabled={props.disabled} bind:value={() => props.value, () => {}} onValueChange={change}>{@render rows()}</SortableList>
  {/if}
{/if}
