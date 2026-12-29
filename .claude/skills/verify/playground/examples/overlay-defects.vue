<script setup lang="ts">
import { ref } from "vue"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/registry/werewolf/vue/ui/dialog"
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/registry/werewolf/vue/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/werewolf/vue/ui/select"

const { modal = true, layer = "page", keep = false } = (window as { scenarioProps?: { modal?: boolean; layer?: "page" | "Dialog"; keep?: boolean } }).scenarioProps ?? {}
const clicks = ref(0)
const selectValue = ref<string | undefined>(undefined)
</script>

<template>
  <div class="min-h-[150vh] p-md">
    <output data-testid="clicks">{{ clicks }}</output>
    <output data-testid="selected">{{ selectValue ?? "" }}</output>
    <component :is="layer === 'Dialog' ? Dialog : 'div'" v-bind="layer === 'Dialog' ? { defaultOpen: true } : {}">
      <component :is="layer === 'Dialog' ? DialogContent : 'div'">
        <DialogTitle v-if="layer === 'Dialog'">Layer</DialogTitle>
        <div class="flex flex-col items-start gap-lg">
          <div class="flex items-center gap-md">
            <Select v-model="selectValue">
              <SelectTrigger aria-label="Role" class="w-44">
                <SelectValue placeholder="Choose a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="viewer">Viewer</SelectItem>
                <SelectItem value="editor">Editor</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>

            <Popover :modal="modal">
              <PopoverTrigger as-child>
                <Button variant="secondary">Share</Button>
              </PopoverTrigger>
              <PopoverContent aria-label="Share this project" @interact-outside="(event: Event) => keep && event.preventDefault()">
                <p class="mb-sm text-sm">Share link</p>
                <PopoverClose as-child>
                  <Button size="sm">Done</Button>
                </PopoverClose>
              </PopoverContent>
            </Popover>
          </div>

          <button type="button" data-testid="behind" class="fixed start-md top-80" @click="clicks++">Behind</button>
        </div>
      </component>
    </component>
  </div>
</template>
