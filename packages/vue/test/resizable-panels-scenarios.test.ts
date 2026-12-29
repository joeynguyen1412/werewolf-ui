import { h } from "vue"

import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/vue/ui/resizable-panels"
import { stubResizableLayout } from "../../../apps/docs/test/helpers/resizable-layout"
import { scenarioTests, type ScenarioData } from "../../../apps/docs/test/helpers/scenarios"
import data from "../../../apps/docs/test/resizable-panels-scenarios.json"
import { mountVue } from "./helpers/scenarios"

const round = (sizes: number[]) => sizes.map((size) => Math.round(size))

scenarioTests(data as ScenarioData, ({ props }) => {
  const restore = stubResizableLayout()
  const field = mountVue(
    ({ orientation = "horizontal", keyboardStep = 5, three = false, nested = false, mounted = true, withHandle = false, boxDir }, app) => [
      h("button", { type: "button", id: "before" }, "Before"),
      mounted
        ? h("div", { dir: boxDir as string | undefined, style: { width: "400px", height: "200px" } }, [
            three
              ? h(
                  ResizablePanelGroup,
                  {
                    orientation: orientation as "horizontal" | "vertical",
                    keyboardStep: keyboardStep as number,
                    onLayout: (sizes: number[]) => app.change("value", round(sizes)),
                  },
                  () => [
                    h(ResizablePanel, { defaultSize: 25, minSize: 15 }, () => "First"),
                    h(ResizableHandle, { label: "Resize first", withHandle: Boolean(withHandle) }),
                    h(ResizablePanel, { minSize: 20, maxSize: 60 }, () => "Second"),
                    h(ResizableHandle, { label: "Resize second", withHandle: Boolean(withHandle) }),
                    h(ResizablePanel, { defaultSize: 25, minSize: 15 }, () => "Third"),
                  ],
                )
              : nested
                ? h(
                    ResizablePanelGroup,
                    {
                      orientation: orientation as "horizontal" | "vertical",
                      keyboardStep: keyboardStep as number,
                      onLayout: (sizes: number[]) => app.change("value", round(sizes)),
                    },
                    () => [
                      h(ResizablePanel, { defaultSize: 40, minSize: 20 }, () => "Outer left"),
                      h(ResizableHandle, { label: "Resize list", withHandle: Boolean(withHandle) }),
                      h(ResizablePanel, { minSize: 20 }, () => [
                        h(
                          ResizablePanelGroup,
                          {
                            orientation: "horizontal",
                            onLayout: (sizes: number[]) => app.change("inner", round(sizes)),
                          },
                          () => [
                            h(ResizablePanel, { defaultSize: 30, minSize: 15 }, () => "Inner left"),
                            h(ResizableHandle, { label: "Resize inner" }),
                            h(ResizablePanel, { minSize: 15 }, () => "Inner right"),
                          ],
                        ),
                      ]),
                    ],
                  )
                : h(
                    ResizablePanelGroup,
                    {
                      orientation: orientation as "horizontal" | "vertical",
                      keyboardStep: keyboardStep as number,
                      onLayout: (sizes: number[]) => app.change("value", round(sizes)),
                    },
                    () => [
                      h(ResizablePanel, { defaultSize: 40, minSize: 20 }, () => "List"),
                      h(ResizableHandle, { label: "Resize list", withHandle: Boolean(withHandle) }),
                      h(ResizablePanel, { minSize: 25 }, () => "Detail"),
                    ],
                  ),
          ])
        : null,
    ],
    { ...props },
  )
  return {
    ...field,
    destroy: () => {
      field.destroy()
      restore()
    },
  }
})
