<script lang="ts">
  import { Combobox, ComboboxItem } from "@/registry/werewolf/svelte/ui/combobox"
  import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/svelte/ui/dialog"

  let open = $state(true)
</script>

<Dialog bind:open>
  <DialogContent>
    <DialogTitle>Pick a fruit</DialogTitle>
    <Combobox aria-label="Fruit" emptyText="No fruit found.">
      <ComboboxItem value="maple">Maple</ComboboxItem>
      <ComboboxItem value="cherry">Cherry</ComboboxItem>
    </Combobox>
  </DialogContent>
</Dialog>
