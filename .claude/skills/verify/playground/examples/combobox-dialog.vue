<script setup lang="ts">
import { ref } from "vue"
import { Combobox, ComboboxItem } from "@/registry/werewolf/vue/ui/combobox"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"

const open = ref(true)
// A wrapper of the app that keeps every key to itself, as a table cell or a canvas does.
const stopKeys = Boolean((window as any).scenarioProps?.stopKeys)
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent>
      <DialogTitle>Pick a fruit</DialogTitle>
      <div @keydown="stopKeys && $event.stopPropagation()">
      <Combobox aria-label="Fruit" empty-text="No fruit found.">
        <ComboboxItem value="maple">Maple</ComboboxItem>
        <ComboboxItem value="cherry">Cherry</ComboboxItem>
      </Combobox>
      </div>
    </DialogContent>
  </Dialog>
</template>
