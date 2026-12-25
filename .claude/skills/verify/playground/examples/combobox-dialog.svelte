<script lang="ts">
  import { Combobox, ComboboxItem } from "@/registry/werewolf/svelte/ui/combobox"
  import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"

  let open = $state(true)
  // A wrapper of the app that keeps every key to itself, as a table cell or a canvas does.
  const stopKeys = Boolean((window as any).scenarioProps?.stopKeys)
</script>

<Dialog bind:open>
  <DialogContent>
    <DialogTitle>Pick a fruit</DialogTitle>
    <div onkeydown={(event) => stopKeys && event.stopPropagation()}>
    <Combobox aria-label="Fruit" emptyText="No fruit found.">
      <ComboboxItem value="maple">Maple</ComboboxItem>
      <ComboboxItem value="cherry">Cherry</ComboboxItem>
    </Combobox>
    </div>
  </DialogContent>
</Dialog>
