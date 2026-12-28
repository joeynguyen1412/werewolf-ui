<script setup lang="ts">
import { List, ListItem } from "@/registry/werewolf/vue/ui/list"

const act = () => {}
const trailing = [
  { label: "Archive", onPress: act },
  { label: "Delete", tone: "danger" as const, onPress: act },
]
const leading = [{ label: "Pin", onPress: act }]
</script>

<template>
  <div class="flex flex-col gap-md bg-background-page p-md">
    <List
      v-for="variant in ['grouped', 'cards'] as const"
      :key="variant"
      :variant="variant"
      :label="variant"
    >
      <ListItem
        :title="`${variant} trailing`"
        supporting="A second line"
        :trailing-actions="trailing"
        @press="act"
      />
      <ListItem
        :title="`${variant} leading`"
        :leading-actions="leading"
        @press="act"
      />
      <ListItem
        :title="`${variant} both`"
        :leading-actions="leading"
        :trailing-actions="trailing"
        @press="act"
      />
    </List>
  </div>
</template>
