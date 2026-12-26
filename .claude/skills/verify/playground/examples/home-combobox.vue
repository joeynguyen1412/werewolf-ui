<script setup lang="ts">
import { Combobox, ComboboxItem } from "@/registry/werewolf/vue/ui/combobox"
import story from "../../../../../apps/docs/components/home/interaction-shots/story.json"
</script>

<template>
  <div id="shot" :style="{ width: `${story.width}px`, margin: `${story.padding}px` }">
    <Combobox aria-label="City" empty-text="No city found.">
      <ComboboxItem v-for="item in story.items" :key="item.value" :value="item.value">{{ item.label }}</ComboboxItem>
    </Combobox>
  </div>
</template>
