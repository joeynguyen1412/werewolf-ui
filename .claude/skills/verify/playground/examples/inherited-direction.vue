<script setup lang="ts">
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/vue/ui/radio-group"
import { Tabs, TabsList, TabsTrigger } from "@/registry/werewolf/vue/ui/tabs"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/registry/werewolf/vue/ui/toggle-group"

const ITEMS = ["One", "Two", "Three"]
const TABS = [
  { id: "tabs" },
  { id: "segmented", variant: "segmented" },
  { id: "tabs-ltr", dir: "ltr" },
  { id: "tabs-rtl", dir: "rtl" },
] as const
const GROUPS = [
  { id: "group", type: "single" },
  { id: "multiple", type: "multiple" },
  { id: "group-ltr", type: "single", dir: "ltr" },
  { id: "group-rtl", type: "single", dir: "rtl" },
] as const

const mounted = (window as { scenarioProps?: { dir?: string } }).scenarioProps
  ?.dir
if (mounted) document.documentElement.dir = mounted
</script>

<template>
  <div class="flex flex-col items-start gap-lg">
    <RadioGroup data-testid="radio" aria-label="Choice" orientation="horizontal">
      <RadioGroupItem v-for="item in ITEMS" :key="item" :value="item" :label="item" />
    </RadioGroup>
    <div v-for="row in TABS" :key="row.id" :data-testid="row.id">
      <Tabs default-value="One" :dir="'dir' in row ? row.dir : undefined">
        <TabsList
          :variant="'variant' in row ? row.variant : undefined"
          :aria-label="row.id"
        >
          <TabsTrigger v-for="item in ITEMS" :key="item" :value="item">{{
            item
          }}</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
    <div v-for="row in GROUPS" :key="row.id" :data-testid="row.id">
      <ToggleGroup
        :type="row.type"
        :default-value="row.type === 'single' ? 'One' : undefined"
        :dir="'dir' in row ? row.dir : undefined"
        :aria-label="row.id"
      >
        <ToggleGroupItem v-for="item in ITEMS" :key="item" :value="item">{{
          item
        }}</ToggleGroupItem>
      </ToggleGroup>
    </div>
  </div>
</template>
