<script setup lang="ts">
import { computed, ref } from "vue"
import { Tree, TreeItem } from "@/registry/werewolf/vue/ui/tree"
import data from "../../../../../apps/docs/test/tree-scenarios.json"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"
import { treeProps, type TreeItemData } from "../../../../../apps/docs/test/helpers/tree-app"

const initial: Record<string, unknown> = (window as any).scenarioProps ?? {}
const held = ref<Record<string, unknown>>(initial)
const set = (next: Record<string, unknown>) => { held.value = { ...held.value, ...next } }
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
const items = computed(() => (held.value.items as TreeItemData[] | undefined) ?? data.items)
</script>

<template>
  <div>
    <button type="button" id="prev">Prev</button>
    <Tree
      aria-label="Files"
      v-bind="treeProps(held, initial)"
      @update:value="(value: string[]) => app.change('value', value)"
      @update:expanded="(expanded: string[]) => app.change('expanded', expanded)"
      @action="(value: string) => app.change('action', value)"
    >
      <template v-for="item in items" :key="item.value">
        <TreeItem :value="item.value" :label="item.label" :text-value="item.textValue" :trailing="item.trailing" :disabled="item.disabled">
          <template v-for="child in item.children ?? []" :key="child.value">
            <TreeItem :value="child.value" :label="child.label" :text-value="child.textValue" :trailing="child.trailing" :disabled="child.disabled">
              <TreeItem
                v-for="grand in child.children ?? []"
                :key="grand.value"
                :value="grand.value"
                :label="grand.label"
                :text-value="grand.textValue"
                :trailing="grand.trailing"
                :disabled="grand.disabled"
              />
            </TreeItem>
          </template>
        </TreeItem>
      </template>
    </Tree>
    <button type="button" id="next">Next</button>
    <p id="outside" style="margin-top: 800px">Outside</p>
  </div>
</template>

<style>
  [data-slot="tree-group"] { animation: none !important; transition: none !important }
</style>
