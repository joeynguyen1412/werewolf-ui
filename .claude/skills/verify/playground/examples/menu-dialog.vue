<script setup lang="ts">
import { ref } from "vue"
import { AlertDialog, AlertDialogContent, AlertDialogTitle } from "@/registry/werewolf/vue/ui/alert-dialog"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger } from "@/registry/werewolf/vue/ui/context-menu"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/registry/werewolf/vue/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTitle } from "@/registry/werewolf/vue/ui/sheet"

const layers: Record<string, any[]> = {
  Dialog: [Dialog, DialogContent, DialogTitle],
  Sheet: [Sheet, SheetContent, SheetTitle],
  AlertDialog: [AlertDialog, AlertDialogContent, AlertDialogTitle],
}
const { layer = "Dialog", nonModal = false } = (window as any).scenarioProps ?? {}
const [Root, Content, Title] = layers[layer] ?? layers.Dialog
const menuParts = [
  { Menu: DropdownMenu, Trigger: DropdownMenuTrigger, Body: DropdownMenuContent, Item: DropdownMenuItem, Sub: DropdownMenuSub, SubTrigger: DropdownMenuSubTrigger, SubContent: DropdownMenuSubContent, name: "Menu" },
  { Menu: ContextMenu, Trigger: ContextMenuTrigger, Body: ContextMenuContent, Item: ContextMenuItem, Sub: ContextMenuSub, SubTrigger: ContextMenuSubTrigger, SubContent: ContextMenuSubContent, name: "Area" },
]
// What the menus told the app.
const calls: unknown[] = []
const change = (value: boolean) => void calls.push(value)
const outside = () => void calls.push("outside")
const open = ref(false)
const second = ref(false)
const mounted = ref(true)
const clicks = ref(0)
const menusShown = ref(true)
Object.assign(window, {
  calls,
  app: { open: (value: boolean) => (open.value = value), second: (value: boolean) => (second.value = value), unmount: () => (mounted.value = false), menus: (value: boolean) => (menusShown.value = value) },
})
</script>

<template>
  <div class="h-[200vh] p-md">
    <button type="button" data-testid="page" @click="clicks++">Page button</button>
    <button type="button" @click="open = true">Open layer</button>
    <output data-testid="clicks">{{ clicks }}</output>
    <template v-if="mounted">
      <component :is="layer === 'page' ? 'div' : Root" v-bind="layer === 'page' ? {} : { open, 'onUpdate:open': (value: boolean) => (open = value) }">
        <component :is="layer === 'page' ? 'div' : Content">
          <component :is="Title" v-if="layer !== 'page'">First</component>
          <div v-if="menusShown" class="flex gap-md">
            <button type="button" @click="clicks++">Inside</button>
            <component :is="parts.Menu" v-for="parts in menuParts" :key="parts.name" :modal="!nonModal" @update:open="change">
              <component :is="parts.Trigger" :aria-label="parts.name === 'Area' ? 'Area' : undefined">{{ parts.name }}</component>
              <component :is="parts.Body" @interact-outside="outside">
                <component :is="parts.Item">One</component>
                <component :is="parts.Sub">
                  <component :is="parts.SubTrigger">More</component>
                  <component :is="parts.SubContent">
                    <component :is="parts.Item">Deep</component>
                  </component>
                </component>
                <component :is="parts.Item" @select="second = true">Open second</component>
                <component :is="parts.Item" @select="open = false">Close layer</component>
              </component>
            </component>
          </div>
        </component>
      </component>
      <Dialog v-model:open="second">
        <DialogContent>
          <DialogTitle>Second</DialogTitle>
        </DialogContent>
      </Dialog>
    </template>
  </div>
</template>
