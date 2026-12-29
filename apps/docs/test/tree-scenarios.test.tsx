// @vitest-environment jsdom
// Plays the Tree scenarios against React. The same data runs in Vue, Svelte, Angular and Chromium.
import * as React from "react"
import { afterEach } from "vitest"

import data from "./tree-scenarios.json"
import { mountReact } from "./helpers/mount-react"
import { scenarioTests, type ScenarioData } from "./helpers/scenarios"
import { treeProps, stubTreeDirection, type TreeItemData } from "./helpers/tree-app"
import { Tree, TreeItem } from "@/registry/werewolf/ui/tree"

afterEach(() => {
  document.body.innerHTML = ""
})

function renderItems(items: readonly TreeItemData[]): React.ReactNode {
  return items.map((item) => (
    <TreeItem
      key={item.value}
      value={item.value}
      label={item.label}
      textValue={item.textValue}
      trailing={item.trailing}
      disabled={item.disabled}
    >
      {item.children ? renderItems(item.children) : null}
    </TreeItem>
  ))
}

scenarioTests(data as unknown as ScenarioData, ({ props: initial = {} }) => {
  const restore = stubTreeDirection()
  const field = mountReact<Record<string, unknown>>(
    (held, app) => {
      const items = (held.items as TreeItemData[] | undefined) ?? data.items
      return (
        <div>
          <button type="button" id="prev">Prev</button>
          <Tree
            aria-label="Files"
            {...treeProps(held, initial)}
            onValueChange={(value) => app.change("value", value)}
            onExpandedChange={(expanded) => app.change("expanded", expanded)}
            onAction={(value) => app.change("action", value)}
          >
            {renderItems(items)}
          </Tree>
          <button type="button" id="next">Next</button>
          <p id="outside">Outside</p>
        </div>
      )
    },
    initial,
  )
  return { ...field, destroy: () => { field.destroy(); restore() } }
})
