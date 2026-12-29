<script setup lang="ts">
import { computed, ref } from "vue"
import { Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator } from "@/registry/werewolf/vue/ui/command"
import data from "../../../../../apps/docs/test/command-scenarios.json"
import { commandProps, dialogProps, grouped, keepKeys, recordKey, type CommandItemData } from "../../../../../apps/docs/test/helpers/command-app"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, unknown> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, unknown>>(initial)
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
const items = computed(() => grouped((held.value.items as CommandItemData[] | undefined) ?? data.items))
</script>

<template>
  <div @keydown="recordKey(app, $event)">
    <template v-if="held.dialog === true">
      <button type="button" id="opener" @click="set({ open: true })">Open</button>
      <CommandDialog title="Workspace actions" v-bind="dialogProps(held, initial)" @update:open="(open: boolean) => app.change('open', open)">
        <Command
          label="Actions"
          empty-text="No results found."
          v-bind="commandProps(held, initial)"
          @update:search="(value: string) => app.change('search', value)"
          @keydown="keepKeys(held, $event)"
        >
          <CommandItem
            v-for="item in items.loose"
            :key="item.value"
            :value="item.value"
            :text-value="item.text"
            :keywords="item.keywords"
            :shortcut="item.shortcut"
            :disabled="item.disabled"
            @select="(picked: string) => app.change('value', picked)"
          >{{ item.label }}</CommandItem>
          <template v-for="(group, index) in items.groups" :key="group.heading">
            <CommandSeparator v-if="index > 0" />
            <CommandGroup :heading="group.heading">
              <CommandItem
                v-for="item in group.items"
                :key="item.value"
                :value="item.value"
                :text-value="item.text"
                :keywords="item.keywords"
                :shortcut="item.shortcut"
                :disabled="item.disabled"
                @select="(picked: string) => app.change('value', picked)"
              >{{ item.label }}</CommandItem>
            </CommandGroup>
          </template>
        </Command>
      </CommandDialog>
    </template>
    <Command
      v-else
      label="Actions"
      empty-text="No results found."
      v-bind="commandProps(held, initial)"
      @update:search="(value: string) => app.change('search', value)"
      @keydown="keepKeys(held, $event)"
    >
      <CommandItem
        v-for="item in items.loose"
        :key="item.value"
        :value="item.value"
        :text-value="item.text"
        :keywords="item.keywords"
        :shortcut="item.shortcut"
        :disabled="item.disabled"
        @select="(picked: string) => app.change('value', picked)"
      >{{ item.label }}</CommandItem>
      <template v-for="(group, index) in items.groups" :key="group.heading">
        <CommandSeparator v-if="index > 0" />
        <CommandGroup :heading="group.heading">
          <CommandItem
            v-for="item in group.items"
            :key="item.value"
            :value="item.value"
            :text-value="item.text"
            :keywords="item.keywords"
            :shortcut="item.shortcut"
            :disabled="item.disabled"
            @select="(picked: string) => app.change('value', picked)"
          >{{ item.label }}</CommandItem>
        </CommandGroup>
      </template>
    </Command>
    <button type="button" id="next">Next</button>
    <p id="outside" style="margin-top: 320px">Outside</p>
  </div>
</template>

<style>
  [data-slot="dialog-content"], [data-slot="dialog-overlay"] { animation: none !important; transition: none !important }
</style>
