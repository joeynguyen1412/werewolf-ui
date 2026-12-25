<script lang="ts">
  import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"
  import { SortableList, SortableListItem } from "@/registry/werewolf/svelte/ui/sortable-list"

  // A Dialog around the list, or with `wrapped` a box of the app's own that keeps keydown to itself.
  const wrapped = (window as any).scenarioProps?.wrapped
</script>

{#snippet list()}
  <SortableList label="Widgets" class="w-80">
    <SortableListItem value="a" label="Alpha" />
    <SortableListItem value="b" label="Beta" />
  </SortableList>
{/snippet}

{#if wrapped}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onkeydown={(event) => event.stopPropagation()}>{@render list()}</div>
{:else}
  <Dialog defaultOpen>
    <DialogContent aria-describedby={undefined}>
      <DialogTitle>Widgets</DialogTitle>
      {@render list()}
    </DialogContent>
  </Dialog>
{/if}
