// @vitest-environment jsdom
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/ui/resizable-panels"
import { mountReact } from "./helpers/mount-react"
import { stubResizableLayout } from "./helpers/resizable-layout"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import data from "./resizable-panels-scenarios.json"

type Held = {
  orientation?: "horizontal" | "vertical"
  keyboardStep?: number
  three?: boolean
  nested?: boolean
  mounted?: boolean
  withHandle?: boolean
  boxDir?: "ltr" | "rtl"
}

const round = (sizes: number[]) => sizes.map((size) => Math.round(size))

scenarioTests(data as ScenarioData, ({ props }) => {
  const restore = stubResizableLayout()
  const field = mountReact<Held>(
    ({ orientation = "horizontal", keyboardStep = 5, three = false, nested = false, mounted = true, withHandle = false, boxDir }, app) => (
      <>
        <button type="button" id="before">
          Before
        </button>
        {mounted && (
          <div dir={boxDir} style={{ width: 400, height: 200 }}>
            {three ? (
              <ResizablePanelGroup orientation={orientation} keyboardStep={keyboardStep} onLayout={(sizes) => app.change("value", round(sizes))}>
                <ResizablePanel defaultSize={25} minSize={15}>
                  First
                </ResizablePanel>
                <ResizableHandle label="Resize first" withHandle={withHandle} />
                <ResizablePanel minSize={20} maxSize={60}>
                  Second
                </ResizablePanel>
                <ResizableHandle label="Resize second" withHandle={withHandle} />
                <ResizablePanel defaultSize={25} minSize={15}>
                  Third
                </ResizablePanel>
              </ResizablePanelGroup>
            ) : nested ? (
              <ResizablePanelGroup orientation={orientation} keyboardStep={keyboardStep} onLayout={(sizes) => app.change("value", round(sizes))}>
                <ResizablePanel defaultSize={40} minSize={20}>
                  Outer left
                </ResizablePanel>
                <ResizableHandle label="Resize list" withHandle={withHandle} />
                <ResizablePanel minSize={20}>
                  <ResizablePanelGroup orientation="horizontal" onLayout={(sizes) => app.change("inner", round(sizes))}>
                    <ResizablePanel defaultSize={30} minSize={15}>
                      Inner left
                    </ResizablePanel>
                    <ResizableHandle label="Resize inner" />
                    <ResizablePanel minSize={15}>Inner right</ResizablePanel>
                  </ResizablePanelGroup>
                </ResizablePanel>
              </ResizablePanelGroup>
            ) : (
              <ResizablePanelGroup orientation={orientation} keyboardStep={keyboardStep} onLayout={(sizes) => app.change("value", round(sizes))}>
                <ResizablePanel defaultSize={40} minSize={20}>
                  List
                </ResizablePanel>
                <ResizableHandle label="Resize list" withHandle={withHandle} />
                <ResizablePanel minSize={25}>Detail</ResizablePanel>
              </ResizablePanelGroup>
            )}
          </div>
        )}
      </>
    ),
    { ...(props as Held) },
  )
  return {
    ...field,
    destroy: () => {
      field.destroy()
      restore()
    },
  }
})
