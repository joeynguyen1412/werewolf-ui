<script setup lang="ts">
import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/vue/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/vue/ui/sheet"
import { SortableList, SortableListItem } from "@/registry/werewolf/vue/ui/sortable-list"

const layers = {
  Dialog: [Dialog, DialogContent, DialogTitle],
  Sheet: [Sheet, SheetContent, SheetTitle],
  AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
}
// A layer around the list, a Dialog unless `layer` names another, or with `wrapped` a box of the app's own that keeps
// keydown to itself.
const { wrapped, layer = "Dialog", rows = 2 } = (window as any).scenarioProps ?? {}
const [Root, Content, Title] = layers[layer as keyof typeof layers]
const names = ["Alpha", "Beta", "Gamma", "Delta"].slice(0, rows)
</script>

<template>
  <div v-if="wrapped" @keydown.stop>
    <SortableList label="Widgets" class="w-80">
      <SortableListItem v-for="name in names" :key="name" :value="name" :label="name" />
    </SortableList>
  </div>
  <component :is="Root" v-else default-open>
    <component :is="Content" :aria-describedby="undefined">
      <component :is="Title">Widgets</component>
      <SortableList label="Widgets" class="w-80">
        <SortableListItem v-for="name in names" :key="name" :value="name" :label="name" />
      </SortableList>
    </component>
  </component>
</template>
