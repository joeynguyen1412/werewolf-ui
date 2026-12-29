<script setup lang="ts">
import { ref } from "vue"
import { Carousel } from "@/registry/werewolf/vue/ui/carousel"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const initial: Record<string, unknown> = (window as any).scenarioProps ?? {}
const controlled = "index" in initial
const props = ref<Record<string, any>>(initial)
const set = (next: Record<string, unknown>) => {
  props.value = { ...props.value, ...next }
}
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
</script>

<template>
  <button id="before" type="button">Before</button>
  <div v-if="props.mounted !== false" data-carousel-box="" :dir="props.boxDir" :style="{ width: `${props.width ?? 400}px` }">
    <Carousel
      label="Places"
      :defaultIndex="props.defaultIndex"
      :loop="props.loop ?? true"
      :showStepButtons="props.showStepButtons ?? true"
      v-bind="controlled ? { index: props.index } : {}"
      @update:index="(value: number | undefined) => { if (value !== undefined) app.change('index', value) }"
    >
      <div
        v-for="(name, i) in (props.slides ?? ['One', 'Two', 'Three'])"
        :key="name"
        class="flex h-48 flex-col items-center justify-center gap-sm bg-background-raised p-md"
      >
        <span>{{ name }}</span>
        <button type="button" :id="`slide-${i}-btn`" @click="app.change('slideAction', i)">Action {{ name }}</button>
        <input v-if="i === 0" id="slide-0-input" aria-label="Slide 1 note" value="abc" />
      </div>
    </Carousel>
  </div>
  <button id="after" type="button">After</button>
</template>
