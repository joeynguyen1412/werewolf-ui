<script setup lang="ts">
import { ref } from "vue"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/werewolf/vue/ui/dialog"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/registry/werewolf/vue/ui/sheet"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const props = ref<Record<string, any>>({ open: false, nestedOpen: false, mounted: true, ...(window as any).scenarioProps })
const set = (next: Record<string, unknown>) => { props.value = { ...props.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <div v-if="props.mounted !== false">
    <div class="sticky top-0 flex gap-sm">
      <button type="button" id="outside-before">Outside before</button>
      <Sheet
        :open="props.uncontrolled ? undefined : Boolean(props.open)"
        :default-open="props.defaultOpen"
        :modal="props.modal ?? true"
        @update:open="(value: boolean) => app.change('open', value)"
      >
        <SheetTrigger id="sheet-trigger">Open sheet</SheetTrigger>
        <SheetContent
          :side="props.side ?? 'bottom'"
          :size="props.size ?? 'md'"
          :swipe-to-dismiss="props.swipeToDismiss ?? true"
          :show-close-button="props.showCloseButton ?? true"
          :class="props.instant ? 'transition-none! animate-none!' : undefined"
        >
          <SheetHeader>
            <SheetTitle>Edit details</SheetTitle>
            <SheetDescription>Review and update settings.</SheetDescription>
          </SheetHeader>
          <input id="sheet-input" aria-label="Sheet name" />
          <div data-sheet-swipe-ignore id="swipe-ignore">Blocked drag area</div>
          <p id="selectable-text">Selectable content inside the sheet body.</p>
          <Dialog v-if="props.nested" :open="Boolean(props.nestedOpen)" @update:open="(value: boolean) => app.change('nestedOpen', value)">
            <DialogTrigger id="nested-trigger">Open nested</DialogTrigger>
            <DialogContent :class="props.instant ? 'transition-none! animate-none!' : undefined">
              <DialogHeader>
                <DialogTitle>Nested dialog</DialogTitle>
                <DialogDescription>Nested overlay content.</DialogDescription>
              </DialogHeader>
              <input id="nested-input" aria-label="Nested name" />
            </DialogContent>
          </Dialog>
          <template v-if="props.tall">
            <p v-for="i in 24" :key="i" :data-tall-row="i - 1">Row {{ i }} with enough content to overflow the resting detent.</p>
          </template>
          <SheetFooter>
            <SheetClose id="sheet-close">Done</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <button type="button" id="outside-after">Outside after</button>
    </div>
    <div v-if="props.pageTall" style="height: 2000px" aria-hidden="true"></div>
  </div>
</template>
