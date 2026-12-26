<script lang="ts">
  import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/svelte/ui/alert-dialog"
  import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"
  import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/svelte/ui/sheet"
  import { SortableList, SortableListItem } from "@/registry/werewolf/svelte/ui/sortable-list"

  const layers = {
    Dialog: [Dialog, DialogContent, DialogTitle],
    Sheet: [Sheet, SheetContent, SheetTitle],
    AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
  }
  // A layer around the list, a Dialog unless `layer` names another, or with `wrapped` a box of the app's own that keeps
  // keydown to itself.
  const { wrapped, layer = "Dialog", rows = 2 } = (window as any).scenarioProps ?? {}
  const [Root, Content, Title] = layers[layer as keyof typeof layers] as typeof layers.Dialog
  const names = ["Alpha", "Beta", "Gamma", "Delta"].slice(0, rows)
</script>

{#snippet list()}
  <SortableList label="Widgets" class="w-80">
    {#each names as name (name)}
      <SortableListItem value={name} label={name} />
    {/each}
  </SortableList>
{/snippet}

{#if wrapped}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div onkeydown={(event) => event.stopPropagation()}>{@render list()}</div>
{:else}
  <Root defaultOpen>
    <Content aria-describedby={undefined}>
      <Title>Widgets</Title>
      {@render list()}
    </Content>
  </Root>
{/if}
