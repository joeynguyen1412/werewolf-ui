<script setup lang="ts">
import { ref } from "vue"
import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/vue/ui/alert-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { PhoneInput } from "@/registry/werewolf/vue/ui/phone-input"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/vue/ui/sheet"

const layers = {
  Dialog: [Dialog, DialogContent, DialogTitle],
  Sheet: [Sheet, SheetContent, SheetTitle],
  AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
}
const layer: string = (window as any).scenarioProps?.layer ?? "Dialog"
const [Root, Content, Title] = layers[layer as keyof typeof layers] ?? []
const open = ref(true)
</script>

<template>
  <div v-if="layer === 'page'" class="w-panel-popover p-md">
    <PhoneInput aria-label="Phone" />
  </div>
  <component :is="Root" v-else v-model:open="open">
    <component :is="Content">
      <component :is="Title">Call me</component>
      <PhoneInput aria-label="Phone" />
    </component>
  </component>
</template>
