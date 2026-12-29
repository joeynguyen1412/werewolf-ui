<script lang="ts">
  import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/svelte/ui/resizable-panels"
  import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

  let props = $state<Record<string, any>>({ ...(window as any).scenarioProps })
  const set = (next: Record<string, unknown>) => Object.assign(props, next)
  const app = createScenarioApp(set)
  Object.assign(window, { scenarioApp: app, set })
  const round = (sizes: number[]) => sizes.map((size) => Math.round(size))
</script>

<button type="button" id="before">Before</button>
{#if props.mounted !== false}
  <div dir={props.boxDir} style="width: 400px; height: 200px;">
    {#if props.three}
      <ResizablePanelGroup orientation={props.orientation} keyboardStep={props.keyboardStep} onLayout={(sizes) => app.change("value", round(sizes))}>
        <ResizablePanel defaultSize={25} minSize={15}>First</ResizablePanel>
        <ResizableHandle label="Resize first" withHandle={props.withHandle} />
        <ResizablePanel minSize={20} maxSize={60}>Second</ResizablePanel>
        <ResizableHandle label="Resize second" withHandle={props.withHandle} />
        <ResizablePanel defaultSize={25} minSize={15}>Third</ResizablePanel>
      </ResizablePanelGroup>
    {:else if props.nested}
      <ResizablePanelGroup orientation={props.orientation} keyboardStep={props.keyboardStep} onLayout={(sizes) => app.change("value", round(sizes))}>
        <ResizablePanel defaultSize={40} minSize={20}>Outer left</ResizablePanel>
        <ResizableHandle label="Resize list" withHandle={props.withHandle} />
        <ResizablePanel minSize={20}>
          <ResizablePanelGroup orientation="horizontal" onLayout={(sizes) => app.change("inner", round(sizes))}>
            <ResizablePanel defaultSize={30} minSize={15}>Inner left</ResizablePanel>
            <ResizableHandle label="Resize inner" />
            <ResizablePanel minSize={15}>Inner right</ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    {:else}
      <ResizablePanelGroup orientation={props.orientation} keyboardStep={props.keyboardStep} onLayout={(sizes) => app.change("value", round(sizes))}>
        <ResizablePanel defaultSize={40} minSize={20}>List</ResizablePanel>
        <ResizableHandle label="Resize list" withHandle={props.withHandle} />
        <ResizablePanel minSize={25}>Detail</ResizablePanel>
      </ResizablePanelGroup>
    {/if}
  </div>
{/if}
