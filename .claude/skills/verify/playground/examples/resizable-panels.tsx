import { useState } from "react"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/ui/resizable-panels"
import { createScenarioApp } from "../../../../../apps/docs/test/helpers/scenario-app"

type Props = {
  orientation?: "horizontal" | "vertical"
  keyboardStep?: number
  three?: boolean
  nested?: boolean
  mounted?: boolean
  withHandle?: boolean
  boxDir?: "ltr" | "rtl"
}

const round = (sizes: number[]) => sizes.map((size) => Math.round(size))

export default function Scene() {
  const scene = window as unknown as { scenarioProps?: object; scenarioApp?: ReturnType<typeof createScenarioApp>; set: (props: object) => void }
  const [props, setProps] = useState<Props>({ ...(scene.scenarioProps as Props) })
  scene.set = (next) => setProps((current) => ({ ...current, ...next }))
  const app = (scene.scenarioApp ??= createScenarioApp((next) => scene.set(next)))
  const { orientation = "horizontal", keyboardStep = 5, three = false, nested = false, mounted = true, withHandle = false, boxDir } = props

  return (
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
  )
}
