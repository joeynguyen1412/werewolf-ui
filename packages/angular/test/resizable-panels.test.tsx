import { describe, test } from "vitest"

import { ResizableHandle as RHandle, ResizablePanel as RPanel, ResizablePanelGroup as RGroup } from "@/registry/werewolf/ui/resizable-panels"
import { sameOnPage } from "./helpers/from-react"

describe("ResizablePanels", () => {
  for (const orientation of ["horizontal", "vertical"] as const)
    test(`${orientation}, once mounted`, async () => {
      // The panels and their ids are generated, so the ids a handle points at are compared by shape only.
      await sameOnPage(<RGroup orientation={orientation}>
          <RPanel defaultSize={25} minSize={20}>Nav</RPanel>
          <RHandle label="Resize nav" withHandle />
          <RPanel>Main</RPanel>
          <RHandle label="Resize main" />
          <RPanel maxSize={30}>Aside</RPanel>
        </RGroup>)
    })
})
