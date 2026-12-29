<script setup lang="ts">
import { ref } from "vue"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/vue/ui/resizable-panels"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

const props = ref<Record<string, unknown>>({ ...(window as any).scenarioProps })
const set = (next: Record<string, unknown>) => {
  props.value = { ...props.value, ...next }
}
const app = createScenarioApp(set)
Object.assign(window, { scenarioApp: app, set })
const round = (sizes: number[]) => sizes.map((size) => Math.round(size))
</script>

<template>
  <button type="button" id="before">Before</button>
  <div v-if="props.mounted !== false" :dir="props.boxDir as string | undefined" style="width: 400px; height: 200px">
    <ResizablePanelGroup
      v-if="props.three"
      :orientation="props.orientation as 'horizontal' | 'vertical' | undefined"
      :keyboardStep="props.keyboardStep as number | undefined"
      @layout="(sizes: number[]) => app.change('value', round(sizes))"
    >
      <ResizablePanel :defaultSize="25" :minSize="15">First</ResizablePanel>
      <ResizableHandle label="Resize first" :withHandle="Boolean(props.withHandle)" />
      <ResizablePanel :minSize="20" :maxSize="60">Second</ResizablePanel>
      <ResizableHandle label="Resize second" :withHandle="Boolean(props.withHandle)" />
      <ResizablePanel :defaultSize="25" :minSize="15">Third</ResizablePanel>
    </ResizablePanelGroup>
    <ResizablePanelGroup
      v-else-if="props.nested"
      :orientation="props.orientation as 'horizontal' | 'vertical' | undefined"
      :keyboardStep="props.keyboardStep as number | undefined"
      @layout="(sizes: number[]) => app.change('value', round(sizes))"
    >
      <ResizablePanel :defaultSize="40" :minSize="20">Outer left</ResizablePanel>
      <ResizableHandle label="Resize list" :withHandle="Boolean(props.withHandle)" />
      <ResizablePanel :minSize="20">
        <ResizablePanelGroup orientation="horizontal" @layout="(sizes: number[]) => app.change('inner', round(sizes))">
          <ResizablePanel :defaultSize="30" :minSize="15">Inner left</ResizablePanel>
          <ResizableHandle label="Resize inner" />
          <ResizablePanel :minSize="15">Inner right</ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
    <ResizablePanelGroup
      v-else
      :orientation="props.orientation as 'horizontal' | 'vertical' | undefined"
      :keyboardStep="props.keyboardStep as number | undefined"
      @layout="(sizes: number[]) => app.change('value', round(sizes))"
    >
      <ResizablePanel :defaultSize="40" :minSize="20">List</ResizablePanel>
      <ResizableHandle label="Resize list" :withHandle="Boolean(props.withHandle)" />
      <ResizablePanel :minSize="25">Detail</ResizablePanel>
    </ResizablePanelGroup>
  </div>
</template>
