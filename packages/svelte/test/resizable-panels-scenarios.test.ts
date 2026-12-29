import { stubResizableLayout } from "../../../apps/docs/test/helpers/resizable-layout"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/resizable-panels-scenarios.json"
import { ui } from "./helpers/parity"
import { mountScenarios } from "./helpers/scenarios"

const round = (sizes: number[]) => sizes.map((size) => Math.round(size))

scenarioTests(data as ScenarioData, async ({ props }) => {
  const restore = stubResizableLayout()
  const field = await mountScenarios(
    ui("resizable-panels", "ResizablePanelGroup", "ResizablePanel", "ResizableHandle"),
    `<button type="button" id="before">Before</button>
{#if held.mounted !== false}
  <div dir={held.boxDir} style="width: 400px; height: 200px;">
    {#if held.three}
      <ResizablePanelGroup orientation={held.orientation} keyboardStep={held.keyboardStep} onLayout={(sizes) => app.change("value", sizes.map(Math.round))}>
        <ResizablePanel defaultSize={25} minSize={15}>First</ResizablePanel>
        <ResizableHandle label="Resize first" withHandle={held.withHandle} />
        <ResizablePanel minSize={20} maxSize={60}>Second</ResizablePanel>
        <ResizableHandle label="Resize second" withHandle={held.withHandle} />
        <ResizablePanel defaultSize={25} minSize={15}>Third</ResizablePanel>
      </ResizablePanelGroup>
    {:else if held.nested}
      <ResizablePanelGroup orientation={held.orientation} keyboardStep={held.keyboardStep} onLayout={(sizes) => app.change("value", sizes.map(Math.round))}>
        <ResizablePanel defaultSize={40} minSize={20}>Outer left</ResizablePanel>
        <ResizableHandle label="Resize list" withHandle={held.withHandle} />
        <ResizablePanel minSize={20}>
          <ResizablePanelGroup orientation="horizontal" onLayout={(sizes) => app.change("inner", sizes.map(Math.round))}>
            <ResizablePanel defaultSize={30} minSize={15}>Inner left</ResizablePanel>
            <ResizableHandle label="Resize inner" />
            <ResizablePanel minSize={15}>Inner right</ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    {:else}
      <ResizablePanelGroup orientation={held.orientation} keyboardStep={held.keyboardStep} onLayout={(sizes) => app.change("value", sizes.map(Math.round))}>
        <ResizablePanel defaultSize={40} minSize={20}>List</ResizablePanel>
        <ResizableHandle label="Resize list" withHandle={held.withHandle} />
        <ResizablePanel minSize={25}>Detail</ResizablePanel>
      </ResizablePanelGroup>
    {/if}
  </div>
{/if}`,
    { ...props },
  )
  void round
  return {
    ...field,
    destroy: () => {
      field.destroy()
      restore()
    },
  }
})
