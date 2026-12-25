<script setup lang="ts">
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { SortableList, SortableListItem } from "@/registry/werewolf/vue/ui/sortable-list"

// A Dialog around the list, or with `wrapped` a box of the app's own that keeps keydown to itself.
const wrapped = (window as any).scenarioProps?.wrapped
</script>

<template>
  <div v-if="wrapped" @keydown.stop>
    <SortableList label="Widgets" class="w-80">
      <SortableListItem value="a" label="Alpha" />
      <SortableListItem value="b" label="Beta" />
    </SortableList>
  </div>
  <Dialog v-else default-open>
    <DialogContent :aria-describedby="undefined">
      <DialogTitle>Widgets</DialogTitle>
      <SortableList label="Widgets" class="w-80">
        <SortableListItem value="a" label="Alpha" />
        <SortableListItem value="b" label="Beta" />
      </SortableList>
    </DialogContent>
  </Dialog>
</template>
