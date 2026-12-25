<script setup lang="ts">
import { ref } from "vue"
import { Combobox, ComboboxItem } from "@/registry/werewolf/vue/ui/combobox"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"

const open = ref(true)
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent>
      <DialogTitle>Pick a fruit</DialogTitle>
      <Combobox aria-label="Fruit" empty-text="No fruit found.">
        <ComboboxItem value="apple">Apple</ComboboxItem>
        <ComboboxItem value="cherry">Cherry</ComboboxItem>
      </Combobox>
    </DialogContent>
  </Dialog>
</template>
